


-- name: InsertClassifications :copyfrom
INSERT INTO issue_classifications ( issue_id, user_id, relevancy, difficulty, reason)
VALUES ($1, $2, $3, $4, $5);


-- name: GetClassifications :many
SELECT * FROM
issue_classifications
WHERE user_id=$1
ORDER BY relevancy DESC
LIMIT $2;
