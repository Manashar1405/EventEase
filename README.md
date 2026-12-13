# EventEase

Event Ticket Booking System built with FastAPI, SQLAlchemy, SQLite, PyJWT, and Pytest (with a React + Vite + Tailwind CSS frontend scaffold).

## Backend Architecture

```text
backend/
├── app/
│   ├── cli/            # Trusted local CLI scripts (create_admin, seed_demo)
│   ├── dependencies/   # FastAPI JWT auth & RBAC dependencies
│   ├── models/         # SQLAlchemy ORM models (User, Event, Booking)
│   ├── routes/         # FastAPI API routers
│   ├── schemas/        # Pydantic request/response contracts
│   ├── services/       # Business logic & atomic SQLite transactions
│   ├── utils/          # Security, money conversion, shared validators
│   ├── config.py       # Settings via pydantic-settings (.env)
│   ├── database.py     # SQLite engine, WAL/FK pragmas, UTCDateTime
│   └── main.py         # FastAPI app, CORS, router registration
├── tests/              # Isolated Pytest suite
├── .env.example        # Environment variable template
└── pyproject.toml      # Backend dependencies & pytest configuration
```

## Setup & Running the Backend

1. Copy `backend/.env.example` to `backend/.env` and configure `SECRET_KEY`.
2. Run commands from `backend/` using the virtual environment interpreter (`.\.venv\Scripts\python.exe`):

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

FastAPI interactive Swagger documentation is available at:
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## Creating a Local Admin Account

Public registration (`POST /api/auth/register`) always assigns the `user` role and ignores any `role` field in the payload. Create a local administrator account via the trusted CLI script:

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.cli.create_admin --name "EventEase Admin" --email "admin@eventease.com"
```

You will be prompted securely for a password (minimum 8 characters), or you may pass `--password` for scripted local setup.

## Optional Demo Data

To seed sample upcoming events for local or frontend testing (idempotent):

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.cli.seed_demo
```

## Event Deletion & Booking History Policy

- Bookings store a snapshot of `tickets`, `total_price` at booking time, `booked_at`, `status` (`confirmed` / `cancelled`), and `cancelled_at`.
- **Policy for deleting events with existing bookings**: `DELETE /api/events/{id}` is rejected with `409 Conflict` if any booking (confirmed or cancelled) references that event, and database foreign keys use `ON DELETE RESTRICT`. This guarantees full referential integrity and preserves historical booking records for users.

## Running Backend Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
