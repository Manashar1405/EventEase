# EventEase — Event Ticket Booking System

EventEase is a full-stack event ticket booking application developed for the Incubyte Software Craftsperson Apprenticeship assessment.

The application allows users to discover events, search and filter listings, book tickets and manage their bookings. Administrators can create, update and delete events and manage seat availability.

## Features

### User Features
- Secure registration and login
- JWT-based authentication
- Browse upcoming events
- Search and filter by name, venue, category, date and price
- Book multiple tickets
- View booking history
- Cancel eligible bookings
- Automatic seat restoration after cancellation

### Admin Features
- Role-based access control
- Create, update and delete events
- Add available seats
- Unique event code validation
- Event inventory management

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | SQLite, SQLAlchemy |
| Authentication | PyJWT, Argon2 |
| Backend Testing | Pytest |
| Frontend Testing | Vitest, React Testing Library |
| Version Control | Git |

## Project Structure

```text
EventEase/
|-- backend/
|   |-- app/
|   |   |-- cli/
|   |   |-- dependencies/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- schemas/
|   |   |-- services/
|   |   |-- utils/
|   |   |-- config.py
|   |   |-- database.py
|   |   |-- main.py
|   |-- tests/
|   |-- .env.example
|   |-- pyproject.toml
|   |-- uv.lock
|-- frontend/
|   |-- src/
|   |-- package.json
|   |-- .env.example
|-- screenshots/
|-- prompts/
|-- TEST_REPORT.md
|-- README.md
|-- .gitignore
```

## Getting Started

### Prerequisites

- Python 3.11
- Node.js and npm
- Git
- uv package manager

Install uv if it is not already available.

### 1. Backend Setup

From the project root:

```powershell
cd backend
uv sync
Copy-Item .env.example .env
```

Configure a secure SECRET_KEY in the .env file before starting the application.

Start the backend:

```powershell
uv run uvicorn app.main:app --reload
```

Alternatively, on Windows, use the virtual environment interpreter:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Backend URL: http://127.0.0.1:8000

Swagger API documentation: http://127.0.0.1:8000/docs

### 2. Frontend Setup

Open a separate terminal from the project root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Configure the frontend environment file to point to the local backend if necessary.

Frontend URL: http://127.0.0.1:5173

### 3. Create an Administrator

Public registration always creates a regular user account. Administrator privileges cannot be obtained through public registration.

From the backend directory:

```powershell
uv run python -m app.cli.create_admin --name "EventEase Admin" --email "manager@eventease.com"
```

Enter and confirm a secure password when prompted.

### 4. Seed Demo Events

From the backend directory:

```powershell
uv run python -m app.cli.seed_demo
```

This creates sample upcoming events for local demonstration and testing.

## API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authenticated |
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| POST | /api/events | Admin |
| PUT | /api/events/:id | Admin |
| DELETE | /api/events/:id | Admin |
| POST | /api/events/:id/add-seats | Admin |
| POST | /api/events/:id/book | Authenticated |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/:id/cancel | Booking owner |

## Business Rules and Design Decisions

### Booking Consistency

Booking operations use atomic SQLite transactions and conditional updates to prevent concurrent requests from overbooking an event.

Invalid ticket quantities, insufficient seats and past events are rejected without changing seat availability.

### Cancellation

Only the booking owner can cancel a confirmed booking before the event starts. Cancellation restores the reserved seats and prevents repeated cancellation.

### Price Accuracy

Ticket prices are stored as integer cents to avoid floating-point precision issues. The total booking price is recorded at the time of booking so subsequent price changes do not affect historical bookings.

### Booking History

Events with existing booking records cannot be deleted. This preserves referential integrity and historical booking information.

### Security

Passwords are hashed using Argon2. JWT tokens authenticate protected requests, and backend role checks restrict administrative operations.

### Database Choice

SQLite was selected because it provides persistent storage, transactional consistency and straightforward local setup without requiring an external database server.

## Test-Driven Development

The project follows the Red-Green-Refactor approach:

1. Red: Write tests describing the expected behavior and verify that they fail before implementation.
2. Green: Implement the functionality required to pass the tests.
3. Refactor: Improve code organization while maintaining passing tests.

The Git commit history documents the development process.

## Running Tests

Backend:

```powershell
cd backend
uv run pytest -v
```

Frontend, from the project root:

```powershell
cd frontend
npm test -- --run
```

Production build:

```powershell
npm run build
```

## Test Results

Tests executed on 13 December 2026.

| Test Suite | Passed | Failed |
|---|---:|---:|
| Backend | 34 | 0 |
| Frontend | 15 | 0 |
| Total | 49 | 0 |

All 49 automated tests passed. Detailed results and known warnings are documented in TEST_REPORT.md.

## Application Screenshots

### Explore Events

![Explore Events](screenshots/events.png)

### Ticket Booking

![Ticket Booking](screenshots/booking.png)

### My Bookings

![My Bookings](screenshots/my-bookings.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin.png)

### Authentication

![Login](screenshots/login.png)

### API Documentation

![Swagger API](screenshots/api-docs.png)

## My AI Usage

### AI Tools Used

- ChatGPT
- Google Antigravity

### How I Used AI

I used ChatGPT to understand the assessment requirements, select the technology stack, plan the architecture, prepare implementation prompts, troubleshoot environment issues and prepare documentation.

I used Google Antigravity's coding agent to initialize the repository, configure dependencies, generate tests, implement backend and frontend functionality, troubleshoot errors and maintain Git commits.

AI assisted substantially with the implementation of this project. I directed the workflow, manually interacted with the application, verified core booking and administrative functionality, and independently executed the automated test suites.

### Reflection

AI significantly accelerated the development process and helped me organize the implementation into manageable stages.

One challenge was resolving Windows dependency compatibility issues without disabling system security. Another was understanding why a publicly registered account named Admin did not receive administrator privileges.

The experience highlighted the importance of clear requirements, test-driven development, security boundaries and verifying AI-generated solutions rather than assuming they work correctly.

AI assistance is acknowledged through Git co-author trailers. Complete AI conversation histories are provided in the prompts directory.

## Future Improvements

- PostgreSQL for larger production workloads
- Automated CI/CD pipeline
- Production deployment
- Email booking confirmations
- Pagination for large event listings
- Additional end-to-end tests
- Improved monitoring and logging

## Author

Manasvi Sharma

Developed for the Incubyte Software Craftsperson Apprenticeship assessment.