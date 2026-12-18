package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/Raman-Khiva/openhub/internal/agent"
	"github.com/Raman-Khiva/openhub/internal/api/classifications"
	"github.com/Raman-Khiva/openhub/internal/api/contract"
	"github.com/Raman-Khiva/openhub/internal/api/issues"
	"github.com/Raman-Khiva/openhub/internal/api/repos"
	"github.com/Raman-Khiva/openhub/internal/cache"
	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/Raman-Khiva/openhub/internal/store"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgtype"
	"resty.dev/v3"
)

// repo struct
type Repo struct {
	Owner  string   `json:"owner"`
	Name   string   `json:"name"`
	Labels []string `json:"labels,omitempty"` // client-side match; empty => DefaultLabels
}

// org struct
type Org struct {
	Name  string `json:"name"`
	Repos []Repo `json:"repos"`
}

// default lables
var DefaultLabels = []string{
	"good first issue", "good-first-issue", "help wanted",
	"beginner", "easy", "first-timers-only",
}

// GSoC-relevant repos, so run once and check the "not found" warnings.
// Not listed on purpose: Debian (GitLab/Salsa) and Wikimedia (Gerrit/Phabricator)
// are not on GitHub, and ML4Sci works from idea pages rather than issues.
// target repos list

// get repos fucntion  , get repos route function
func getRepos(c *gin.Context) {
	ctx := context.Background()
	repos, err := store.Queries.GetRepos(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
		})
	}

	c.JSON(http.StatusOK, repos)
}

// call github query to github
func callGithub(c *gin.Context) {
	payload := map[string]any{
		"query": `query {
			repository(name:"openwisp-radius", owner:"openwisp"){
				name
			 	description
				forkCount
			}}`,
	}

	body, err := json.Marshal(payload)
	if err != nil {
		println("error while json marshalling body")
	}

	req, err := http.NewRequest("POST", "https://api.github.com/graphql", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer ")

	client := &http.Client{
		Timeout: 10 * time.Second,
	}

	res, err := client.Do(req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"Error": "Erron from github request",
		})
	}

	defer res.Body.Close()

	data, err := io.ReadAll(res.Body)
	if err != nil {
		return
	}

	c.Data(http.StatusOK, "application/json", data)
}

// github issue struct
type GitHubIssue struct {
	ID     string `json:"id"`
	Number int32  `json:"number"`
	Title  string `json:"title"`
	URL    string `json:"url"`
	State  string `json:"state"`
	Body   string `json:"body"`
	Author *struct {
		Login string `json:"login"`
	} `json:"author"`
	ClosedAt  *time.Time `json:"closedAt"`
	CreatedAt time.Time  `json:"createdAt"`
	UpdatedAt time.Time  `json:"updatedAt"`

	Labels struct {
		Nodes []struct {
			Name string `json:"name"`
		} `json:"nodes"`
	} `json:"labels"`

	AssigneesCount struct {
		TotalCount int32 `json:"totalCount"`
		Nodes      []struct {
			Login string `json:"login"`
		} `json:"nodes"`
	} `json:"assignees"`

	CommentCount struct {
		TotalCount int32 `json:"totalCount"`
	} `json:"comments"`

	OpenPrs struct {
		TotalCount int32 `json:"totalCount"`
	} `json:"closedByPullRequestsReferences"`
}

// map github issue to database issue
func mapGithubToDBIssue(githubIssue GitHubIssue, repoId pgtype.UUID) database.UpsertIssuesParams {
	result := database.UpsertIssuesParams{
		RepoID:   repoId,
		GithubID: githubIssue.ID,
		Number:   githubIssue.Number,
		Title:    githubIssue.Title,
		Url:      githubIssue.URL,
		State:    githubIssue.State,
		CreatedAt: pgtype.Timestamptz{
			Time:  githubIssue.CreatedAt,
			Valid: true,
		},
		UpdatedAt: pgtype.Timestamptz{
			Time:  githubIssue.UpdatedAt,
			Valid: true,
		},
		Body: pgtype.Text{
			String: githubIssue.Body,
			Valid:  true,
		},
		AssigneesCount: githubIssue.AssigneesCount.TotalCount,
		CommentsCount:  githubIssue.CommentCount.TotalCount,
		OpenPrs:        githubIssue.OpenPrs.TotalCount,
	}
	result.Labels = make([]string, 0, len(githubIssue.Labels.Nodes))
	if githubIssue.Labels.Nodes != nil {
		for _, label := range githubIssue.Labels.Nodes {
			result.Labels = append(result.Labels, label.Name)
		}
	}

	if githubIssue.Author != nil {
		result.Author = pgtype.Text{
			String: githubIssue.Author.Login,
			Valid:  true,
		}
	}

	// end map github issues to db issues end
	if githubIssue.ClosedAt != nil {
		result.ClosedAt = pgtype.Timestamptz{
			Time:  *githubIssue.ClosedAt,
			Valid: true,
		}
	}

	return result
}

// extra structs
type GraphQLResponse struct {
	Data map[string]Repository `json:"data"`
}

type Repository struct {
	Issues IssueConnection `json:"issues"`
}

type IssueConnection struct {
	Nodes []GitHubIssue `json:"nodes"`
}

// insert issues into db
func insertIssuesToDB(params []database.UpsertIssuesParams) (int64, error) {
	ctx := context.Background()
	batch := store.Queries.UpsertIssues(ctx, params)
	var count int64
	var batchErr error

	batch.Exec(func(i int, err error) {
		if err != nil {
			batchErr = errors.Join(batchErr, err)
			return
		}

		count++
	})

	if batchErr != nil {
		return 0, batchErr
	}

	return count, nil
}

func responseToDBParamas(res *GraphQLResponse, repoMap map[string]pgtype.UUID) []database.UpsertIssuesParams {
	var paramsSlice []database.UpsertIssuesParams
	for alias, repo := range res.Data {
		for _, issue := range repo.Issues.Nodes {
			params := mapGithubToDBIssue(issue, repoMap[alias])
			paramsSlice = append(paramsSlice, params)
		}
	}

	return paramsSlice
}

// function fetch issues function
func fetchIssuesFromGithub(repos *[]database.ListReposForSyncRow, start int) (int64, error) {
	end := min(start+3, len(*repos))
	ctx := context.Background()

	var raw_query strings.Builder

	raw_query.WriteString("query {\n")

	repoMap := make(map[string]pgtype.UUID)
	for i, repo := range (*repos)[start:end] {
		alias := fmt.Sprintf("repo%d", i)
		repoMap[alias] = repo.ID

		fmt.Fprintf(&raw_query, `
			%s: repository(name: %q, owner: %q){
			    				issues(first:100, states: OPEN, filterBy: {since: %q} , orderBy:{field : UPDATED_AT , direction: DESC}){
					nodes {
					id
					title
					number
					body
					url
					state
					createdAt
					updatedAt
					closedAt
					author{
						login
			    }
					
					labels(first:20){
				 		nodes {
							name
						}
					}

					assignees{
						totalCount
					}
			
			     comments {
    totalCount
}
			 		closedByPullRequestsReferences{
						totalCount
					}


				}

					}
			}
		`, alias, repo.Name, repo.Owner, repo.SyncedAt.Time.UTC().Format(time.RFC3339))
	}

	raw_query.WriteString("}")

	client := resty.New()
	defer client.Close()

	syncedAt := time.Now()
	res, err := client.R().
		SetAuthToken(os.Getenv("GITHUB_AUTH_TOKEN")).
		SetHeader("Content-Type", "application/json").
		SetBody(map[string]string{
			"query": raw_query.String(),
		}).
		Post("https://api.github.com/graphql")
	if err != nil {
		return 0, err
	}

	if res.IsStatusFailure() {
		return 0, errors.New("error from github")
	}

	log.Println(res.String())
	if res.StatusCode()/100 != 2 {
		return 0, errors.New(res.String())
	}

	var response GraphQLResponse

	err = json.Unmarshal(res.Bytes(), &response)
	if err != nil {
		return 0, err
	}

	paramsSlice := responseToDBParamas(&response, repoMap)
	count, err := insertIssuesToDB(paramsSlice)
	if err != nil {
		return 0, err
	}

	for _, id := range repoMap {
		err := store.Queries.UpdateSyncedAT(ctx, database.UpdateSyncedATParams{SyncedAt: pgtype.Timestamptz{Time: syncedAt, Valid: true}, ID: id})
		if err != nil {
			return 0, err
		}
	}

	// end fetch issues end
	log.Printf("inserted %d issues into database", count)
	return count, nil
}

// classify issues worker
func classifyIssuesWorker(ctx context.Context) {
	workerName := "<CLASSIFY ISSUES WORKER>"

	log.Printf("%s Started successfully", workerName)

	ticker := time.NewTicker(60 * time.Second)
	defer ticker.Stop()

	itr := 1

	for {
		if ctx.Err() != nil {
			return
		}

		log.Printf("%s Starting iteration %d", workerName, itr)

		count, err := ClassifyIssues(ctx)

		if err != nil {
			log.Printf("%s Classification failed: %v", workerName, err)
		} else {
			log.Printf(
				"%s %d issues classified and saved successfully",
				workerName, count,
			)
		}

		itr++

		select {
		case <-ctx.Done():
			log.Printf("%s Shutting down", workerName)
			return

		case <-ticker.C:
		}
	}
}

// function sync issues worker fucntion
func syncIssuesWorker(ctx context.Context) {
	workerName := "<SYNC ISSUES WORKER> "
	log.Printf("%s Started Successfully.... %s", workerName, "\n")
	ticker := time.NewTicker(time.Second * 100)

	defer ticker.Stop()

	itr := 1

	for {
		log.Printf("%s Starting %d iteration.... \n", workerName, itr)
		repos, err := store.Queries.ListReposForSync(ctx)
		if err != nil {
			log.Printf("%s Failed to fetch repos for syncing issue from the database \n", workerName)
			log.Printf("%s %s", workerName, err.Error())
		}
		for j := 0; j < len(repos); j += 3 {
			if ctx.Err() != nil {
				return
			}
			count, err := fetchIssuesFromGithub(&repos, j)
			if err != nil {
				log.Println(err)
				log.Printf("%s Failed to fetch issues from github or insert to database %s", workerName, err.Error())
				continue
			}
			log.Printf("%s %d issues fetched from github and stored and saved to database! \n", workerName, count)
		}

		itr++

		select {
		case <-ctx.Done():
			log.Printf("%s Context is done Returning Now.... \n", workerName)
			return
		case <-ticker.C:

		}
	}
}

func labelIssues() (string, error) {
	ctx := context.Background()
	issues, err := store.Queries.ListIssueForLabeling(ctx, 3)
	if err != nil {
		return "", err
	}

	payload, err := json.Marshal(issues)
	if err != nil {
		return "", err
	}

	log.Printf("PAYLOAD %s", payload)

	res, err := agent.Agent(string(payload))
	if err != nil {
		return "", err
	}

	return res, nil
}

type ClassificationPayload struct {
	Skills []string              `json:"skills"`
	Issues []ClassificationIssue `json:"issues"`
}

type ClassificationIssue struct {
	IssueID   pgtype.UUID `json:"issue_id"`
	Title     string      `json:"title"`
	Body      pgtype.Text `json:"body"`
	RepoName  string      `json:"repo_name"`
	RepoOwner string      `json:"repo_owner"`
}
type ClassificationResponse struct {
	Results []ClassificationResult `json:"results"`
}

type ClassificationResult struct {
	IssueID    pgtype.UUID `json:"issue_id"`
	Relevancy  int16       `json:"relevancy"`
	Difficulty string      `json:"difficulty"`
	Reason     string      `json:"reason"`
}

// classify issues function

func saveClassificationsToDB(classifications *ClassificationResponse, userId pgtype.UUID) (int64, error) {
	ctx := context.Background()

	var params []database.InsertClassificationsParams

	for _, classification := range classifications.Results {
		params = append(params, database.InsertClassificationsParams{
			IssueID:    classification.IssueID,
			UserID:     userId,
			Relevancy:  classification.Relevancy,
			Difficulty: classification.Difficulty,
			Reason:     classification.Reason,
		})
	}

	count, err := store.Queries.InsertClassifications(ctx, params)
	if err != nil {
		return 0, err
	}
	return count, nil
}

func ClassifyIssues(ctx context.Context) (int64, error) {
	issues, err := store.Queries.SelectIssuesForClassification(ctx, 1)
	if err != nil {
		return 0, err
	}

	if len(issues) == 0 {
		return 0, nil
	}

	timestamp := time.Now()
	userID := issues[0].UserID

	payload := ClassificationPayload{
		Skills: issues[0].Skills,
		Issues: make([]ClassificationIssue, 0, len(issues)),
	}

	for _, issue := range issues {
		payload.Issues = append(payload.Issues, ClassificationIssue{
			IssueID:   issue.IssueID,
			Title:     issue.Title,
			Body:      issue.Body,
			RepoName:  issue.RepoName,
			RepoOwner: issue.RepoOwner,
		})
	}

	payloadStr, err := json.Marshal(payload)
	if err != nil {
		return 0, err
	}
	resStr, err := agent.Agent(string(payloadStr))
	if err != nil {
		return 0, err
	}

	var classifications ClassificationResponse

	err = json.Unmarshal([]byte(resStr), &classifications)
	if err != nil {
		return 0, err
	}

	count, err := saveClassificationsToDB(&classifications, userID)
	if err != nil {
		return 0, err
	}

	err = store.Queries.UpdateLastClassifiedAt(ctx, database.UpdateLastClassifiedAtParams{
		LastClassifiedAt: pgtype.Timestamptz{
			Time:  timestamp,
			Valid: true,
		}, ID: userID,
	})
	if err != nil {
		return 0, err
	}
	return count, nil
}

func handleError(c *gin.Context) func(error, ...int) {
	return func(err error, codes ...int) {
		code := http.StatusInternalServerError

		if len(codes) > 0 {
			code = codes[0]
		}

		c.JSON(code, gin.H{
			"error": err.Error(),
		})
	}
}

// create user handler function create user function
func createUser(c *gin.Context) (int, error) {
	ctx := c.Request.Context()

	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		return http.StatusBadRequest,
			errors.New("Unable to read request body")
	}

	var userData database.CreateUserParams

	err = json.Unmarshal(body, &userData)
	if err != nil {
		return http.StatusBadRequest, err
	}

	createdUser, err := store.Queries.CreateUser(ctx, userData)
	if err != nil {
		return http.StatusInternalServerError, err
	}

	c.JSON(http.StatusCreated, createdUser)

	return 0, nil
}

type HandlerFunc func(c *gin.Context) (int, error)

var errorCodes = map[int]string{
	// Client errors (4xx)
	http.StatusBadRequest:            "BAD_REQUEST",
	http.StatusUnauthorized:          "UNAUTHORIZED",
	http.StatusForbidden:             "FORBIDDEN",
	http.StatusNotFound:              "NOT_FOUND",
	http.StatusMethodNotAllowed:      "METHOD_NOT_ALLOWED",
	http.StatusNotAcceptable:         "NOT_ACCEPTABLE",
	http.StatusRequestTimeout:        "REQUEST_TIMEOUT",
	http.StatusConflict:              "CONFLICT",
	http.StatusGone:                  "GONE",
	http.StatusPreconditionFailed:    "PRECONDITION_FAILED",
	http.StatusRequestEntityTooLarge: "PAYLOAD_TOO_LARGE",
	http.StatusUnsupportedMediaType:  "UNSUPPORTED_MEDIA_TYPE",
	http.StatusUnprocessableEntity:   "UNPROCESSABLE_ENTITY",
	http.StatusTooManyRequests:       "TOO_MANY_REQUESTS",

	// Server errors (5xx)
	http.StatusInternalServerError: "INTERNAL_SERVER_ERROR",
	http.StatusNotImplemented:      "NOT_IMPLEMENTED",
	http.StatusBadGateway:          "BAD_GATEWAY",
	http.StatusServiceUnavailable:  "SERVICE_UNAVAILABLE",
	http.StatusGatewayTimeout:      "GATEWAY_TIMEOUT",
}

// error handler wrapper
func errorHandlerBuilder(handler HandlerFunc) gin.HandlerFunc {
	return func(c *gin.Context) {
		status, err := handler(c)

		if err == nil {
			return
		}

		log.Println(err)

		if c.Writer.Written() {
			c.Abort()
			return
		}

		code, exists := errorCodes[status]

		if !exists {
			status = http.StatusInternalServerError
			code = "INTERNAL_SERVER_ERROR"
		}

		message := err.Error()
		c.AbortWithStatusJSON(status, contract.Error{
			Code:    code,
			Message: message,
		})
	}
}

// update user function update user handler
func updateUser(c *gin.Context) {
	ctx := context.Background()
	sendError := handleError(c)

	var userId pgtype.UUID

	err := userId.Scan(c.Param("id"))
	if err != nil {
		sendError(err)
		return
	}
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		sendError(err)
		return
	}

	var updateUserBody database.UpdateUserParams

	updateUserBody.ID = userId
	err = json.Unmarshal(body, &updateUserBody)
	if err != nil {
		sendError(err)
		return
	}

	updatedUser, err := store.Queries.UpdateUser(ctx, updateUserBody)
	if err != nil {
		sendError(err)
		return
	}

	c.JSON(http.StatusOK, updatedUser)
}

// function login handler function
func login(c *gin.Context) (int, error) {
	ctx := context.Background()
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		return 400, err
	}
	var userData struct {
		Email string `json:"email"`
	}
	err = json.Unmarshal(body, &userData)
	if err != nil {
		return 400, err
	}
	user, err := store.Queries.GetUser(ctx, userData.Email)
	if err != nil {
		return 500, err
	}

	c.JSON(200, user)
	return 200, nil
}

// function main fucntion
func main() {
	// create context
	ctx := context.Background()

	// connect database connect db connect
	pool, err := database.ConnectDB(ctx, os.Getenv("OPENHUB_DATABASE_URL"))
	if err != nil {
		log.Fatal(err)
	}

	// initialize database store.Queries
	store.Queries = database.New(pool)
	// initialize redis client
	redisClient, err := cache.New(ctx, os.Getenv("OPENHUB_REDIS_URL"))
	if err != nil {
		log.Fatal(err)
	}
	store.Cache = redisClient

	go syncIssuesWorker(ctx)
	go classifyIssuesWorker(ctx)

	// create router
	router := gin.Default()
	// add middlewares
	config := cors.DefaultConfig()

	config.AllowAllOrigins = true
	config.AddAllowHeaders("Authorization")

	router.Use(cors.New(config))

	// map routes create routes
	router.GET("/repos", errorHandlerBuilder(repos.GetRepos))
	router.GET("/repos/details", callGithub)
	router.POST("/users", errorHandlerBuilder(createUser))
	router.PATCH("/users/:id", updateUser)
	router.POST("/login", errorHandlerBuilder(login))
	router.GET("/issues", errorHandlerBuilder(issues.GetIssues))
	router.GET("/classifications", errorHandlerBuilder(classifications.GetClassifictions))

	router.GET("/issues/classify", func(c *gin.Context) {
		res, err := labelIssues()
		if err != nil {
			c.JSON(http.StatusInternalServerError, err)
		}
		c.Data(http.StatusOK, "application/json", []byte(res))
	})

	router.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "pong",
		})
	})
	router.Run(":5000")
}
