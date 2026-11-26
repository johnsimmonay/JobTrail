from redis import Redis
from rq import Queue
from typing import Annotated
from fastapi import Depends

from app.config import REDIS_URL

redis_conn = Redis.from_url(REDIS_URL)
queue = Queue(connection=redis_conn)

def get_queue() -> Queue:
    return queue

QueueDep = Annotated[Queue, Depends(get_queue)]