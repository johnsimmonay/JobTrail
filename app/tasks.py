from app.database import SessionLocal
from app.models import Application
import logging
from app.logging_config import setup_logging

setup_logging()
logger = logging.getLogger(__name__)

def send_reminder(application_id: int):
    with SessionLocal() as db:
        application = db.get(Application, application_id)
        if application is None:
            logger.warning("Skipping reminder: application %s no longer exists", application_id)
            return
        logger.info("Reminder: follow up with %s for %s", application.company_name, application.job_title)