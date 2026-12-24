from collections.abc import Sequence

from fastapi import APIRouter, status
from sqlalchemy import select

from app.deps import AccountFirstRoute, CurrentAccount, DbSession, OwnExpense
from app.models import Expense
from app.schemas import ExpenseIn, ExpenseOut

router = APIRouter(
    prefix="/api/expenses",
    tags=["expenses"],
    route_class=AccountFirstRoute,
    responses={401: {"description": "The X-Account-Id header is missing or the account does not exist"}},
)

NOT_FOUND = {404: {"description": "The expense does not exist or belongs to another account"}}


@router.get("", response_model=list[ExpenseOut])
def list_expenses(account: CurrentAccount, db: DbSession) -> Sequence[Expense]:
    return db.scalars(
        select(Expense)
        .where(Expense.account_id == account.id)
        .order_by(Expense.date.desc(), Expense.id.desc())
    ).all()


@router.post("", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(data: ExpenseIn, account: CurrentAccount, db: DbSession) -> Expense:
    expense = Expense(**data.model_dump(), account_id=account.id)
    db.add(expense)
    db.flush()
    db.refresh(expense)
    db.commit()
    return expense


@router.get("/{expense_id}", response_model=ExpenseOut, responses=NOT_FOUND)
def get_expense(expense: OwnExpense) -> Expense:
    return expense


@router.put("/{expense_id}", response_model=ExpenseOut, responses=NOT_FOUND)
def update_expense(data: ExpenseIn, expense: OwnExpense, db: DbSession) -> Expense:
    for field, value in data.model_dump().items():
        setattr(expense, field, value)
    db.flush()
    db.refresh(expense)
    db.commit()
    return expense


@router.delete(
    "/{expense_id}", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND
)
def delete_expense(expense: OwnExpense, db: DbSession) -> None:
    db.delete(expense)
    db.commit()
