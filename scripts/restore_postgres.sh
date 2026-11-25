#!/usr/bin/env bash
set -euo pipefail

# TEJSTITCH PostgreSQL Restore Script
# Usage: ./scripts/restore_postgres.sh ./backups/tejstitch_db_YYYYMMDD_HHMMSS.sql.gz
if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup.sql|backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
CONTAINER_NAME="${POSTGRES_CONTAINER:-tejstitch-postgres}"
DB_NAME="${POSTGRES_DB:-tejstitch_db}"
DB_USER="${POSTGRES_USER:-tejstitch_user}"

if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "Backup file not found: $BACKUP_FILE"
  exit 1
fi

echo "Restoring $BACKUP_FILE into $DB_NAME ($CONTAINER_NAME)..."
if [[ "$BACKUP_FILE" == *.gz ]]; then
  gunzip -c "$BACKUP_FILE" | docker exec -i "$CONTAINER_NAME" psql -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1
else
  docker exec -i "$CONTAINER_NAME" psql -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 < "$BACKUP_FILE"
fi
echo "Restore complete."
