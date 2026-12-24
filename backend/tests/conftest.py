from collections.abc import Iterator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.config import settings
from app.db import SessionLocal
from app.main import app
from app.models import Account, Expense
from app.seed import seed

OAK = {"X-Account-Id": "1"}
RIVERSIDE = {"X-Account-Id": "2"}


@pytest.fixture(scope="session")
def alembic_config() -> Config:
    return Config("alembic.ini")


@pytest.fixture(scope="session", autouse=True)
def migrated_database(alembic_config: Config) -> None:
    if not settings.db_name.endswith("_test"):
        pytest.exit(f"Tests wipe the tables, but {settings.db_name} is not a test database", 1)
    command.upgrade(alembic_config, "head")


@pytest.fixture
def db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session


@pytest.fixture(autouse=True)
def initial_data(migrated_database: None) -> None:
    with SessionLocal() as session:
        session.execute(delete(Expense))
        session.execute(delete(Account))
        session.commit()
        seed(session)


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client
