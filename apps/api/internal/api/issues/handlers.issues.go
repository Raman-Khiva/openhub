package issues

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"log"
	"time"

	"github.com/Raman-Khiva/openhub/internal/api/contract"
	"github.com/Raman-Khiva/openhub/internal/api/repos"
	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/Raman-Khiva/openhub/internal/store"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgtype"
)

type IssueCursor struct {
	Relevancy pgtype.Int2        `json:"r"`
	CreatedAt pgtype.Timestamptz `json:"t"`
	ID        pgtype.UUID        `json:"id"`
}

func EncodeIssueCursor(cursor IssueCursor) (string, error) {
	data, err := json.Marshal(cursor)
	if err != nil {
		return "", err
	}

	return base64.RawURLEncoding.EncodeToString(data), nil
}

func DecodeIssueCursor(encoded *string) (IssueCursor, error) {
	var cursor IssueCursor

	if encoded == nil {
		return cursor, nil
	}

	data, err := base64.RawURLEncoding.DecodeString(*encoded)
	if err != nil {
		log.Println(err)
		return cursor, err
	}

	err = json.Unmarshal(data, &cursor)
	if err != nil {

		log.Println(err)
		return cursor, err
	}

	return cursor, nil
}

func ToTimestamptz(t *time.Time) pgtype.Timestamptz {
	if t == nil {
		return pgtype.Timestamptz{}
	}
	return pgtype.Timestamptz{Time: *t, Valid: true}
}

func ToPgText(value *string) pgtype.Text {
	if value == nil {
		return pgtype.Text{}
	}

	return pgtype.Text{
		String: *value,
		Valid:  true,
	}
}

func ToPgInt4(value *int32) pgtype.Int4 {
	if value == nil {
		return pgtype.Int4{}
	}

	return pgtype.Int4{
		Int32: *value,
		Valid: true,
	}
}

func GetIssues(c *gin.Context) (int, error) {
	ctx := context.Background()
	page_limit := 30

	// get userId from request
	var userId pgtype.UUID
	userIdFromReq, _ := repos.GetBearerToken(c)
	_ = userId.Scan(userIdFromReq)

	// get string of query params (sorted)
	queryParamsString := c.Request.URL.Query().Encode()

	// build cacheKey
	cacheKey := fmt.Sprintf("issues:%s:%s", userIdFromReq, queryParamsString)

	// check cache
	data, err := store.Cache.Get(ctx, cacheKey).Bytes()
	if err == nil {
		c.Data(200, "application/json", data)
		return 200, nil
	}

	// get query params from request
	var queryParams contract.GetIssuesParams
	if err := c.ShouldBindQuery(&queryParams); err != nil {
		return 400, err
	}

	cursor, _ := DecodeIssueCursor(queryParams.Cursor)
	var repoIds []pgtype.UUID

	if queryParams.RepoIds != nil {
		for _, id := range *queryParams.RepoIds {
			var repoId pgtype.UUID
			if err := repoId.Scan(id); err != nil {
				return 400, err
			}
			repoIds = append(repoIds, repoId)
		}
	}
	var filterLabels []string
	if queryParams.Labels != nil {
		filterLabels = *queryParams.Labels
	}

	issues, err := store.Queries.GetFilteredIssues(ctx, database.GetFilteredIssuesParams{
		UserID:               userId,
		FilterRepoIds:        repoIds,
		FilterCreatedAt:      ToTimestamptz(queryParams.CreatedAt),
		FilterLabels:         filterLabels,
		FilterState:          ToPgText(queryParams.State),
		FilterOpenPrs:        ToPgInt4(queryParams.OpenPrs),
		FilterAssigneesCount: ToPgInt4(queryParams.AssigneesCount),
		FilterCommentsCount:  ToPgInt4(queryParams.CommentsCount),
		CursorRelevancy:      cursor.Relevancy,
		CursorCreatedAt:      cursor.CreatedAt,
		CursorID:             cursor.ID,
		PageLimit:            int32(page_limit) + 1,
	})
	if err != nil {
		log.Println(err)
		return 500, err
	}

	hasMore := len(issues) > page_limit

	var response contract.IssuesResponse
	response.Meta.HasMore = hasMore

	if hasMore {
		issues = issues[:page_limit]
		lastIssue := issues[page_limit-1]
		cursor = IssueCursor{
			CreatedAt: lastIssue.CreatedAt,
			ID:        lastIssue.ID,
			Relevancy: pgtype.Int2{
				Int16: lastIssue.Relevancy,
				Valid: true,
			},
		}
		encoded, _ := EncodeIssueCursor(cursor)
		response.Meta.Cursor = &encoded
	}

	for _, issue := range issues {
		issueOut := contract.ClassifiedIssue{
			CreatedAt:      issue.CreatedAt.Time,
			Title:          issue.Title,
			Number:         int(issue.Number),
			Url:            issue.Url,
			GithubId:       issue.GithubID,
			Id:             issue.ID.String(),
			RepoId:         issue.RepoID.String(),
			State:          issue.State,
			UpdatedAt:      issue.UpdatedAt.Time,
			OpenPrs:        int(issue.OpenPrs),
			AssigneesCount: int(issue.AssigneesCount),
			CommentsCount:  int(issue.CommentsCount),
		}

		// Only attach nullable fields when they are actually set — pgtype
		// zero values must never leak as epoch dates or empty strings.
		if issue.Author.Valid && issue.Author.String != "" {
			author := issue.Author.String
			issueOut.Author = &author
		}
		if issue.Body.Valid && issue.Body.String != "" {
			body := issue.Body.String
			issueOut.Body = &body
		}
		if issue.ClosedAt.Valid && !issue.ClosedAt.Time.IsZero() {
			closedAt := issue.ClosedAt.Time
			issueOut.ClosedAt = &closedAt
		}

		if issue.Relevancy >= 0 {
			relevancy := int(issue.Relevancy)
			issueOut.Relevancy = &relevancy

		}

		if issue.Reason.Valid {
			issueOut.Reason = &issue.Reason.String
		}

		if issue.Difficulty.Valid {
			issueOut.Difficulty = &issue.Difficulty.String
		}

		if len(issue.Labels) > 0 {
			issueOut.Labels = issue.Labels
		}

		response.Data = append(response.Data, issueOut)
	}

	jsonResponse, err := json.Marshal(response)
	if err != nil {
		return 500, err
	}
	_ = store.Cache.Set(ctx, cacheKey, jsonResponse, 30*time.Second)
	c.Data(200, "application/json", jsonResponse)

	return 200, nil
}
