package repos

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"

	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/Raman-Khiva/openhub/internal/store"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgtype"
)

func GetBearerToken(c *gin.Context) (string, error) {
	parts := strings.Fields(c.GetHeader("Authorization"))

	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return "", errors.New("Invalid authorization header")
	}
	return parts[1], nil
}

type Cursor struct {
	CreatedAt pgtype.Timestamptz `json:"c"`
	ID        pgtype.UUID        `json:"i"`
}

func Encode(c Cursor) string {
	b, _ := json.Marshal(c)
	return base64.RawURLEncoding.EncodeToString(b)
}

func DecodeCursor(s string) (Cursor, error) {
	var c Cursor
	b, err := base64.RawURLEncoding.DecodeString(s)
	if err != nil {
		return c, err
	}
	return c, json.Unmarshal(b, &c)
}

func GetRepos(c *gin.Context) (int, error) {
	ctx := context.Background()

	token, _ := GetBearerToken(c)
	cursorQuery := c.Query("cursor")

	cursor, _ := DecodeCursor(cursorQuery)

	var userId pgtype.UUID
	_ = userId.Scan(&token)

	var pageLimit int32 = 8

	listRepoParams := database.ListReposParams{
		UserID:          userId,
		CursorCreatedAt: cursor.CreatedAt,
		CursorID:        cursor.ID,
		PageLimit:       pageLimit + 1,
	}

	repos, err := store.Queries.ListRepos(ctx, listRepoParams)
	if err != nil {
		return 400, err
	}

	hasMore := len(repos) > int(pageLimit)

	meta := gin.H{
		"hasMore": hasMore,
	}
	if hasMore {
		repos = repos[:pageLimit]
		lastRepo := repos[len(repos)-1]
		cursor = Cursor{
			ID:        lastRepo.ID,
			CreatedAt: lastRepo.CreatedAt,
		}
		s := Encode(cursor)
		meta["cursor"] = s
	}

	if repos == nil {
		repos = []database.ListReposRow{}
	}

	c.JSON(200, gin.H{
		"data": repos,
		"meta": meta,
	})
	return 200, nil
}
