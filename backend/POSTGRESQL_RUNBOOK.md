# TEJSTITCH PostgreSQL Migration, Backup & Restore Runbook

## 1. Environment Configuration
Supported variables in `backend/.env` (never commit real secrets):
- Preferred for managed PaaS (RDS, Neon, Render, Supabase): `DATABASE_URL=postgresql://user:pass@host:5432/tejstitch_db?sslmode=require`
- Or granular configuration:
  - `USE_SQLITE_FALLBACK=false`
  - `DB_ENGINE=postgresql`
  - `DB_NAME` / `POSTGRES_DB`
  - `DB_USER` / `POSTGRES_USER`
  - `DB_PASSWORD` / `POSTGRES_PASSWORD`
  - `DB_HOST` / `POSTGRES_HOST`
  - `DB_PORT` / `POSTGRES_PORT`
  - `DB_CONN_MAX_AGE=60` (paired with `CONN_HEALTH_CHECKS=True`)
  - `DB_CONNECT_TIMEOUT=5`
  - `DB_SSL_MODE=require` (production hosted PostgreSQL)

## 2. Pre-Migration SQLite Backup
Run before any schema or migration work:
```powershell
cd backend
.venv\Scripts\python.exe scripts\backup_sqlite.py
```
Creates a hot online backup (`backend/backups/db_backup_<UTC>.sqlite3`) plus SHA-256 checksum, `PRAGMA integrity_check`, `PRAGMA foreign_key_check`, and row-count manifest.

## 3. Safe SQLite -> PostgreSQL Data Migration
1. Provision an empty PostgreSQL 16 database (`createdb tejstitch_db`).
2. Set `USE_SQLITE_FALLBACK=false` and PostgreSQL environment variables (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).
3. Run the verified migration script:
```powershell
.venv\Scripts\python.exe scripts\migrate_sqlite_to_postgres.py --migrate
```
This automatically backs up `db.sqlite3`, exports domain models with natural keys, verifies target tables are empty, loads inside `transaction.atomic()`, resets sequences, and verifies 1:1 row counts.

## 4. PostgreSQL Logical Backup (`pg_dump`) & Restore Verification (`pg_restore`)
Backup (uses `PGPASSWORD` env var; never prints credentials):
```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup_postgres.ps1 -DbName tejstitch_db
```
Restore test into a **separate** verification database (never overwrites `tejstitch_db`):
```powershell
powershell -ExecutionPolicy Bypass -File scripts\restore_postgres.ps1 -DumpFile backups\pg_tejstitch_db_<UTC>.dump -TargetDbName tejstitch_restore_verify
```
