"""Fill the LOCAL database with fake data for performance testing.

Run from the project root:  uv run python -m scripts.seed

- Refuses to run unless POSTGRES_HOST is localhost (never touches Neon).
- Safe to re-run: deletes every *@seed.test user first (their applications
  go with them via ON DELETE CASCADE), then seeds again.
- Uses a fixed random seed, so every run creates the same data. That keeps
  before/after measurements fair.
"""
import os
import random
import sys
import time
from datetime import date, timedelta

from sqlalchemy import delete, insert

from app.database import SessionLocal  # importing this loads .env
from app.models import Application, User
from app.security import hash_password

SEED_DOMAIN = "@seed.test"
SEED_PASSWORD = "seedpass123"
HEAVY_EMAIL = f"heavy{SEED_DOMAIN}"
HEAVY_APPS = 20_000
LIGHT_USERS = 49
LIGHT_APPS = 1_600  # 49 * 1,600 + 20,000 = 98,400 applications
BATCH_SIZE = 5_000

COMPANIES = ["Grab", "Shopee", "Lazada", "Sea", "GCash", "Maya", "Canva", "Atlassian",
             "Stripe", "Xendit", "Accenture", "Thinking Machines", "Kumu", "PayMongo",
             "Globe", "Smart", "UnionBank", "Sprout Solutions", "Ayala", "Jollibee"]
TITLES = ["Backend Engineer", "Junior Backend Developer", "Python Developer",
          "Software Engineer", "API Engineer", "Full Stack Developer",
          "Platform Engineer", "Data Engineer"]
STATUSES = ["applied", "applied", "applied", "interview", "offer", "rejected", "rejected"]
SOURCES = ["linkedin", "jobstreet", "indeed", "kalibrr", "company_website", "other", None]


def make_applications(user_id: int, count: int, today: date) -> list[dict]:
    return [
        {
            "user_id": user_id,
            "company_name": random.choice(COMPANIES),
            "job_title": random.choice(TITLES),
            "status": random.choice(STATUSES),
            "applied_date": today - timedelta(days=random.randint(0, 365)),
            "source": random.choice(SOURCES),
        }
        for _ in range(count)
    ]


def main() -> None:
    host = os.getenv("POSTGRES_HOST", "localhost")
    if host != "localhost":
        sys.exit(f"Refusing to seed: POSTGRES_HOST is {host!r}, not 'localhost'.")

    random.seed(42)
    start = time.perf_counter()
    password_hash = hash_password(SEED_PASSWORD)  # argon2 is slow on purpose: hash once

    with SessionLocal() as db:
        deleted = db.execute(delete(User).where(User.email.endswith(SEED_DOMAIN))).rowcount
        print(f"Removed {deleted} old seed users (and their applications).")

        heavy = User(email=HEAVY_EMAIL, hashed_password=password_hash)
        light = [User(email=f"light{i}{SEED_DOMAIN}", hashed_password=password_hash)
                 for i in range(1, LIGHT_USERS + 1)]
        db.add(heavy)
        db.add_all(light)
        db.flush()  # sends the INSERTs so every user gets its id

        today = date.today()
        rows = make_applications(heavy.id, HEAVY_APPS, today)
        for user in light:
            rows += make_applications(user.id, LIGHT_APPS, today)

        for i in range(0, len(rows), BATCH_SIZE):
            db.execute(insert(Application), rows[i:i + BATCH_SIZE])
        db.commit()

    elapsed = time.perf_counter() - start
    print(f"Seeded {1 + LIGHT_USERS} users and {len(rows):,} applications in {elapsed:.1f}s.")
    print(f"Log in as {HEAVY_EMAIL} / {SEED_PASSWORD} ({HEAVY_APPS:,} applications).")


if __name__ == "__main__":
    main()
