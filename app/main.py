from fastapi import FastAPI
from .routers import applications, auth
from app.logging_config import setup_logging
app = FastAPI(title="JobTrail")

app.include_router(applications.router)
app.include_router(auth.router)

setup_logging()

@app.get("/health")
def health():
    return {"status": "ok", "version": 1}
