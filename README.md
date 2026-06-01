# Edu Platform Foundation

FastAPI + React foundation for a role-based education platform.

## What is included

- Admin-created users only.
- Email/password login with temporary-password first-login flow.
- Telegram phone OTP login foundation with a development fallback and hooks for Telegram Gateway.
- Roles: admin, teacher, student.
- Group-only course access for students.
- Teacher course assignment and scoped teacher views.
- Student course dashboard, course detail, and lecture player layout.
- Bilingual UI shell for English/Russian.

## Run locally

Backend:

```bash
cd backend
python3.11 -m venv .venv
. .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo Login

The backend seeds demo data on first startup:

- Admin: `admin@example.com` / `admin12345`
- Teacher: `teacher@example.com` / `teacher12345`
- Student: `student@example.com` / `student12345`

## Configuration

Backend environment variables:

- `DATABASE_URL`: defaults to `sqlite:///./edu_app.db`; use PostgreSQL in production.
- `JWT_SECRET`: change in production.
- `TELEGRAM_GATEWAY_TOKEN`: enables real Telegram Gateway OTP requests once implemented with live credentials.
- `DEV_AUTH_CODES`: defaults to `true`; returns OTP codes in API responses for local development.
