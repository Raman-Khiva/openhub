package classifications

import (
	"context"
	"strconv"

	"github.com/Raman-Khiva/openhub/internal/api/contract"
	"github.com/Raman-Khiva/openhub/internal/api/repos"
	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/Raman-Khiva/openhub/internal/store"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgtype"
)

func GetClassifictions(c *gin.Context) (int, error) {
	ctx := context.Background()
	pageSize := 30

	var userId pgtype.UUID
	idFromRequest, err := repos.GetBearerToken(c)
	if err != nil {
		return 401, err
	}
	err = userId.Scan(idFromRequest)
	if err != nil {
		return 400, err
	}
	params := database.GetClassificationsParams{
		UserID: userId,
		Limit:  int32(pageSize) + 1,
	}

	classifications, err := store.Queries.GetClassifications(ctx, params)
	if err != nil {
		return 500, err
	}

	var res contract.ClassificationsResponse

	hasMore := len(classifications) > pageSize

	res.Meta.HasMore = hasMore

	if hasMore {
		classifications = classifications[:pageSize]
		last := classifications[pageSize-1]
		res.Meta.Cursor = new(strconv.FormatInt(int64(last.Relevancy), 10))
	}
	for _, classification := range classifications {
		resClassification := contract.Classification{
			Relevancy:  int(classification.Relevancy),
			IssueId:    classification.IssueID.String(),
			UserId:     classification.UserID.String(),
			Reason:     &classification.Reason,
			Difficulty: &classification.Difficulty,
		}
		res.Data = append(res.Data, resClassification)

	}

	c.JSON(200, res)

	return 200, nil
}
