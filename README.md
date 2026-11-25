# TEJSTITCH — Indian Tailoring & Fashion Marketplace

**Launch Market:** Guntur, Andhra Pradesh, India (Multi-city scalable across India)  
**Primary Languages:** Telugu (`te`) & English (`en`), extensible to Hindi (`hi`) and additional Indian languages.

---

## 1. Architecture Overview

- **Frontend (`frontend/`)**: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui-style accessible primitives, Framer Motion, React Hook Form + Zod, PWA manifest, and bilingual Telugu/English i18n context. Communicates strictly with Django via authenticated JWT REST APIs (`lib/api/client.ts`).
- **Backend (`backend/`)**: Python 3.11 + Django 5.2 + Django REST Framework + SimpleJWT + drf-spectacular OpenAPI. Authoritative source of truth for authentication, RBAC permissions, measurements privacy, order state machine transitions, commissions, payments, and audit logging.
- **Database**: PostgreSQL 16 (configured via `DATABASE_URL` / `POSTGRES_*` env vars). An explicit `USE_SQLITE_FALLBACK=true` option exists **only** for local offline development/test runs before PostgreSQL is started.
- **Async & Integrations**: Celery + Redis task queue architecture; Razorpay (test mode / honest placeholder), Google Maps, WhatsApp Business Cloud API, SMTP Email, Gemini API (future AI capabilities), and S3/R2 object storage configured solely via environment variables.

---

## 2. Project Folder Structure

```text
tejstitch/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .env.example
│   ├── manage.py
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── config/                # settings.py, urls.py, celery.py, asgi.py, wsgi.py
│   └── apps/
│       ├── core/              # UUIDTimeStampedModel, /api/v1/health/, seed_guntur_dev
│       ├── accounts/          # User, role profiles, SHGProfile, Address, VerificationDocument, AuditLog
│       ├── catalog/           # ServiceCategory, TailorService, Product, Variant, Cart, Wishlist, Coupon, Review
│       ├── measurements/      # Private MeasurementProfile & MeasurementValue
│       ├── orders/            # Order, OrderItem, StatusHistory, Assignment, Payment, Refund, Commission, Payout, Delivery
│       └── engagement/        # Notification, SupportTicket, /api/v1/ai/capabilities/
└── frontend/
    ├── .env.example
    ├── next.config.js
    ├── tailwind.config.js
    ├── public/manifest.json
    ├── app/
    │   ├── layout.tsx         # I18nProvider, AuthProvider, NetworkBanner
    │   ├── page.tsx           # Phase 1 bilingual landing & live API health/categories view
    │   ├── login/page.tsx     # JWT login form (React Hook Form + Zod)
    │   ├── register/page.tsx  # Role-based registration (Customer/Tailor/Boutique/Delivery)
    │   ├── dashboard/page.tsx # Authenticated role-aware workspace (bilingual 5-tile Tailor studio)
    │   └── prototype/page.tsx # Preserved earlier interactive UI prototype for Phases 2-4 migration
    ├── components/
    │   ├── ui/                # Button, Card, Input, LanguageToggle, NetworkBanner
    │   └── ...                # Preserved prototype UI modules
    └── lib/
        ├── api/               # client.ts (JWT refresh + retry), auth.ts
        ├── auth/              # AuthContext.tsx
        └── i18n/              # en.ts, te.ts, index.tsx
```

---

## 3. Initial API Endpoints (`/api/v1/`)

- `GET /api/v1/health/` — Service health, DB engine status, launch market, integration readiness.
- `GET /api/v1/docs/` & `GET /api/v1/schema/` — OpenAPI 3.0 schema & Swagger UI.
- `POST /api/v1/auth/register/` — Role-scoped registration (Customer, Tailor/SHG, Boutique, Delivery Agent; Admin self-registration blocked).
- `POST /api/v1/auth/login/` — Phone/email + password login returning JWT `access` & `refresh`.
- `POST /api/v1/auth/refresh/` & `POST /api/v1/auth/logout/` — Token rotation & blacklisting.
- `GET/PATCH /api/v1/auth/me/` — Current authenticated user profile.
- `GET/POST/PATCH/DELETE /api/v1/profiles/addresses/` — Owner-scoped addresses.
- `GET /api/v1/catalog/categories|tailors|boutiques|products/` — Public discovery endpoints.
- `GET/POST/PATCH/DELETE /api/v1/measurements/profiles/` — Strictly owner/admin private measurement profiles.
- `GET/POST /api/v1/orders/` & `POST /api/v1/orders/<id>/transition/` — Role-scoped orders with state-machine validation.
- `POST /api/v1/orders/payments/initiate/` — Server-side payment record / placeholder until Razorpay credentials are configured.
- `GET /api/v1/notifications/` & `POST /api/v1/notifications/<id>/read/`
- `GET/POST /api/v1/support/tickets/`
- `GET /api/v1/ai/capabilities/`

---

## 4. Running Locally

### Option A — PostgreSQL + Redis via Docker + Local Servers

1. Copy env files:
   - `copy backend\.env.example backend\.env`
   - `copy frontend\.env.example frontend\.env.local`
2. Start PostgreSQL and Redis:
   ```powershell
   docker compose up -d postgres redis
   ```
3. Backend setup & run:
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe manage.py migrate
   .\.venv\Scripts\python.exe manage.py seed_guntur_dev
   .\.venv\Scripts\python.exe manage.py runserver 8000
   ```
4. Frontend setup & run (new terminal):
   ```powershell
   cd frontend
   npm run dev
   ```

### Option B — Quick Local SQLite Dev Mode (before starting PostgreSQL)

```powershell
cd backend
$env:USE_SQLITE_FALLBACK = "true"
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_guntur_dev
.\.venv\Scripts\python.exe manage.py runserver 8000
```

### Running Tests

```powershell
cd backend
$env:USE_SQLITE_FALLBACK = "true"
.\.venv\Scripts\python.exe -m pytest -v
```
