package classifications

import (
	"context"
	"errors"
	"uuid"

	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/Raman-Khiva/openhub/internal/store"
	"github.com/gin-gonic/gin"
)

func GetClassifictions(c *gin.Context) (int, error) {
	ctx := context.Background()
	pageLimit := 30
	userId, err := uuid.Scan(c.Query("id"))
	if err != nil {
		return 400, errors.New("UserId is required")
	}

	params := database.GetClassificationsParams{
		UserID: userId,
		Limit:  int32(pageLimit) + 1,
	}
	classifications, err := store.Queries.GetClassifications(ctx, params)
}
