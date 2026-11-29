# auth.py
from fastapi import APIRouter, Depends, HTTPException, status, Request
from app.schemas import UserCreate, UserRead
from app.security import create_access_token
from app.services import user_service as service
from app.database import DbDep
from app.schemas import Token
from app.dependencies import CurrentUser
from typing import Annotated
from fastapi.security import OAuth2PasswordRequestForm
import logging

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger(__name__)

@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(data: UserCreate, db: DbDep):
    new_user = service.create_user(data, db)
    logger.info("New user created user_id=%s", new_user.id)
    return new_user

@router.post("/login", response_model=Token)
def login(form_data: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbDep, request: Request):
    user = service.authenticate_user(form_data.username, form_data.password, db)
    if not user:
        logger.warning("Login failed ip=%s", request.client.host if request.client else None)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(user.id)
    logger.info("Login successful user_id=%s", user.id)
    return {"access_token": token, "token_type": "bearer"}

@router.get("/me", response_model=UserRead)
def read_me(current_user: CurrentUser):
    return current_user