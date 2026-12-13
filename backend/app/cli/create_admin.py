import argparse
import getpass
import sys

from app.database import SessionLocal, init_db
from app.services.auth_service import create_admin_user


def main() -> int:
    parser = argparse.ArgumentParser(description="Create a local EventEase admin account.")
    parser.add_argument("--name", required=True, help="Admin display name")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument(
        "--password",
        default=None,
        help="Admin password (if omitted, you will be prompted securely)",
    )
    args = parser.parse_args()

    password = args.password
    if not password:
        password = getpass.getpass("Admin password (min 8 chars): ")
        confirm = getpass.getpass("Confirm admin password: ")
        if password != confirm:
            print("Error: passwords do not match.", file=sys.stderr)
            return 1

    init_db()
    with SessionLocal() as db:
        try:
            admin = create_admin_user(db, name=args.name, email=args.email, password=password)
        except ValueError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1

    print(f"Created admin user '{admin.email}' (id={admin.id}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
