import pytest

from tests.conftest import OAK, RIVERSIDE

NEW_EXPENSE = {
    "date": "2026-12-10",
    "vendor": "Paint Shop",
    "amount": "99.90",
    "note": "Façade paint 🙂",
}


def test_accounts_are_listed_without_header(client):
    response = client.get("/api/accounts")

    assert response.status_code == 200
    assert response.json() == [
        {"id": 1, "name": "Oak Street LLC"},
        {"id": 2, "name": "Riverside Homes LLC"},
    ]


def test_created_expense_appears_in_list(client):
    response = client.post("/api/expenses", json=NEW_EXPENSE, headers=OAK)

    assert response.status_code == 201
    created = response.json()
    assert created == {"id": created["id"], "account_id": 1, **NEW_EXPENSE}
    assert created in client.get("/api/expenses", headers=OAK).json()


def test_list_is_sorted_newest_first(client):
    same_day = client.post(
        "/api/expenses", json=NEW_EXPENSE | {"date": "2026-11-15"}, headers=OAK
    ).json()

    ids = [e["id"] for e in client.get("/api/expenses", headers=OAK).json()]

    assert ids == [same_day["id"], 3, 2, 1]


def test_get_one_expense(client):
    response = client.get("/api/expenses/2", headers=OAK)

    assert response.status_code == 200
    assert response.json() == {
        "id": 2,
        "account_id": 1,
        "date": "2026-11-10",
        "vendor": "City Electric",
        "amount": "320.45",
        "note": None,
    }


def test_update_own_expense(client):
    response = client.put("/api/expenses/2", json=NEW_EXPENSE, headers=OAK)

    assert response.status_code == 200
    assert response.json() == {"id": 2, "account_id": 1, **NEW_EXPENSE}
    assert client.get("/api/expenses/2", headers=OAK).json() == response.json()


def test_update_with_same_values_is_not_an_error(client):
    client.put("/api/expenses/2", json=NEW_EXPENSE, headers=OAK)

    assert client.put("/api/expenses/2", json=NEW_EXPENSE, headers=OAK).status_code == 200


def test_delete_own_expense(client):
    response = client.delete("/api/expenses/2", headers=OAK)

    assert response.status_code == 204
    assert client.get("/api/expenses/2", headers=OAK).status_code == 404
    assert client.delete("/api/expenses/2", headers=OAK).status_code == 404


def test_missing_expense_returns_404(client):
    assert client.get("/api/expenses/999", headers=RIVERSIDE).status_code == 404


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("amount", "-5.00"),
        ("amount", "0"),
        ("amount", "0.001"),
        ("amount", "10000000000"),
        ("amount", "abc"),
        ("vendor", ""),
        ("vendor", "   "),
        ("vendor", "x" * 256),
        ("date", "2026-02-30"),
        ("date", 0),
        ("date", "0"),
        ("date", "1700006400"),
        ("note", "x" * 1001),
    ],
)
def test_invalid_field_returns_422(client, field, value):
    body = NEW_EXPENSE | {field: value}

    created = client.post("/api/expenses", json=body, headers=OAK)
    updated = client.put("/api/expenses/1", json=body, headers=OAK)

    assert created.status_code == updated.status_code == 422
    assert created.json()["detail"][0]["loc"] == ["body", field]
    assert len(client.get("/api/expenses", headers=OAK).json()) == 3
    assert client.get("/api/expenses/1", headers=OAK).json()["vendor"] == "Acme Plumbing"


@pytest.mark.parametrize(
    "content",
    [
        "{broken",
        '{"date": "2026-12-10", "vendor": "x", "amount": 1e999}',
        '{"date": "2026-12-10", "vendor": "x", "amount": NaN}',
        '{"date": "2026-12-10", "vendor": "\\ud800", "amount": "1.00"}',
    ],
    ids=["broken-json", "infinity", "nan", "broken-unicode"],
)
def test_unusual_body_returns_422(client, content):
    response = client.post(
        "/api/expenses",
        content=content,
        headers=OAK | {"Content-Type": "application/json"},
    )

    assert response.status_code == 422


@pytest.mark.parametrize("field", ["date", "vendor", "amount"])
def test_missing_field_returns_422(client, field):
    body = {key: value for key, value in NEW_EXPENSE.items() if key != field}

    assert client.post("/api/expenses", json=body, headers=OAK).status_code == 422


def test_amount_is_returned_with_two_decimals(client):
    body = NEW_EXPENSE | {"amount": "12.5"}

    created = client.post("/api/expenses", json=body, headers=OAK).json()
    updated = client.put("/api/expenses/1", json=body, headers=OAK).json()

    assert created["amount"] == updated["amount"] == "12.50"


@pytest.mark.parametrize("amount", ["0.01", "9999999999.99"])
def test_amount_limits_are_stored_exactly(client, amount):
    created = client.post(
        "/api/expenses", json=NEW_EXPENSE | {"amount": amount}, headers=OAK
    ).json()

    stored = client.get(f"/api/expenses/{created['id']}", headers=OAK).json()
    assert stored["amount"] == amount
