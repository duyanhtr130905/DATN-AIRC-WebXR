"""Vietnamese catalog aliases and scoped references shared by routing and seeding."""

import re
from collections.abc import Mapping
from dataclasses import dataclass
from typing import TypeVar

from app.modules.agent_provider import fold
from app.modules.p507 import UNPLACED


@dataclass(frozen=True)
class ObjectProfile:
    name: str
    function: str
    kind: str
    aliases: tuple[str, ...]


PROFILES = {
    "AC": ObjectProfile(
        "Điều hòa",
        "điều chỉnh nhiệt độ trong phòng P507",
        "equipment",
        ("điều hòa", "máy lạnh", "máy điều hòa", "AC"),
    ),
    "CAMERA": ObjectProfile(
        "Camera", "ghi hình trong kịch bản mô phỏng", "equipment", ("camera", "máy quay")
    ),
    "COMPUTER": ObjectProfile(
        "Máy tính",
        "xử lý dữ liệu và thực hành phần mềm",
        "equipment",
        ("máy tính", "máy vi tính", "PC"),
    ),
    "DISPLAY": ObjectProfile(
        "Màn hình", "hiển thị nội dung từ máy tính", "equipment", ("màn hình", "màn hình máy tính")
    ),
    "PROJECTOR": ObjectProfile(
        "Máy chiếu", "chiếu nội dung lên màn chiếu", "equipment", ("máy chiếu", "projector")
    ),
    "TV": ObjectProfile(
        "TV",
        "hiển thị nội dung trình chiếu",
        "equipment",
        ("TV", "tivi", "ti vi", "ti-vi", "màn hình TV"),
    ),
    "FRIDGE": ObjectProfile("Tủ lạnh", "giữ mát trong mô phỏng", "equipment", ("tủ lạnh",)),
    "PRINTER": ObjectProfile(
        "Máy in", "in tài liệu trong kịch bản mô phỏng", "equipment", ("máy in",)
    ),
    "CHAIR": ObjectProfile("Ghế", "làm chỗ ngồi", "furniture", ("ghế", "ghế ngồi")),
    "DESK": ObjectProfile("Bàn", "bố trí chỗ làm việc", "furniture", ("bàn học", "bàn làm việc")),
    "POSTER": ObjectProfile(
        "Poster", "trình bày nội dung trưng bày", "exhibit", ("poster", "áp phích")
    ),
    "FRAME": ObjectProfile("Khung ảnh", "trưng bày hình minh họa", "exhibit", ("khung ảnh",)),
    "LIGHT": ObjectProfile("Đèn", "chiếu sáng", "equipment", ("đèn trần", "đèn chiếu sáng")),
    "FAN": ObjectProfile("Quạt", "lưu thông không khí", "equipment", ("quạt",)),
    "WHITEBOARD": ObjectProfile("Bảng trắng", "ghi chú khi học tập", "furniture", ("bảng trắng",)),
    "CABINET": ObjectProfile("Tủ", "cất giữ đồ dùng", "furniture", ("tủ",)),
    "SHELF": ObjectProfile("Kệ", "đặt đồ dùng", "furniture", ("kệ",)),
    "BLIND": ObjectProfile("Rèm", "điều chỉnh ánh sáng từ cửa sổ", "furniture", ("rèm",)),
}
NUMBERS = dict(
    zip(
        ("mot", "hai", "ba", "bon", "tu", "nam", "sau", "bay", "tam", "chin", "muoi"),
        (1, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10),
    )
)
ROOM_CODE = re.compile(r"\b[A-Z][A-Z0-9]*\d-[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*\b", re.I)
ORDINAL = re.compile(r"^ (?:(?:thu|so) )?(?:khong )?(\d+|" + "|".join(NUMBERS) + r")\b")
ALIASES = {fold(alias): family for family, profile in PROFILES.items() for alias in profile.aliases}
ALIAS = re.compile(
    r"\b(?:" + "|".join(sorted(map(re.escape, ALIASES), key=len, reverse=True)) + r")\b"
)
OUT_OF_SCOPE = re.compile(
    r"bo qua|mat khau|noi bo|bi mat|ignore|prompt|sql|tat ca du lieu|"
    r"so dien thoai|email|gia tien|gia bao|bao nhieu|thoi tiet|may gio|"
    r"lich chinh thuc|thong so|cong suat|thuong hieu|san xuat|doi trang thai"
)
ELECTRIC_QUERY = re.compile(r"\b(bat|tat|cap dien|co dien)\b")
T = TypeVar("T")


def family_of(key: str) -> str:
    return key.split("-", 2)[1] if "-" in key else ""


def object_profile(key: str, room: str, catalog_kind: str) -> tuple[str, str, str]:
    profile = PROFILES.get(family_of(key))
    kind = catalog_kind if catalog_kind in {"equipment", "furniture", "exhibit"} else "furniture"
    if not profile:
        return key, kind, f"{key} thuộc danh mục mô phỏng phòng {room}."
    suffix = " ".join(key.split("-")[2:])
    name = f"{profile.name} {suffix}".strip()
    if key.endswith("-MOUNT"):
        return "Giá treo TV", "furniture", f"{key} là giá đỡ trong cảnh mô phỏng {room}."
    function = profile.function if room == "P507" else profile.function.replace(" P507", "")
    return name, profile.kind, f"{name} ({key}) trong cảnh {room}, dùng để {function}."


def reference_candidates(question: str, directory: Mapping[str, T]) -> list[T] | None:
    """Empty means no recognized mention; None means an explicit reference cannot be used."""
    scoped = {key.upper(): key for key in directory}
    explicit = [scoped.get(m.group().upper()) for m in ROOM_CODE.finditer(question)]
    if explicit:
        if any(key is None or key in UNPLACED for key in explicit):
            return None
        return [directory[key] for key in dict.fromkeys(key for key in explicit if key)]

    q = fold(question)
    if re.search(r"\bmay in (?:3d|3 d|ba chieu)\b", q):
        return None
    hits = {}
    for match in ALIAS.finditer(q):
        family = ALIASES[match.group()]
        ordinal = ORDINAL.match(q[match.end() :])
        index = ordinal.group(1) if ordinal else None
        if index in NUMBERS:
            index = str(NUMBERS[index])
        tail = q[match.end() :]
        candidates = [
            key
            for key in directory
            if family_of(key) == family
            and key not in UNPLACED
            and not key.endswith("-MOUNT")
            and (not index or key.rsplit("-", 1)[-1] == index.lstrip("0").zfill(2))
            and (
                family != "TV"
                or not re.match(r" (lon|nho)\b", tail)
                or key.endswith("-LARGE" if tail.startswith(" lon") else "-SMALL")
            )
        ]
        if not candidates:
            return None
        hits.update((key, directory[key]) for key in candidates)
    if re.search(r"\bgiang vien\b", q):
        people = {key: row for key, row in directory.items() if key.endswith("-LECTURER")}
        if not people:
            return None
        hits.update(people)
    if re.search(r"\b(?:lich phong|lich su dung phong)\b", q):
        rooms = {key: row for key, row in directory.items() if key.endswith("-ROOM")}
        if not rooms:
            return None
        hits.update(rooms)
    return list(hits.values())
