from app.database import SessionLocal
from app.models import Application

def send_reminder(application_id: int):
    with SessionLocal() as db:
        application = db.get(Application, application_id)
        if application is None:
            print(f"Skipping reminder: application {application_id} no longer exists")
            return
        print(f"Reminder: follow up with {application.company_name} for {application.job_title}")