package issues

import (
	"context"

	"github.com/Raman-Khiva/openhub/internal/api/contract"
	"github.com/Raman-Khiva/openhub/internal/api/repos"
	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/Raman-Khiva/openhub/internal/store"
	"github.com/gin-gonic/gin"
)

func GetIssues(c *gin.Context) (int, error) {
	ctx := context.Background()
	page_limit := 30

	cursorQuery := c.Query("cursor")
	cursor, _ := repos.DecodeCursor(cursorQuery)

	issues, err := store.Queries.GetIssues(ctx, database.GetIssuesParams{
		CursorCreatedAt: cursor.CreatedAt,
		CursorID:        cursor.ID,
		PageLimit:       int32(page_limit) + 1,
	})
	if err != nil {
		return 500, err
	}

	hasMore := len(issues) > page_limit

	var response contract.IssuesResponse
	response.Meta.HasMore = hasMore

	if hasMore {
		issues = issues[:page_limit]
		lastIssue := issues[page_limit-1]
		cursor = repos.Cursor{
			CreatedAt: lastIssue.CreatedAt,
			ID:        lastIssue.ID,
		}
		encoded := repos.Encode(cursor)
		response.Meta.Cursor = &encoded
	}

	for _, issue := range issues {
		issueOut := contract.Issue{
			CreatedAt: issue.CreatedAt.Time,
			Title:     issue.Title,
			Number:    int(issue.Number),
			Url:       issue.Url,
			GithubId:  issue.GithubID,
			Id:        issue.ID.String(),
			RepoId:    issue.RepoID.String(),
			State:     issue.State,
			UpdatedAt: issue.UpdatedAt.Time,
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

		response.Data = append(response.Data, issueOut)
	}

	c.JSON(200, response)

	return 200, nil
}
