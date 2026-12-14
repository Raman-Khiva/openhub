package issues

import (
	"context"
	"encoding/base64"
	"encoding/json"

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

func DecodeIssueCursor(encoded string) (IssueCursor, error) {
	var cursor IssueCursor

	data, err := base64.RawURLEncoding.DecodeString(encoded)
	if err != nil {
		return cursor, err
	}

	err = json.Unmarshal(data, &cursor)
	if err != nil {
		return cursor, err
	}

	return cursor, nil
}

func GetIssues(c *gin.Context) (int, error) {
	ctx := context.Background()
	page_limit := 30

	cursorQuery := c.Query("cursor")
	cursor, _ := DecodeIssueCursor(cursorQuery)
	var userId pgtype.UUID
	userIdFromReq, _ := repos.GetBearerToken(c)

	_ = userId.Scan(userIdFromReq)

	issues, err := store.Queries.GetIssuesByUser(ctx, database.GetIssuesByUserParams{
		UserID:          userId,
		CursorRelevancy: cursor.Relevancy,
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

		if issue.Relevancy >= 0 {
			relevancy := int(issue.Relevancy)
			issueOut.Relevancy = &relevancy

			if issue.Reason.Valid {
				issueOut.Reason = &issue.Reason.String
			}

			if issue.Difficulty.Valid {
				issueOut.Difficulty = &issue.Difficulty.String
			}
		}

		response.Data = append(response.Data, issueOut)
	}

	c.JSON(200, response)

	return 200, nil
}
