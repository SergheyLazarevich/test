from alembic import command
from sqlalchemy import delete, func, select, text

from app.models import Account, Expense
from app.seed import seed


def count(db, model):
    return db.scalar(select(func.count()).select_from(model))


def test_migration_matches_models(alembic_config):
    command.check(alembic_config)


def test_tables_use_innodb_and_decimal(db):
    engines = db.scalars(
        text(
            "SELECT engine FROM information_schema.tables "
            "WHERE table_schema = DATABASE() AND table_name IN ('accounts', 'expenses')"
        )
    ).all()
    amount_type = db.scalar(
        text(
            "SELECT column_type FROM information_schema.columns "
            "WHERE table_schema = DATABASE() "
            "AND table_name = 'expenses' AND column_name = 'amount'"
        )
    )

    assert engines == ["InnoDB", "InnoDB"]
    assert amount_type == "decimal(12,2)"


def test_second_seed_does_not_create_duplicates(db):
    assert seed(db) is False

    assert count(db, Account) == 2
    assert count(db, Expense) == 5


def test_second_seed_does_not_restore_deleted_expense(db):
    db.execute(delete(Expense).where(Expense.id == 1))
    db.commit()

    seed(db)

    assert db.get(Expense, 1) is None
