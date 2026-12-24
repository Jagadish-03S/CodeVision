"""Pydantic schemas for authentication and user settings."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    display_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: str
    email: str
    display_name: str
    is_active: bool
    is_verified: bool
    created_at: datetime


class AuthResponse(BaseModel):
    user: UserResponse
    csrf_token: str


class UserSettingsResponse(BaseModel):
    theme: str
    reduced_motion: bool
    default_ai_provider_id: str | None = None
    preferences: dict[str, Any] = Field(default_factory=dict)
    updated_at: datetime


class UserSettingsUpdateRequest(BaseModel):
    theme: str | None = Field(default=None, max_length=32)
    reduced_motion: bool | None = None
    preferences: dict[str, Any] | None = None
