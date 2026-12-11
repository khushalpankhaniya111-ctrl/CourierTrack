from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ParcelCreate(BaseModel):
    sender_name: str = Field(..., min_length=1, max_length=120)
    receiver_name: str = Field(..., min_length=1, max_length=120)
    delivery_address: str = Field(..., min_length=1, max_length=255)
    weight_kg: float = Field(..., gt=0)


class ParcelOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tracking_id: str
    sender_name: str
    receiver_name: str
    delivery_address: str
    weight_kg: float
    status: str
    created_at: datetime
