#!/usr/bin/env bash
set -euo pipefail

# TEJSTITCH PostgreSQL Backup Script
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
CONTAINER_NAME="${POSTGRES_CONTAINER:-tejstitch-postgres}"
DB_NAME="${POSTGRES_DB:-tejstitch_db}"
DB_USER="${POSTGRES_USER:-tejstitch_user}"

mkdir -p "$BACKUP_DIR"
OUT_FILE="$BACKUP_DIR/tejstitch_${DB_NAME}_${TIMESTAMP}.sql.gz"

echo "Creating compressed backup at $OUT_FILE ..."
docker exec "$CONTAINER_NAME" pg_dump -U "$DB_USER" -d "$DB_NAME" --no-owner --no-acl | gzip -9 > "$OUT_FILE"
echo "Backup complete: $OUT_FILE"
