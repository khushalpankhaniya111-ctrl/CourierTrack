import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import FRONTEND_ORIGIN
from app.database import Base, SessionLocal, engine, get_db
from app.models import User, UserRole
from app.routers.auth import router as auth_router
from app.routers.users import router as users_router
from app.security import hash_password

logger = logging.getLogger("couriertrack")

DEMO_USERS = [
    {
        "full_name": "Aarav Mehta",
        "email": "admin@couriertrack.com",
        "phone": "+91 98200 10001",
        "password": "Password@123",
        "role": UserRole.ADMIN.value,
    },
    {
        "full_name": "Vikram Rao",
        "email": "rider@couriertrack.com",
        "phone": "+91 98200 10002",
        "password": "Password@123",
        "role": UserRole.RIDER.value,
    },
    {
        "full_name": "Priya Nair",
        "email": "parcel@couriertrack.com",
        "phone": "+91 98200 10003",
        "password": "Password@123",
        "role": UserRole.PARCEL_PERSON.value,
    },
    {
        "full_name": "Neha Kapoor",
        "email": "receiver@couriertrack.com",
        "phone": "+91 98200 10004",
        "password": "Password@123",
        "role": UserRole.RECEIVER.value,
    },
]


def init_db_and_seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing_count = db.scalar(select(func.count(User.id))) or 0
        if existing_count == 0:
            for item in DEMO_USERS:
                db.add(
                    User(
                        full_name=item["full_name"],
                        email=item["email"],
                        phone=item["phone"],
                        password_hash=hash_password(item["password"]),
                        role=item["role"],
                        is_active=True,
                    )
                )
            db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    try:
        init_db_and_seed()
        logger.info("Connected to PostgreSQL and ensured 'users' table is ready.")
    except SQLAlchemyError as exc:
        logger.warning("Database initialization skipped on startup: %s", exc)
    yield


app = FastAPI(
    title="CourierTrack API",
    description="FastAPI authentication and role-based backend for CourierTrack.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(users_router)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "CourierTrack API is running"}


@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "connected"}
    except SQLAlchemyError as exc:
        return {
            "status": "degraded",
            "database": "disconnected",
            "detail": str(exc.orig) if exc.orig else str(exc),
        }
