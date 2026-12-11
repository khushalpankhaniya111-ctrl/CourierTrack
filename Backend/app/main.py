import logging
import os
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import Base, SessionLocal, engine, get_db
from app.models import Parcel
from app.schemas import ParcelCreate, ParcelOut

logger = logging.getLogger("couriertrack")

SAMPLE_PARCELS = [
    {
        "tracking_id": "CT-000001",
        "sender_name": "Apex Electronics",
        "receiver_name": "Aarav Sharma",
        "delivery_address": "14 MG Road, Indiranagar, Bengaluru",
        "weight_kg": 1.5,
        "status": "OUT_FOR_DELIVERY",
    },
    {
        "tracking_id": "CT-000002",
        "sender_name": "GreenLeaf Books",
        "receiver_name": "Priya Patel",
        "delivery_address": "22B Link Road, Bandra West, Mumbai",
        "weight_kg": 0.8,
        "status": "ASSIGNED",
    },
    {
        "tracking_id": "CT-000003",
        "sender_name": "Metro Pharmacy",
        "receiver_name": "Rohan Verma",
        "delivery_address": "88 Park Street, Salt Lake, Kolkata",
        "weight_kg": 0.4,
        "status": "BOOKED",
    },
]


def init_db_and_seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing_count = db.scalar(select(func.count(Parcel.id))) or 0
        if existing_count == 0:
            db.add_all(Parcel(**item) for item in SAMPLE_PARCELS)
            db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    try:
        init_db_and_seed()
        logger.info("Connected to PostgreSQL and ensured 'parcels' table is ready.")
    except SQLAlchemyError as exc:
        logger.warning("Database initialization skipped on startup: %s", exc)
    yield


app = FastAPI(
    title="CourierTrack Lite API",
    description="FastAPI backend connected to PostgreSQL for CourierTrack Lite.",
    version="0.1.0",
    lifespan=lifespan,
)

frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "CourierTrack Lite API is running"}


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


@app.get("/parcels", response_model=list[ParcelOut])
def list_parcels(db: Session = Depends(get_db)) -> list[Parcel]:
    try:
        return list(db.scalars(select(Parcel).order_by(Parcel.id.desc())).all())
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database error: {exc.orig or exc}",
        ) from exc


@app.post("/parcels", response_model=ParcelOut, status_code=status.HTTP_201_CREATED)
def create_parcel(payload: ParcelCreate, db: Session = Depends(get_db)) -> Parcel:
    try:
        max_id = db.scalar(select(func.max(Parcel.id))) or 0
        tracking_id = f"CT-{max_id + 1:06d}"

        parcel = Parcel(
            tracking_id=tracking_id,
            sender_name=payload.sender_name.strip(),
            receiver_name=payload.receiver_name.strip(),
            delivery_address=payload.delivery_address.strip(),
            weight_kg=payload.weight_kg,
            status="BOOKED",
        )
        db.add(parcel)
        db.commit()
        db.refresh(parcel)
        return parcel
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database error: {exc.orig or exc}",
        ) from exc
