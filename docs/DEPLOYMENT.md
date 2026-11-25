# TEJSTITCH — Production Deployment & Operations Guide

## 1. Architecture Summary
- **Frontend**: Next.js 14 App Router (`frontend/`), built via `frontend/Dockerfile` (`npm run build` -> `npm run start`).
- **Backend API**: Django 5.2 + DRF + SimpleJWT + Gunicorn (`backend/`), built via `backend/Dockerfile`.
- **Database**: PostgreSQL 16 (authoritative source for users, roles, measurements, orders, payments, payouts).
- **Queue / Cache**: Redis 7 + Celery worker (`celery -A config worker -l info`) for asynchronous notification delivery & retries.
- **Object Storage**: Local `/media` + isolated `/private_media` in development, or AWS S3 / Cloudflare R2 (`USE_S3_STORAGE=true`) with ACL=`private` and time-limited presigned URLs for customer reference photos & KYC documents.

---

## 2. Environment Variable Checklist

### Backend (`backend/.env`)
Start from `backend/.env.example`:
- **Core Security**:
  - `DJANGO_SECRET_KEY`: >=50 random characters (`DJANGO_DEBUG=false` rejects default `dev-only-` prefix).
  - `DJANGO_DEBUG=false`
  - `DJANGO_ALLOWED_HOSTS`: comma-separated API domains (`api.tejstitch.in`).
  - `CORS_ALLOWED_ORIGINS` & `CSRF_TRUSTED_ORIGINS`: exact HTTPS frontend origins.
  - `SECURE_SSL_REDIRECT=true` & `SECURE_HSTS_SECONDS=31536000` behind reverse proxy (`X-Forwarded-Proto: https`).
- **Database & Redis**:
  - `USE_SQLITE_FALLBACK=false`
  - `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`
  - `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`, `CELERY_TASK_ALWAYS_EAGER=false`
- **Razorpay**:
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (never expose secrets in Next.js `NEXT_PUBLIC_*`).
- **WhatsApp Business Cloud API (Optional)**:
  - `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET` (`X-Hub-Signature-256`), `WHATSAPP_VERIFY_TOKEN` (`GET /api/v1/webhooks/whatsapp/`).
- **Email SMTP & SMS (Optional)**:
  - `EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`.
  - `SMS_PROVIDER` (`twilio` | `msg91` | `generic_http`) + corresponding credentials.
- **Google Maps (Optional)**:
  - `GOOGLE_MAPS_API_KEY` (server-side Geocoding & Distance Matrix; URL fallback stays active automatically if omitted).
- **S3 / Cloudflare R2 Storage (Optional)**:
  - `USE_S3_STORAGE=true`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_STORAGE_BUCKET_NAME`, `AWS_S3_REGION_NAME`, `AWS_S3_ENDPOINT_URL` (for R2), `AWS_PRESIGNED_URL_TTL=300`.

### Frontend (`frontend/.env.local`)
- `NEXT_PUBLIC_API_BASE_URL=https://api.tejstitch.in/api/v1`
- `NEXT_PUBLIC_APP_NAME=TEJSTITCH`
- `NEXT_PUBLIC_DEFAULT_CITY=Guntur`

---

## 3. Initial Bring-up, Migrations & Verification

```bash
# 1. Start PostgreSQL and Redis
docker compose up -d postgres redis

# 2. Apply migrations & static assets (inside backend container or virtualenv)
python manage.py migrate --noinput
python manage.py collectstatic --noinput

# 3. Optional non-destructive Guntur marketplace seed (dev/staging only)
python manage.py seed_guntur_dev

# 4. Run full deployment check & health probe
python manage.py check --deploy
curl -fsS http://127.0.0.1:8000/api/v1/health/
```

---

## 4. Migrating Local Media to S3 / R2

When moving from local development storage to S3/R2:
```bash
python manage.py migrate_media_to_s3 --dry-run
python manage.py migrate_media_to_s3
```
Private customer uploads under `PRIVATE_MEDIA_ROOT` are uploaded with `ACL="private"` and continue serving exclusively through authorized `/api/v1/uploads/signed-url/?key=...` requests.

---

## 5. Backups & Restoration

- **Linux/macOS**:
  ```bash
  ./scripts/backup_postgres.sh
  ./scripts/restore_postgres.sh ./backups/tejstitch_tejstitch_db_YYYYMMDD_HHMMSS.sql.gz
  ```
- **Windows PowerShell**:
  ```powershell
  .\scripts\backup_postgres.ps1
  ```
Schedule daily off-host `pg_dump` retention (e.g., 30 days) before applying schema changes.

---

## 6. Monitoring & Rollback

1. **Health Endpoint**: Monitor `GET /api/v1/health/` (returns HTTP `200` when DB is up and reports live `configured` flags without exposing secrets; returns `503` when DB connectivity drops).
2. **Webhook Audit Logs**: Inspect `WebhookEventLog` (Razorpay & WhatsApp) and `NotificationDeliveryLog` for failed or retrying dispatches.
3. **Rollback Procedure**:
   - Pin previous working Docker image tags for `backend`, `celery`, and `frontend`.
   - If a release includes a bad migration: first roll forward with a corrective migration if possible; otherwise `python manage.py migrate <app> <previous_migration_number>` before redeploying the previous container image, or restore the pre-deploy `pg_dump` backup via `scripts/restore_postgres.sh`.
