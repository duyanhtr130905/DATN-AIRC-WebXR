"""Single-worker continuation store. Retain references, never utterances or audio."""

from collections import OrderedDict
from collections.abc import Callable
from dataclasses import dataclass
from secrets import token_urlsafe
from threading import Lock
from time import monotonic


@dataclass(frozen=True)
class Proposal:
    room: str
    revision: str
    visit: str | None
    receiver: str
    target: str
    profiles: tuple[tuple[str, int, str], ...]
    observations: tuple[tuple[str, str, int], ...]


@dataclass(frozen=True)
class Entry:
    token: str
    until: float
    proposal: Proposal | None = None


class TaskStore:
    """Compare-and-set at completion prevents late requests reviving a cancelled turn."""

    def __init__(self, clock: Callable[[], float] = monotonic, capacity: int = 512):
        if capacity < 1:
            raise ValueError("A store needs positive capacity")
        self.clock = clock
        self.capacity = capacity
        self._lock = Lock()
        self._entries: OrderedDict[str, Entry] = OrderedDict()

    def begin(self, owner: str) -> str:
        with self._lock:
            self._entries.pop(owner, None)
            now = self.clock()
            while self._entries and (
                len(self._entries) >= self.capacity
                or next(iter(self._entries.values())).until <= now
            ):
                self._entries.popitem(last=False)
            token = token_urlsafe(24)
            self._entries[owner] = Entry(token, now + 300)
            return token

    def _get(self, owner: str, token: str) -> Entry | None:
        entry = self._entries.get(owner)
        if entry and entry.until <= self.clock():
            del self._entries[owner]
            return None
        return entry if entry and entry.token == token else None

    def publish(self, owner: str, token: str, proposal: Proposal) -> bool:
        with self._lock:
            entry = self._get(owner, token)
            if not entry or entry.proposal is not None:
                return False
            self._entries[owner] = Entry(token, entry.until, proposal)
            return True

    def pending(self, owner: str, token: str) -> Proposal | None:
        with self._lock:
            entry = self._get(owner, token)
            return entry.proposal if entry else None

    def cancel(self, owner: str, token: str) -> None:
        with self._lock:
            if self._get(owner, token):
                del self._entries[owner]

    def confirm(self, owner: str, token: str, current: Proposal, *, handoff: bool) -> bool:
        with self._lock:
            entry = self._get(owner, token)
            if not entry or entry.proposal is None:
                return False
            valid = entry.proposal == current
            if handoff or not valid:
                del self._entries[owner]
            return valid
