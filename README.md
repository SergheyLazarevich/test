# Expense Tracker

A web application where each account sees and changes only its own expenses.

**Stack:** FastAPI, SQLAlchemy 2, Alembic, MariaDB, Next.js (App Router), TypeScript, Mantine, TanStack Query, Docker Compose.

## Getting started

Docker is the only requirement. From the repository root:

```bash
cp .env.example .env
docker compose up --build
```

| What | Address |
|---|---|
| Application | http://localhost:3000 |
| Swagger | http://localhost:8000/docs |

The backend waits for the database, runs the migrations and loads the initial data by itself. If port 3000 or 8000 is taken, change `FRONTEND_PORT` or `BACKEND_PORT` in `.env`.

Stop the application and keep the data:

```bash
docker compose down
```

Stop it and delete the data: `docker compose down -v`. You also need this after changing the passwords in `.env`, because MariaDB stores them on the first start.

## Tests

Docker is enough here too, and the application does not have to be running:

```bash
docker compose -f docker-compose.test.yml run --rm --build tests
docker compose -f docker-compose.test.yml down
```

The tests use a separate MariaDB that keeps its data in memory, so they never touch the main database. The same Alembic migration creates the schema.

## API

The account is passed in the `X-Account-Id` header. This is a simplified replacement for authentication, as the assignment requires.

| Method | Path | Description |
|---|---|---|
| GET | `/api/accounts` | List of accounts, no header needed |
| GET | `/api/expenses` | Expenses of the account, newest first |
| POST | `/api/expenses` | Creates an expense |
| GET | `/api/expenses/{id}` | Returns one expense |
| PUT | `/api/expenses/{id}` | Updates an expense |
| DELETE | `/api/expenses/{id}` | Deletes an expense |

- `401` - the header is missing or the account does not exist.
- `404` - the expense does not exist or belongs to another account. The response is the same in both cases.
- `422` - the data is invalid.

## How it works

**Isolation** ([deps.py](backend/app/deps.py)). An expense is always looked up by `id` and `account_id` together, in one function shared by GET, PUT and DELETE. The request schema has no `account_id` field, so a value sent in the body is ignored.

**Amounts.** `DECIMAL(12, 2)` in the database, `Decimal` in Python, the string `"1250.00"` in JSON. The page converts an amount to a number only to display it.

**Initial data** ([seed.py](backend/app/seed.py)). It is loaded only when the database has no accounts. A restart neither creates duplicates nor brings back deleted expenses.

**Switching accounts** ([ExpensesPage.tsx](frontend/components/ExpensesPage.tsx), [queries.ts](frontend/lib/queries.ts)). The selected account is stored only in the page address. The account id is part of the cache key, so a late response cannot end up in another account's list.

**Form and deletion** ([validation.ts](frontend/lib/validation.ts), [queries.ts](frontend/lib/queries.ts)). Browser errors and `422` responses are shown next to their fields. To see a real `422`, enter the year `12026`: the browser accepts it and the API does not. A deleted row is hidden at once and reappears in its place if the request fails.

**Proxy.** The browser calls `/api/*` on the frontend address, and Next.js forwards the requests to the backend. CORS is not needed.

## Structure

```
backend/
  app/          API, models, schemas, initial data
  migrations/   Alembic migrations
  tests/        pytest tests
frontend/
  app/          page and providers
  components/   form, table, states
  lib/          API client, queries, form validation
docker-compose.yml        db, backend, frontend
docker-compose.test.yml   tests with their own database
```
