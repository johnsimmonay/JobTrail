from app.queue import redis_conn
from typing import Annotated
from fastapi import Depends
from redis import Redis

def get_cache():
    return redis_conn

CacheDep = Annotated[Redis | None, Depends(get_cache)]

def build_list_key(user_id, version, status, q, limit, offset) -> str:
    status_str = status.value if status is not None else ""
    return f"apps:user:{user_id}:v{version}:status={status_str}:q={q or ""}:limit={limit}:offset={offset}"

def version_key(user_id) -> str:
    return f"apps:user:{user_id}:version"

def get_list_version(cache: Redis, user_id) -> int:
    ver = cache.get(version_key(user_id=user_id))
    if ver is None:
        return 0
    return int(ver)

def bump_list_version(cache: Redis, user_id) -> None:
    if cache is None:
        return
    cache.incr(version_key(user_id=user_id), 1)
    