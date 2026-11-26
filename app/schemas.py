# app/schemas.py
from datetime import datetime, date
from enum import Enum
from typing import Annotated
from pydantic import AfterValidator, BaseModel, EmailStr, HttpUrl, Field, ConfigDict

def normalize_email(v: str) -> str:
    return v.strip().lower()

NormalizedEmail = Annotated[EmailStr, AfterValidator(normalize_email)]


class ApplicationStatus(str, Enum):
    APPLIED = "applied"
    INTERVIEW = "interview"
    OFFER = "offer"
    REJECTED = "rejected"

class JobPlatform(str, Enum):
    LINKEDIN = "linkedin"
    JOBSTREET = "jobstreet"
    INDEED = "indeed"
    KALIBRR = "kalibrr"
    COMPANY_WEBSITE = "company_website"
    OTHER = "other"

class ApplicationCreate(BaseModel):
    company_name: str = Field(min_length=1, max_length=100)
    job_title: str = Field(min_length=1, max_length=100)
    applied_date: date = Field(default_factory=date.today)
    status: ApplicationStatus = ApplicationStatus.APPLIED
    source: JobPlatform | None = None
    job_url: HttpUrl | None = None
    notes: str | None = None
    location: str | None = None

class ApplicationRead(ApplicationCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime

class ApplicationPage(BaseModel):
    items: list[ApplicationRead]
    total: int
    limit: int
    offset: int

class ApplicationUpdate(BaseModel):
    company_name: str = Field(min_length=1, max_length=100, default=None)
    job_title: str = Field(min_length=1, max_length=100, default=None)
    applied_date: date = Field(default=None)
    status: ApplicationStatus = Field(default=None)
    source: JobPlatform | None = None
    job_url: HttpUrl | None = None
    notes: str | None = None
    location: str | None = None

class UserCreate(BaseModel):
    email: NormalizedEmail
    password: str = Field(min_length=8, max_length=128)

class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str

class ReminderCreate(BaseModel):
    days: int = Field(ge=1, le=100)

class ReminderRead(BaseModel):
    job_id: str
    remind_at: datetime