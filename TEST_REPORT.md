# EventEase — Test Report

**Test date:** 13 December 2026

## Automated Test Results

| Test Suite | Total | Passed | Failed | Duration |
|---|---:|---:|---:|---:|
| Backend — Pytest | 34 | 34 | 0 | 4.93s |
| Frontend — Vitest | 15 | 15 | 0 | 6.20s |
| Total | 49 | 49 | 0 | 11.13s |

## Backend Testing

- Authentication and authorization
- Event creation, updating and deletion
- Duplicate event code validation
- Event searching and filtering
- Ticket quantity validation
- Insufficient seat handling
- Past event restrictions
- Booking price calculation
- Booking cancellation and seat restoration
- Concurrent booking and cancellation safety

## Frontend Testing

- Formatters: 4 tests
- Authentication and route protection: 6 tests
- Event exploration and booking: 3 tests
- Booking management and admin dashboard: 2 tests

## Manual Verification

- User login
- Event browsing and searching
- Ticket booking and seat deduction
- Booking history
- Booking cancellation and seat restoration
- Admin login
- Event creation, editing and deletion
- Adding available seats

## Known Issues

One Starlette deprecation warning related to HTTPX TestClient usage was observed during backend testing. It did not cause any test failures.

## Conclusion

All 49 automated tests passed successfully. The tested core business rules and application functionality are working as expected.