import datetime as dt
import re
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field


def require_iso_date(value: object) -> object:
    if isinstance(value, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        return value
    raise ValueError("Date must be a string in the YYYY-MM-DD format")


class AccountOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ExpenseIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    date: Annotated[dt.date, BeforeValidator(require_iso_date)]
    vendor: Annotated[str, Field(min_length=1, max_length=255)]
    amount: Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]
    note: Annotated[str | None, Field(max_length=1000)] = None


class ExpenseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    account_id: int
    date: dt.date
    vendor: str
    amount: Decimal
    note: str | None
