package store

import (
	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/redis/go-redis/v9"
)

var Queries *database.Queries

var Cache *redis.Client
