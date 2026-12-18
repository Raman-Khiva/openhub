-- +goose Up
ALTER TABLE issues
ADD COLUMN labels TEXT[] NOT NULL DEFAULT '{}',
ADD COLUMN open_prs INTEGER NOT NULL DEFAULT 0,
ADD COLUMN assignees_count INTEGER NOT NULL DEFAULT 0,
ADD COLUMN comments_count INTEGER NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE issues
DROP COLUMN labels,
DROP COLUMN open_prs, 
DROP COLUMN assignees_count, 
DROP COLUMN comments_count;
