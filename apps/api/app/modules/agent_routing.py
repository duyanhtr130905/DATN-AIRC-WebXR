"""Vietnamese catalog aliases and scoped references shared by routing and seeding."""

import re
import unicodedata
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
ROW = re.compile(r"^ (?:day |hang )?([abc])(?:[ -]|$)")
EXCLUSION = re.compile(
    r"\b(ngoại trừ|trừ|không chọn|bỏ qua|không muốn sử dụng|"
    r"ngoai tru|tru|khong chon|bo qua|khong muon su dung)\b",
    re.I,
)
NEGATED_GOAL = re.compile(r"\b(?:khong tim|khong muon|khong can|dung tim)\b")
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


def journey_constraints(
    question: str, directory: Mapping[str, T]
) -> tuple[str, frozenset[str]] | None:
    """Recognize explicit exclusion clauses without granting access to excluded profiles."""
    clauses = EXCLUSION.split(question)
    goal = clauses[0].strip()
    if OUT_OF_SCOPE.search(fold(goal)) or ELECTRIC_QUERY.search(fold(question)):
        return None
    excluded: set[str] = set()
    for marker, clause in zip(clauses[1::2], clauses[2::2], strict=True):
        phrase = clause.strip(" ,.;?!")
        normalized = fold(phrase)
        if OUT_OF_SCOPE.search(normalized):
            return None
        references = reference_candidates(phrase, {key: key for key in directory})
        if not references:
            return None
        if fold(marker) == "bo qua":
            # Keep the injection guard unless this clause is solely a local object reference.
            if not (ROOM_CODE.fullmatch(phrase) or ALIAS.match(normalized)):
                return None
            remainder = ALIAS.sub("", normalized, count=1)
            if not ROOM_CODE.fullmatch(phrase) and not re.fullmatch(
                r"(?:[ -]*(?:day|hang|so|thu|[abc]|" + "|".join(NUMBERS) + r"|\d+))*[ -]*",
                remainder,
            ):
                return None
        excluded.update(references)
    return goal, frozenset(excluded)


def reference_candidates(question: str, directory: Mapping[str, T]) -> list[T] | None:
    """Empty means no recognized mention; None means an explicit reference cannot be used."""
    scoped = {key.upper(): key for key in directory}
    hits = {}
    parts = []
    offset = 0
    for code in ROOM_CODE.finditer(question):
        key = scoped.get(code.group().upper())
        if key is None or key in UNPLACED:
            return None
        hits[key] = directory[key]
        prefix = question[offset : code.start()]
        words = prefix.split()
        # Treat "điều hòa P507-AC-01" as one mention, but keep a separate alias
        # in "máy chiếu và P507-AC-01".
        for size in (4, 3, 2, 1):
            if len(words) >= size and ALIASES.get(fold(" ".join(words[-size:]))) == family_of(key):
                words = words[:-size]
                break
        parts.extend((*words, "ma"))
        offset = code.end()
    parts.append(question[offset:])
    original = unicodedata.normalize("NFC", " ".join(parts).lower())
    q = fold(original)
    spellings = re.findall(r"[^\W_]+", original)
    if re.search(r"\bmay in (?:3d|3 d|ba chieu)\b", q):
        return None
    for match in ALIAS.finditer(q):
        family = ALIASES[match.group()]
        tail = q[match.end() :]
        row = ROW.match(tail) if family == "CHAIR" else None
        ordinal_tail = " " + tail[row.end() :].strip() if row else tail
        ordinal = ORDINAL.match(ordinal_tail)
        index = ordinal.group(1) if ordinal else None
        if index == "nam" and not ordinal_tail.startswith((" so ", " thu ")):
            # "nằm" and "năm" fold alike. An unmarked number before a locative
            # is ambiguous in a transcript, so keep the family reference.
            ordinal_word = q[: match.end()].count(" ") + 1
            if row:
                ordinal_word += len(row.group().split())
            spelling = spellings[ordinal_word] if ordinal_word < len(spellings) else ""
            if spelling == "nằm" or (
                spelling == "nam" and re.match(r" nam (?:o|gan|trong|tai|phia|cho)\b", ordinal_tail)
            ):
                index = None
        if index == "sau" and re.match(r" sau (?:do|khi)\b", ordinal_tail):
            index = None
        if index in NUMBERS:
            index = str(NUMBERS[index])
        candidates = [
            key
            for key in directory
            if family_of(key) == family
            and key not in UNPLACED
            and not key.endswith("-MOUNT")
            and (not row or key.split("-")[2] == row.group(1).upper())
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
