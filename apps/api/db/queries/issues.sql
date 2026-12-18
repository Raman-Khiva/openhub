

-- name: CreateManyIssues :copyfrom
INSERT INTO issues(
    github_id,
    number,

    title,
    url,
    state  ,
    author ,
    body   ,

    closed_at,
    created_at,
    updated_at,

    repo_id)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);

-- name: ListIssueForLabeling :many
SELECT
    i.id AS id,
    i.title AS title,
    i.body As body,
    r.name AS repo_name,
    r.owner AS repo_owner
FROM issues AS i
INNER JOIN repos AS r
    ON i.repo_id = r.id
ORDER BY i.created_at ASC
LIMIT $1;

-- name: UpsertIssues :batchexec
INSERT INTO issues(
    github_id,
    number,

    title,
    url,
    state  ,
    author ,
    body   ,

    closed_at,
    created_at,
    updated_at,

    repo_id,
    
    labels,
    assignees_count,
    comments_count,
    open_prs

  )

VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
ON CONFLICT (github_id)
DO UPDATE SET
    title = EXCLUDED.title,
    number = EXCLUDED.number,
    url = EXCLUDED.url,
    state = EXCLUDED.state,
    author = EXCLUDED.author,
    body   = EXCLUDED.body,

    closed_at = EXCLUDED.closed_at,
    updated_at = EXCLUDED.updated_at,

    labels = EXCLUDED.labels,
    assignees_count = EXCLUDED.assignees_count,
    comments_count = EXCLUDED.comments_count,
    open_prs = EXCLUDED.open_prs;





-- name: SelectIssuesForClassification :many
WITH selected_user AS (
    SELECT u.id, u.skills
    FROM users AS u
    WHERE EXISTS (
        SELECT 1
        FROM issues AS i
        WHERE NOT EXISTS (
            SELECT 1
            FROM issue_classifications AS ic
            WHERE ic.user_id = u.id
              AND ic.issue_id = i.id
        )
    )
    ORDER BY u.last_classified_at ASC NULLS FIRST, u.id ASC
    LIMIT 1
)
SELECT
    u.id AS user_id,
    u.skills,
    i.id AS issue_id,
    i.title,
    i.body,
    r.name AS repo_name,
    r.owner AS repo_owner
FROM selected_user AS u
CROSS JOIN issues AS i
INNER JOIN repos AS r
    ON r.id = i.repo_id
WHERE NOT EXISTS (
    SELECT 1
    FROM issue_classifications AS ic
    WHERE ic.user_id = u.id
      AND ic.issue_id = i.id
)
ORDER BY i.id
LIMIT sqlc.arg(batch_size);


-- name: GetIssues :many
SELECT * FROM issues  i
WHERE (
    sqlc.narg(cursor_created_at)::timestamptz IS NULL
    OR (i.created_at , i.id) < (
        sqlc.narg(cursor_created_at)::timestamptz,
        sqlc.narg(cursor_id)::uuid
    )
)
ORDER BY i.created_at DESC, i.id DESC
LIMIT sqlc.arg(page_limit);


-- name: GetIssuesByUser :many
SELECT i.*, COALESCE(ic.relevancy, -1), ic.difficulty, ic.reason FROM
issues AS i LEFT JOIN issue_classifications AS ic
ON ic.issue_id = i.id
AND ic.user_id = sqlc.narg(user_id)::uuid
WHERE (sqlc.narg(cursor_relevancy)::smallint IS NULL 
      OR (COALESCE(ic.relevancy, -1::smallint), i.created_at, i.id) < (
        sqlc.narg(cursor_relevancy)::smallint,
        sqlc.narg(cursor_created_at)::timestamptz,
        sqlc.narg(cursor_id)::uuid
      )
)
ORDER BY COALESCE(ic.relevancy, -1::smallint) DESC, i.created_at DESC, i.id DESC
LIMIT sqlc.arg(page_limit);


-- name: GetFilteredIssues :many
SELECT i.*, COALESCE(ic.relevancy, -1), ic.difficulty, ic.reason FROM
issues AS i LEFT JOIN issue_classifications AS ic
ON ic.issue_id = i.id
AND ic.user_id = sqlc.narg(user_id)::uuid
WHERE 
  ( 
    sqlc.narg(cursor_relevancy)::smallint IS NULL 
      OR (COALESCE(ic.relevancy, -1::smallint), i.created_at, i.id) < (
        sqlc.narg(cursor_relevancy)::smallint,
        sqlc.narg(cursor_created_at)::timestamptz,
        sqlc.narg(cursor_id)::uuid
      )
  ) 
  AND (
    sqlc.narg(filter_created_at)::timestamptz IS NULL
      OR i.created_at >= sqlc.narg(filter_created_at)::timestamptz
  ) 
  AND (
    sqlc.narg(filter_repo_ids)::uuid[] IS NULL
    OR i.repo_id = ANY(sqlc.narg(filter_repo_ids)::uuid[])
  )
  AND (
    sqlc.narg(filter_state)::string IS NULL
    OR i.state == sqlc.narg(filter_state)::string 
  )
  AND (
    sqlc.narg(filter_labels)::TEXT[] IS NULL
    OR i.labels && sqlc.narg(filter_labels)::TEXT[] 
  )
  AND (
    sqlc.narg(filter_open_prs)::integer IS NULL
    OR i.open_prs = sqlc.narg(filter_open_prs)::integer 
  )
  AND (
    sqlc.narg(filter_assignees_count)::integer IS NULL
    OR i.assignees_count = sqlc.narg(filter_assignees_count)::integer 
  )
  AND (
    sqlc.narg(filter_comments_count)::integer IS NULL
    OR i.comments_count = sqlc.narg(filter_comments_count)::integer 
  )
ORDER BY COALESCE(ic.relevancy, -1::smallint) DESC, i.created_at DESC, i.id DESC
LIMIT sqlc.arg(page_limit);


