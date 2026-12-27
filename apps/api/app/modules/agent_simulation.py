"""Deterministic synthetic scenario and an isolated preference adapter for research."""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from time import monotonic
from typing import Literal
from uuid import UUID

SCENARIO_REVISION = "p507-learning-v1"
SCENARIO_SEED = 507
AC = {"P507-AC-01": "available", "P507-AC-02": "offline"}
Topic = Literal["ai", "webxr"]


def seed_observations(objects: Mapping[str, UUID], *, expanded: bool):
    for key, status in AC.items():
        if key in objects:
            yield "equipment_status", objects[key], {"status": status}
    if expanded:
        for key, status in {
            "P507-COMPUTER-01": "available",
            "P507-COMPUTER-02": "maintenance",
            "P507-PROJECTOR-01": "available",
            "P507-TV-LARGE": "offline",
        }.items():
            if key in objects:
                yield "equipment_status", objects[key], {"status": status}
        yield "room_schedule", None, {"status": "free", "activity": "Buổi thực hành mô phỏng"}
        if "P507-POSTER-01" in objects:
            yield (
                "exhibit_info",
                objects["P507-POSTER-01"],
                {
                    "title": "AI và tương tác WebXR",
                    "text": "Hiện vật mô phỏng minh họa nhận diện vật và điều hướng trong cảnh 3D.",
                },
            )


@dataclass(frozen=True)
class Preference:
    topic: Topic
    version: int


class PreferenceMemory:
    """Process-local research fixture. No Product Visitor identity or transcript."""

    def __init__(self, ttl: float, clock: Callable[[], float] = monotonic):
        if not 0 < ttl <= 3600:
            raise ValueError("Invalid synthetic preference lifetime")
        self._ttl = ttl
        self._clock = clock
        self._consents: dict[str, float] = {}
        self._preferences: dict[str, Preference] = {}

    def read(self, subject: str) -> Preference | None:
        if subject not in self._consents or self._consents[subject] <= self._clock():
            self.revoke(subject)
            return None
        return self._preferences.get(subject)

    def consent(self, subject: str) -> None:
        if not subject.startswith("synthetic:") or not 10 < len(subject) <= 64:
            raise ValueError("Synthetic subject required")
        self.read(subject)
        self._consents[subject] = self._clock() + self._ttl

    def update(self, subject: str, topic: Topic) -> Preference:
        previous = self.read(subject)
        if subject not in self._consents:
            raise PermissionError("Active synthetic consent required")
        if topic not in {"ai", "webxr"}:
            raise ValueError("Invalid synthetic topic")
        result = Preference(topic, previous.version + 1 if previous else 1)
        self._preferences[subject] = result
        return result

    def forget(self, subject: str) -> None:
        self._preferences.pop(subject, None)

    def revoke(self, subject: str) -> None:
        self._consents.pop(subject, None)
        self.forget(subject)
