import os, sys
from app.database import SessionLocal
from app.security import hash_password
from app.models import Application, User
from sqlalchemy import delete, insert
import random
from datetime import date, timedelta

COMPANIES = ["Grab", "Shopee", "Lazada", "GCash", "Maya", "Canva", "Accenture", "Xendit", "PayMongo", "Globe"]
TITLES = ["Backend Engineer", "Junior Backend Developer", "Python Developer", "Software Engineer", "API Engineer"]
STATUSES = ["applied", "applied", "applied", "interview", "offer", "rejected", "rejected"]
SOURCES = ["linkedin", "jobstreet", "indeed", "kalibrr", "company_website", "other", None]


def make_applications(user_id: int, count: int) -> list[dict]:
    today = date.today()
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

def main():
    host = os.getenv("POSTGRES_HOST", "localhost")

    if host != "localhost":
        sys.exit(f"refusing to seed: POSTGRES_HOST is {host}, not localhost")

    password_hash = hash_password("seedpass123")
    heavy = User(email="heavy@seed.test", hashed_password=password_hash)

    light_users = []
    for i in range(1, 50):
        light_users.append(User(email=f"light{i}@seed.test", hashed_password=password_hash))


    with SessionLocal() as db:
        # Make re-runs idempotent: wipe previous seed users (applications cascade).
        deleted = db.execute(delete(User).where(User.email.like("%@seed.test"))).rowcount
        print(f"deleted {deleted} old seed users")
        db.add(heavy)
        db.add_all(light_users)
        db.flush()

        random.seed(42)
        rows = make_applications(heavy.id, 20_000)
        for user in light_users:
            rows += make_applications(user.id, 1_600)
        print(len(rows))

        for i in range(0, len(rows), 5_000):
            db.execute(insert(Application), rows[i:i + 5_000])
        db.commit()

if __name__ == "__main__":
    main()