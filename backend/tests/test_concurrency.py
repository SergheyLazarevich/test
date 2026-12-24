from collections import Counter
from concurrent.futures import ThreadPoolExecutor

from tests.conftest import OAK

BODY = {"date": "2026-12-10", "vendor": "Paint Shop", "amount": "99.90"}


def send_all(client, methods):
    def send(method):
        body = BODY if method == "PUT" else None
        return client.request(method, "/api/expenses/1", json=body, headers=OAK).status_code

    with ThreadPoolExecutor(max_workers=len(methods)) as pool:
        return Counter(pool.map(send, methods))


def test_parallel_updates_all_succeed(client):
    assert send_all(client, ["PUT"] * 20) == {200: 20}


def test_parallel_deletes_succeed_once(client):
    assert send_all(client, ["DELETE"] * 20) == {204: 1, 404: 19}


def test_parallel_update_and_delete_do_not_fail(client):
    statuses = send_all(client, ["PUT", "DELETE"] * 10)

    assert statuses[204] == 1
    assert set(statuses) <= {200, 204, 404}
