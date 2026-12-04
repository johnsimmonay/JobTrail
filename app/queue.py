from redis import Redis
from rq import Queue
from typing import Annotated
from fastapi import Depends

from app.config import REDIS_URL

redis_conn = Redis.from_url(REDIS_URL) if REDIS_URL else None
queue = Queue(connection=redis_conn) if REDIS_URL else None

def get_queue() -> Queue | None:
    return queue

QueueDep = Annotated[Queue | None, Depends(get_queue)]