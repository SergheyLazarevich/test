import pytest

from tests.conftest import OAK, RIVERSIDE

BODY = {"date": "2026-12-10", "vendor": "Hacker", "amount": "1.00"}

ALL_ENDPOINTS = [
    ("GET", "/api/expenses"),
    ("POST", "/api/expenses"),
    ("GET", "/api/expenses/1"),
    ("PUT", "/api/expenses/1"),
    ("DELETE", "/api/expenses/1"),
]


def test_list_contains_only_own_expenses(client):
    oak = client.get("/api/expenses", headers=OAK).json()
    riverside = client.get("/api/expenses", headers=RIVERSIDE).json()

    assert [e["id"] for e in oak] == [3, 2, 1]
    assert [e["id"] for e in riverside] == [5, 4]


def test_reading_foreign_expense_returns_404(client):
    foreign = client.get("/api/expenses/1", headers=RIVERSIDE)
    missing = client.get("/api/expenses/999", headers=RIVERSIDE)

    assert foreign.status_code == missing.status_code == 404
    assert foreign.json() == missing.json()


def test_updating_foreign_expense_returns_404_and_keeps_it(client):
    before = client.get("/api/expenses/1", headers=OAK).json()

    response = client.put("/api/expenses/1", json=BODY, headers=RIVERSIDE)

    assert response.status_code == 404
    assert client.get("/api/expenses/1", headers=OAK).json() == before


def test_deleting_foreign_expense_returns_404_and_keeps_it(client):
    before = client.get("/api/expenses/1", headers=OAK).json()

    response = client.delete("/api/expenses/1", headers=RIVERSIDE)

    assert response.status_code == 404
    assert client.get("/api/expenses/1", headers=OAK).json() == before


@pytest.mark.parametrize(("method", "url"), [("POST", "/api/expenses"), ("PUT", "/api/expenses/1")])
def test_account_id_in_body_is_ignored(client, method, url):
    response = client.request(method, url, json=BODY | {"account_id": 2}, headers=OAK)

    assert response.is_success
    assert response.json()["account_id"] == 1
    assert len(client.get("/api/expenses", headers=RIVERSIDE).json()) == 2


@pytest.mark.parametrize(("method", "url"), ALL_ENDPOINTS)
@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"X-Account-Id": ""},
        {"X-Account-Id": "999"},
        {"X-Account-Id": "abc"},
        {"X-Account-Id": "-1"},
        {"X-Account-Id": "1 OR 1=1"},
        {"X-Account-Id": "9" * 5000},
    ],
    ids=["missing", "empty", "unknown", "text", "negative", "injection", "huge"],
)
def test_without_valid_account_returns_401(client, method, url, headers):
    assert client.request(method, url, json=BODY, headers=headers).status_code == 401


@pytest.mark.parametrize(("method", "url"), ALL_ENDPOINTS)
def test_401_has_priority_over_invalid_data(client, method, url):
    assert client.request(method, url, json={"amount": -1}).status_code == 401


@pytest.mark.parametrize("content", [b"{broken", b"\xff\xfe"], ids=["json", "encoding"])
@pytest.mark.parametrize(("method", "url"), ALL_ENDPOINTS)
@pytest.mark.parametrize("account", [{}, {"X-Account-Id": "999"}], ids=["missing", "unknown"])
def test_401_has_priority_over_broken_body(client, method, url, content, account):
    headers = {"Content-Type": "application/json", **account}

    assert client.request(method, url, content=content, headers=headers).status_code == 401
