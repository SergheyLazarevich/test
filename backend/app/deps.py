import re
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Header, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.routing import APIRoute
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import SessionLocal, get_db
from app.models import Account, Expense

DbSession = Annotated[Session, Depends(get_db)]


def get_current_account(
    request: Request,
    db: DbSession,
    x_account_id: Annotated[str | None, Header()] = None,
) -> Account:
    request.state.account_checked = True
    account = None
    if x_account_id is not None and re.fullmatch(r"[0-9]{1,10}", x_account_id):
        account = db.get(Account, int(x_account_id))
    if account is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Unknown account")
    return account


CurrentAccount = Annotated[Account, Depends(get_current_account)]


def require_account(request: Request) -> None:
    with SessionLocal() as db:
        get_current_account(request, db, request.headers.get("X-Account-Id"))


class AccountFirstRoute(APIRoute):
    def get_route_handler(self) -> Callable:
        handler = super().get_route_handler()

        async def account_first_handler(request: Request):
            try:
                return await handler(request)
            except (RequestValidationError, HTTPException):
                if not getattr(request.state, "account_checked", False):
                    await run_in_threadpool(require_account, request)
                raise

        return account_first_handler


def get_own_expense(
    request: Request, expense_id: int, account: CurrentAccount, db: DbSession
) -> Expense:
    query = select(Expense).where(
        Expense.id == expense_id,
        Expense.account_id == account.id,
    )
    if request.method != "GET":
        query = query.with_for_update()

    expense = db.scalar(query)
    if expense is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Expense not found")
    return expense


OwnExpense = Annotated[Expense, Depends(get_own_expense)]
