from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace

import pytest

from app.modules.agent_tasks import Proposal, TaskStore


def proposal():
    return Proposal(
        "room", "r1", None, "guide", "ac",
        (("ac", 1, "object"), ("guide", 1, "None")), (("ac", "state", 1),),
    )


def test_expiry_capacity_and_supersession():
    now = [1]
    store = TaskStore(lambda: now[0], capacity=2)
    stale = store.begin("a")
    live = store.begin("a")
    assert not store.publish("a", stale, proposal())
    assert store.publish("a", live, proposal())
    store.cancel("a", stale)
    assert store.pending("a", live) == proposal()
    assert store.pending("b", live) is None
    store.begin("b")
    store.begin("c")
    assert store.pending("a", live) is None
    current = store.begin("b")
    assert store.publish("b", current, proposal())
    now[0] += 300
    assert not store.confirm("b", current, proposal(), handoff=True)


@pytest.mark.parametrize(
    "changes",
    [
        dict(room="other"), dict(revision="r2"), dict(visit="ended"),
        dict(receiver="new"), dict(target="other"), dict(profiles=()),
        dict(observations=(("ac", "state", 2),)), dict(observations=()),
    ],
)
def test_stale_proposal_revoked(changes):
    store = TaskStore()
    token = store.begin("a")
    store.publish("a", token, proposal())
    assert not store.confirm("a", token, replace(proposal(), **changes), handoff=False)
    assert store.pending("a", token) is None


def test_atomic_confirmation():
    store = TaskStore()
    token = store.begin("one")
    store.publish("one", token, proposal())
    assert store.confirm("one", token, proposal(), handoff=False)

    def claim(_):
        return store.confirm("one", token, proposal(), handoff=True)

    with ThreadPoolExecutor(max_workers=4) as pool:
        assert sum(pool.map(claim, range(16))) == 1
