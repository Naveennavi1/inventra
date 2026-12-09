from pydantic import BaseModel, ConfigDict, Field
from typing import List
from datetime import datetime
from decimal import Decimal


class SaleItemCreate(BaseModel):
    product_id: int
    quantity: Decimal = Field(gt=0)


class SaleCreate(BaseModel):
    items: List[SaleItemCreate]
    payment_method: str = Field(pattern="^(Google Pay|PhonePe|Credit Card|Cash)$")


class SaleItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: Decimal
    unit_price: Decimal
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


class SaleResponse(BaseModel):
    id: int
    sale_date: datetime
    total_amount: Decimal
    status: str
    payment_method: str | None = None
    items: List[SaleItemResponse]

    model_config = ConfigDict(from_attributes=True)
