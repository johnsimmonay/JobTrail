from fastapi import FastAPI, Request
from .routers import applications, auth
from app.logging_config import setup_logging
from app.config import CORS_ORIGINS
from fastapi.middleware.cors import CORSMiddleware
import logging
import time

app = FastAPI(title="JobTrail")

app.include_router(applications.router)
app.include_router(auth.router)

setup_logging()
logger = logging.getLogger(__name__)
# Logged once at startup: a typo in the CORS_ORIGINS variable name would otherwise
# fall back to the default silently, and every browser request would be blocked.
logger.info("CORS allowed origins=%s", CORS_ORIGINS)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.middleware("http")
async def request_logging(request: Request, call_next):
    start_time = time.perf_counter()

    try:
        response = await call_next(request)
    except Exception:
        duration_ms = (time.perf_counter() - start_time) * 1000
        logger.exception("Exception reached method=%s path=%s duration_ms=%.2f", request.method, request.url.path, duration_ms)
        raise

    duration_ms = (time.perf_counter() - start_time) * 1000
    logger.info("method=%s path=%s status=%s duration_ms=%.2f", request.method, request.url.path, response.status_code, duration_ms)

    return response


@app.get("/health")
def health():
    return {"status": "ok", "version": 1}
