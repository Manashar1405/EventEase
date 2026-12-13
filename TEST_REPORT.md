# EventEase Backend Test Report

**Run Date:** 2026-12-13  
**Command:** `backend\.venv\Scripts\python.exe -m pytest -v` (executed from `backend/`)  
**Python / Pytest:** Python 3.11.16 (`win32`), `pytest 9.2.0`, `anyio 4.16.0`  
**Database Isolation:** Temporary per-test file-backed SQLite database (`PRAGMA foreign_keys=ON`, `PRAGMA journal_mode=WAL`, `PRAGMA busy_timeout=5000`)

## Summary

- **Total Collected:** 34
- **Passed:** 34
- **Failed:** 0
- **Skipped:** 0
- **Warnings:** 1 (`StarletteDeprecationWarning: Using httpx with starlette.testclient is deprecated; install httpx2 instead.`)
- **Duration:** 21.89s

## Test Results by Module

### `tests/test_app_meta.py` (3 passed)
| Test | Status |
|---|---|
| `test_swagger_docs_and_openapi_schema_available` | PASSED |
| `test_cors_allows_local_react_frontend` | PASSED |
| `test_seed_demo_data_is_idempotent` | PASSED |

### `tests/test_auth.py` (9 passed)
| Test | Status |
|---|---|
| `test_health_check` | PASSED |
| `test_register_user_success` | PASSED |
| `test_register_prevents_admin_privilege_escalation` | PASSED |
| `test_register_rejects_duplicate_email_case_insensitive` | PASSED |
| `test_register_rejects_invalid_email_and_short_password` | PASSED |
| `test_login_success_returns_jwt_and_user` | PASSED |
| `test_login_rejects_invalid_credentials` | PASSED |
| `test_auth_me_requires_valid_token` | PASSED |
| `test_create_local_admin_account_and_login` | PASSED |

### `tests/test_bookings.py` (13 passed)
| Test | Status |
|---|---|
| `test_booking_endpoints_require_authentication` | PASSED |
| `test_book_tickets_success_decreases_seats_and_preserves_price_snapshot` | PASSED |
| `test_book_tickets_rejects_invalid_quantities_without_modifying_seats` | PASSED |
| `test_book_tickets_rejects_insufficient_seats_without_modifying_seats` | PASSED |
| `test_book_tickets_rejects_past_and_missing_events` | PASSED |
| `test_get_my_bookings_returns_only_owners_bookings` | PASSED |
| `test_cancel_booking_restores_seats_and_preserves_history` | PASSED |
| `test_cancel_booking_only_owner_allowed` | PASSED |
| `test_cancel_booking_rejects_past_event` | PASSED |
| `test_cancel_booking_prevents_double_cancellation` | PASSED |
| `test_delete_event_with_existing_bookings_rejected_to_preserve_history` | PASSED |
| `test_concurrent_booking_prevents_overbooking` | PASSED |
| `test_concurrent_cancellation_prevents_double_seat_restoration` | PASSED |

### `tests/test_events.py` (9 passed)
| Test | Status |
|---|---|
| `test_event_endpoints_require_authentication` | PASSED |
| `test_create_event_admin_only` | PASSED |
| `test_create_event_rejects_duplicate_event_code` | PASSED |
| `test_create_event_validates_price_date_and_seats` | PASSED |
| `test_list_upcoming_events_excludes_past_and_orders_chronologically` | PASSED |
| `test_search_events_with_filters` | PASSED |
| `test_update_event_admin_only_and_duplicate_code_rejected` | PASSED |
| `test_delete_event_admin_only_without_bookings` | PASSED |
| `test_add_seats_admin_only_and_validates_quantity` | PASSED |
