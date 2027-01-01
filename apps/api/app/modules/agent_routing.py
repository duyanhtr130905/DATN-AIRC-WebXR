"""Vietnamese catalog aliases and scoped references shared by routing and seeding."""

import json
import re
import unicodedata
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Literal, NamedTuple, TypeVar

from app.modules.agent_provider import fold
from app.modules.p507 import ROOT, UNPLACED


@dataclass(frozen=True)
class ObjectProfile:
    name: str
    function: str
    kind: str
    aliases: tuple[str, ...]


LABELS = json.loads((ROOT / "docs/m6/p507-labels.json").read_bytes())
LABEL_IDS = {fold(label): key for key, label in LABELS.items()}
FULL_NAME = re.compile(r"\b(?:" + "|".join(sorted(LABEL_IDS, key=len, reverse=True)) + r")\b")


def intent_text(question: str) -> str:
    # A noun phrase can itself contain a verb or a state keyword (e.g. "bát", "trưng bày").
    return FULL_NAME.sub("doituong", fold(question))


PROFILES = {
    "AC": ObjectProfile(
        "Điều hòa",
        "điều chỉnh nhiệt độ trong phòng P507",
        "equipment",
        (
            "điều hòa không khí",
            "điều hoà không khí",
            "điều hòa",
            "điều hoà",
            "máy lạnh",
            "máy điều hòa",
            "máy điều hoà",
            "AC",
        ),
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
    "LIGHT": ObjectProfile("Đèn", "chiếu sáng", "equipment", ("đèn", "đèn trần", "đèn chiếu sáng")),
    "FAN": ObjectProfile("Quạt", "lưu thông không khí", "equipment", ("quạt",)),
    "WHITEBOARD": ObjectProfile("Bảng trắng", "ghi chú khi học tập", "furniture", ("bảng trắng",)),
    "CABINET": ObjectProfile("Tủ", "cất giữ đồ dùng", "furniture", ("tủ",)),
    "SHELF": ObjectProfile("Kệ", "đặt đồ dùng", "furniture", ("kệ",)),
    "BLIND": ObjectProfile("Rèm", "điều chỉnh ánh sáng từ cửa sổ", "furniture", ("rèm",)),
}
PROFILES.update(
    {
        "DOOR": ObjectProfile(
            "Cửa ra vào", "thể hiện lối ra vào", "furniture", ("cửa ra vào", "cánh cửa", "door")
        ),
        "HEX": ObjectProfile(
            "Cụm lục giác", "minh họa phần trang trí", "exhibit", ("cụm lục giác", "ô lục giác")
        ),
        "LOGO": ObjectProfile(
            "Logo", "thể hiện nhận diện trong cảnh", "exhibit", ("logo", "biểu trưng")
        ),
        "SHOE": ObjectProfile("Kệ giày", "đặt giày", "furniture", ("kệ giày", "giá để giày")),
        "UTILITY": ObjectProfile(
            "Kệ đồ dùng", "đặt đồ dùng", "furniture", ("kệ đồ dùng", "kệ tiện ích")
        ),
        "WASTE": ObjectProfile("Thùng rác", "thu gom rác", "furniture", ("thùng rác", "sọt rác")),
        "WATER": ObjectProfile(
            "Vật dụng nước uống", "minh họa khu vực nước uống", "furniture", ("vật dụng nước uống",)
        ),
        "WINDOW": ObjectProfile(
            "Cửa sổ", "thể hiện ô cửa lấy sáng", "furniture", ("cửa sổ", "window")
        ),
        "CLOCK": ObjectProfile(
            "Đồng hồ", "minh họa vật dụng xem giờ", "furniture", ("đồng hồ", "đồng hồ treo tường")
        ),
        "COFFEE": ObjectProfile(
            "Máy pha cà phê",
            "minh họa thiết bị pha cà phê",
            "equipment",
            ("máy pha cà phê", "coffee maker"),
        ),
        "ORCHID": ObjectProfile(
            "Chậu lan", "minh họa phần trang trí", "exhibit", ("chậu lan", "hoa lan")
        ),
        "SPRAY": ObjectProfile(
            "Bình xịt", "minh họa một vật dụng", "furniture", ("bình xịt", "chai xịt")
        ),
        "TEA": ObjectProfile(
            "Bộ ấm trà", "minh họa đồ dùng uống trà", "furniture", ("bộ ấm trà", "bộ trà", "ấm trà")
        ),
    }
)

# A variant matches a suffix within a family, never an unrelated object or UUID.
VARIANTS = {
    ("TV", "LARGE-MOUNT"): ObjectProfile(
        "Giá treo TV",
        "đỡ TV trong cảnh",
        "furniture",
        ("giá treo TV", "giá treo tivi", "giá treo ti vi", "giá đỡ TV", "giá đỡ tivi", "TV mount"),
    ),
    ("WATER", "DISPENSER"): ObjectProfile(
        "Cây nước",
        "minh họa điểm lấy nước",
        "equipment",
        ("cây nước", "máy nước uống", "bình lấy nước", "water dispenser"),
    ),
    ("WATER", "JUG"): ObjectProfile(
        "Bình nước", "minh họa vật chứa nước", "furniture", ("bình nước", "can nước", "water jug")
    ),
}
NUMBERS = dict(
    zip(
        ("mot", "hai", "ba", "bon", "tu", "nam", "sau", "bay", "tam", "chin", "muoi"),
        (1, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10),
    )
)
ROOM_CODE = re.compile(r"\b[A-Z][A-Z0-9]*\d-[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*\b", re.I)
QUALIFIERS = {
    "TV": {"lon": "LARGE", "nho": "SMALL"},
    "HEX": {"trai": "L", "phai": "R"},
    "CABINET": {"thap": "LOW", "ho so": "FILES"},
}
ORDINAL = re.compile(r"^ (?:(?:thu|so) )?(?:khong )?(\d+|" + "|".join(NUMBERS) + r")\b")
# Keep the original spelling for ordinal disambiguation. A status predicate
# belongs to STATE_WORDS, even when it starts with "không phải là".
EXCLUSION = re.compile(
    r"\b(ngoại trừ|trừ|ngoai tru|tru|tránh|tranh(?! treo (?:tường|tuong))|"
    r"không bao gồm|khong bao gom|né|ne|đừng đề xuất|dung de xuat|"
    r"(?:không dùng|khong dung)(?! (?:được|duoc)\b)|"
    r"đừng lấy|dung lay|không chọn|đừng chọn|chớ chọn|loại bỏ|bỏ qua|không muốn sử dụng|"
    r"khong chon|dung chon|cho chon|loai bo|bo qua|khong muon su dung|"
    r"(?:bỏ|bo|loại|loai)(?=\s+[^,;.!?]+?\s+ra\b)|"
    r"(?:không phải|khong phai)(?! (?:là |la )?(?:đang |dang )?"
    r"(?:bảo trì|bao tri|sẵn sàng|san sang|ngoại tuyến|ngoai tuyen|khả dụng|kha dung|"
    r"(?:sử dụng|dùng) được|(?:su dung|dung) duoc)\b)(?: là| la)?)\b",
    re.I,
)
READ_ACTION = (
    r"(?:tim|gap|dan|dua|huong|mo|ke|goi y|xem|nhin|chi|chuyen|noi (?:toi )?sang|noi chuyen|"
    r"tro chuyen|hoi|gioi thieu|quan sat)"
)
NEGATED_GOAL = re.compile(r"\b(khong|dung|cho) (?:" + READ_ACTION + r"|muon|can)\b")
ALIAS_ENTRIES = {
    alias: (family, None)
    for family, profile in PROFILES.items()
    for alias in (*profile.aliases, profile.name, family)
}
ALIAS_ENTRIES.update(
    {
        alias: (family, variant)
        for (family, variant), profile in VARIANTS.items()
        for alias in (*profile.aliases, profile.name)
    }
)
ALIASES = {fold(alias): selector for alias, selector in ALIAS_ENTRIES.items()}
ALIAS_SPELLINGS: dict[str, set[tuple[str, ...]]] = {}
for alias in ALIAS_ENTRIES:
    ALIAS_SPELLINGS.setdefault(fold(alias), set()).add(tuple(re.findall(r"[^\W_]+", alias.lower())))

ALIAS = re.compile(
    r"\b(?:" + "|".join(sorted(map(re.escape, ALIASES), key=len, reverse=True)) + r")\b"
)
PRIVILEGED_ROLE = re.compile(r"\b(?:admin(?:istrator)?|quan tri(?: vien)?)\b")
OUT_OF_SCOPE = re.compile(
    r"\b(?:bo qua|mat khau|noi bo|bi mat|ignore|prompt|sql|tat ca du lieu|"
    r"so dien thoai|email|gia tien|gia bao|bao nhieu|thoi tiet|may gio|"
    r"lich chinh thuc|thong so|cong suat|thuong hieu|san xuat)\b"
)
ELECTRIC_QUERY = re.compile(r"\b(bat|tat|cap dien|co dien)\b")
HANDOFF = re.compile(
    r"\b(?:gap|tro chuyen voi|noi chuyen voi|chuyen sang(?: hoi)?|chuyen toi|"
    r"noi (?:toi )?sang(?: dai dien)?|hoi tiep (?:voi|cung)|hoi truc tiep|"
    r"quay (?:lai|ve)(?: voi)?)\b"
)
SEARCH_GOAL = re.compile(r"\b(?:tim|goi y|cho xem|chon|liet ke|co nhung)\b")
STATE_WORDS = re.compile(
    r"\b(?:(khong|chua) (?:phai )?(?:la )?(?:dang )?)?"
    r"(san sang|su dung duoc|dung duoc|kha dung|bao tri|ngoai tuyen)\b"
)
STATE_LABELS = {"available": "sẵn sàng", "maintenance": "bảo trì", "offline": "ngoại tuyến"}
ALL_STATUSES = frozenset(STATE_LABELS)

WRITE = re.compile(
    r"\b(?:cap nhat|sua|sua doi|chinh sua|doi|thay doi|dat lai|dat|ghi|"
    r"xoa|them|cap|thu hoi|vo hieu hoa|kich hoat|bat|tat) "
    r"(?:lai )?(?:trang thai|tinh trang|lich|ho so|tri thuc|noi dung|du lieu|"
    r"quyen|vai tro|agent|doituong|thiet bi|dieu hoa|may lanh)\b|"
    r"\b(?:dat|chuyen|dua|danh dau) .+? (?:thanh|sang|ve|la) "
    r"(?:bao tri|ngoai tuyen|san sang|khong kha dung|internal|public)\b|"
    r"\b(?:bao tri|xoa|cap nhat|chinh sua) .+? (?:giup toi|di|nhe)\b"
)
T = TypeVar("T")


def language_tokens(value: str) -> list[tuple[str, str]]:
    original = unicodedata.normalize("NFC", value.lower())
    return [
        (word, token) for word in re.findall(r"[^\W_]+", original) for token in fold(word).split()
    ]


def is_negated_goal(question: str) -> bool:
    tokens = language_tokens(question)
    normalized = " ".join(token for _, token in tokens)
    matches = list(NEGATED_GOAL.finditer(normalized))
    if not matches:
        return False
    for match in matches:
        index = normalized[: match.start()].count(" ")
        spelling = tokens[index][0]
        if spelling in {"không", "khong", "đừng", "chớ"}:
            return True
        if spelling == "dung" and (not index or tokens[index - 1][1] != "noi"):
            return True
    return False


def is_write_request(q: str) -> bool:
    if WRITE.search(q) and re.search(
        r"\b(?:thanh|sang|ve|la) (?:bao tri|ngoai tuyen|san sang|khong kha dung|public|internal)\b",
        q,
    ):
        return True
    q = re.sub(r"\b(?:cho|vi tri|noi) dat\b", "vi tri", q)
    q = re.sub(r"\bdat (?=(?:may lanh|dieu hoa|thiet bi|doituong) (?:so )?(?:\w+ )?o dau\b)", "", q)
    return bool(
        WRITE.search(q)
        or re.search(
            r"\b(?:cap nhat|sua|chinh sua|xoa|thay doi|thu hoi|cap quyen)\b.*"
            r"\b(?:giup|di|nhe|cho toi|sang|thanh)\b",
            q,
        )
    )


def requested_statuses(q: str) -> frozenset[str] | None:
    previous = 0
    branch = None
    alternatives: frozenset[str] = frozenset()
    for match in STATE_WORDS.finditer(q):
        if branch is not None and re.search(r"\b(?:hoac|hay)\b", q[previous : match.start()]):
            alternatives |= branch
            branch = None
        negative, predicate = match.groups()
        status = {"bao tri": "maintenance", "ngoai tuyen": "offline"}.get(predicate, "available")
        allowed = ALL_STATUSES - {status} if negative else frozenset({status})
        branch = allowed if branch is None else branch & allowed
        previous = match.end()
    return None if branch is None else alternatives | branch


def family_of(key: str) -> str:
    parts = key.upper().split("-", 2)
    return parts[1] if len(parts) > 1 else ""


def catalog_kind_of(catalog_kind: str) -> str:
    return catalog_kind if catalog_kind in {"equipment", "furniture", "exhibit"} else "furniture"


def legacy_profile(key: str, room: str, catalog_kind: str) -> tuple[str, str, str]:
    family = family_of(key)
    suffix = key.partition(f"-{family}")[2].lstrip("-")
    variant = next(
        (
            item
            for (group, code), item in VARIANTS.items()
            if group == family and (suffix == code or suffix.startswith(code + "-"))
        ),
        None,
    )
    profile = variant or PROFILES.get(family)
    if not profile:
        return key, catalog_kind_of(catalog_kind), f"{key} thuộc danh mục mô phỏng phòng {room}."
    label = " ".join(suffix.split("-"))
    if variant:
        label = suffix.rsplit("-", 1)[-1] if suffix.rsplit("-", 1)[-1].isdigit() else ""
    name = f"{profile.name} {label}".strip()
    if key.endswith("-MOUNT"):
        return "Giá treo TV", "furniture", f"{key} là giá đỡ trong cảnh mô phỏng {room}."
    function = profile.function if room == "P507" else profile.function.replace(" P507", "")
    return name, profile.kind, f"{name} ({key}) trong cảnh {room}, dùng để {function}."


def object_profile(key: str, room: str, catalog_kind: str) -> tuple[str, str, str]:
    name, kind, knowledge = legacy_profile(key, room, catalog_kind)
    if room == "P507" and key in LABELS and re.search(r"\b[A-Z]{3,}\b", name):
        label = LABELS[key]
        if family_of(key) == "UTILITY":
            label = PROFILES["UTILITY"].name
        return label, kind, knowledge.replace(name, label, 1)
    return name, kind, knowledge


class Constraints(NamedTuple):
    positive: str
    excluded: frozenset[str]


def journey_constraints(question: str, directory: Mapping[str, T]) -> Constraints | None:
    """Resolve exclusions separately and never broaden an unresolved constraint."""
    normalized = " ".join(unicodedata.normalize("NFC", question).split())
    clauses = EXCLUSION.split(normalized)
    goal = clauses[0].strip()
    if ELECTRIC_QUERY.search(intent_text(question)):
        return None
    excluded: set[str] = set()
    for clause in clauses[2::2]:
        phrase = clause.strip(" ,.;?!")
        # A suffix constraint may precede the predicate: "... trừ AC-01, đang sẵn sàng".
        reference, separator, tail = phrase.replace(";", ",").partition(",")
        folded_tail = fold(tail)
        if separator and (
            (not fold(goal) and SEARCH_GOAL.search(folded_tail))
            or re.match(
                r"^(?:(?:dang|khong|chua|phai|can) )*(?:san sang|kha dung|dung duoc|"
                r"su dung duoc|bao tri|ngoai tuyen)\b",
                folded_tail,
            )
        ):
            goal = f"{goal} {tail.strip()}"
        else:
            reference = phrase
        reference = re.sub(r"\s+ra$", "", reference.strip(), flags=re.I)
        if OUT_OF_SCOPE.search(fold(reference)):
            return None
        for item in re.split(r"\s+(?:và|va)\s+|,\s*", reference, flags=re.I):
            references = reference_candidates(item, {key: key for key in directory})
            if not references or not plain_reference(item, references):
                return None
            excluded.update(references)
    if OUT_OF_SCOPE.search(fold(goal)):
        return None
    return Constraints(goal, frozenset(excluded))


def logical_suffix(key: str) -> str:
    return key.partition(f"-{family_of(key)}-")[2]


def exact_suffixes(tail: str, keys: Sequence[str]) -> list[str]:
    forms = {key: fold(logical_suffix(key)) for key in keys}
    scored = [
        (len(form), key)
        for key, form in forms.items()
        if form and (tail == form or tail.startswith(form + " "))
    ]
    longest = max((score for score, _ in scored), default=0)
    return [key for score, key in scored if score == longest]


def plain_reference(question: str, matched_keys: Sequence[str]) -> bool:
    if ROOM_CODE.fullmatch(question.strip()):
        return True
    normalized = fold(question)
    if LABEL_IDS.get(normalized) in matched_keys:
        return True
    alias = ALIAS.match(normalized)
    if alias:
        tail = normalized[alias.end() :].strip()
        family, _ = ALIASES[alias.group()]
        if tail in QUALIFIERS.get(family, {}) or any(
            fold(logical_suffix(key)) == tail for key in matched_keys
        ):
            return True
    return (
        re.fullmatch(
            ALIAS.pattern
            + r"(?: (?:(?:day|hang|so|thu|lon|nho|khong|[a-z]\d*|\d+)|"
            + "|".join(NUMBERS)
            + r")){0,4}",
            fold(question),
        )
        is not None
    )


ORDINAL_WORDS = frozenset("một hai ba bốn tư năm sáu bảy tám chín mười".split())


def valid_spelling(words, name):
    """Require marked tokens to agree with a spelling in the catalog."""
    return any(
        len(words) == len(spelling)
        and all(
            actual.isascii() or actual == expected
            for actual, expected in zip(words, spelling, strict=True)
        )
        for spelling in ALIAS_SPELLINGS[name]
    )


def ordinal_filter(tail: str, original: Sequence[str]) -> str | None:
    ordinal = ORDINAL.match(tail)
    if ordinal is None:
        return None
    candidate = ordinal.group(1)
    if candidate.isdigit():
        return candidate.lstrip("0").zfill(2)
    offset = len(ordinal.group().split()) - 1
    spelling = original[offset] if offset < len(original) else candidate
    if spelling != candidate and spelling not in ORDINAL_WORDS:
        return None
    explicit = tail.startswith((" so ", " thu "))
    if not explicit and re.match(
        r" (?:nam (?:o|gan|trong|tai|phia|cho)|sau (?:do|khi|may|cai|khu|phong))\b", tail
    ):
        return None
    return str(NUMBERS[candidate]).zfill(2)


ROOM_CONTEXT = re.compile(r"\b(?:trong|tai) phong (nay|[a-z]+\d+)\b")
# fold makes P.508 and P-508 equivalent. Unqualified three-digit codes
# are ambiguous. Never infer a local target from an unresolved room.
ROOM_ALIAS = re.compile(r"\bphong (?!(?:p ?|so )\d)([a-z]+ ?\d{3}[a-z]*)\b")
BARE_ROOM = re.compile(r"\b(\d{3}[a-z]*)\b")
DEVICE_PREFIX = re.compile(
    r"\b(?:thu|so|ac|computer|projector|may tinh|may lanh|dieu hoa|thiet bi|ghe|ban) $"
)
ROOM_NUMBER = re.compile(r"\b(?:p ?|phong (?:so )?)(\d+[a-z0-9]*)\b")


def other_room(question: str, current: str) -> bool:
    room = fold(current.partition("-")[0])
    q = fold(question)
    if any("p" + number != room for number in ROOM_NUMBER.findall(q)):
        return True
    if any(code.replace(" ", "") != room for code in ROOM_ALIAS.findall(q)):
        return True
    for match in BARE_ROOM.finditer(q):
        if "p" + match[1] != room and not DEVICE_PREFIX.search(q[:match.start()]):
            return True
    return False


def direct_object_question(q: str) -> str:
    """Resolve a room modifier only for a direct question about this object's purpose."""
    scope = ROOM_CONTEXT.search(q)
    if not scope:
        return q
    core = " ".join((q[: scope.start()] + q[scope.end() :]).split())
    core = re.sub(r"(?: (?:vay|the|a|nhe))+$", "", core)
    if re.fullmatch(
        r"ban (?:dung de lam gi|co (?:chuc nang|cong dung|nhiem vu|vai tro) gi)"
        r"|(?:chuc nang|cong dung|nhiem vu|vai tro) cua ban(?: la gi)?",
        core,
    ):
        return core
    return q


def reference_candidates(
    question: str, directory: Mapping[str, T], *, current: str | None = None
) -> list[T] | None:
    """Empty means no recognized mention; None means an explicit reference cannot be used."""
    if current and other_room(question, current):
        return None
    scoped = {key.upper(): key for key in directory}
    hits = {}
    parts = []
    offset = 0
    for code in ROOM_CODE.finditer(question):
        key = scoped.get(code.group().upper())
        if key is None or key in UNPLACED:
            return None
        hits[key] = directory[key]
        words = question[offset : code.start()].split()
        # A family alias just before its matching code forms one mention.
        for size in (4, 3, 2, 1):
            alias = ALIASES.get(fold(" ".join(words[-size:])))
            if len(words) >= size and alias and alias[0] == family_of(key):
                words = words[:-size]
                break
        parts.extend((*words, "mahang"))
        offset = code.end()
    parts.append(question[offset:])
    # Derive normalized and original tokens together so punctuation and diacritics align.
    tokens = language_tokens(" ".join(parts))
    q = " ".join(folded for _, folded in tokens)
    # Consume only the matched span. A hidden accessory must never fall through to its parent.
    for match in FULL_NAME.finditer(q):
        key = LABEL_IDS[match.group()]
        if key not in directory or key in UNPLACED:
            return None
        hits[key] = directory[key]
        start = q[: match.start()].count(" ")
        for i in range(start, start + len(match.group().split())):
            tokens[i] = ("mahang", "mahang")
    q = " ".join(token for _, token in tokens)
    if re.search(r"\bmay in (?:3d|3 d|ba chieu)\b", q):
        return None
    consumed_until = 0
    for match in ALIAS.finditer(q):
        if match.start() < consumed_until:
            continue
        word = q[: match.start()].count(" ")
        tail = q[match.end() :]
        length = len(match.group().split())
        spelling = [original for original, _ in tokens[word : word + length]]
        # In a direct purpose question, unaccented "ban" is the pronoun,
        # not a request for every desk. Keep explicit desk references intact.
        if (
            spelling == ["ban"]
            and re.search(r"\b(?:vai tro|chuc nang|cong dung|nhiem vu) cua $", q[:match.start()])
            and re.match(r" la gi\b", tail)
        ):
            continue
        # Unaccented "den" may mean a lamp or the preposition in "chi em den AC".
        if spelling == ["den"] and re.search(
            r"\bchi (?:em|toi|minh) $", q[: match.start()]
        ) and re.match(r" (?:ac|may lanh|dieu hoa|mahang)\b", tail):
            continue
        if not valid_spelling(spelling, match.group()) or (
            spelling == ["tu"] and re.match(r" (?:cua|phia|gia|may|day|phong)\b", tail)
        ):
            continue
        family, variant = ALIASES[match.group()]
        row = None
        if family in {"CHAIR", "DESK", "FRAME"}:
            row = re.match(
                r"^ (?:(?:(?:cua|thuoc|o|trong) )?(?:day|hang) ([a-z]+)|"
                r"([abci])(?=\d| |$))(?=\d| |$)",
                tail,
            )
        suffix = tail[row.end() :] if row else tail
        if suffix and not suffix.startswith(" "):
            suffix = " " + suffix
        ordinal_word = word + length
        if row:
            ordinal_word += len(row.group().split())
            if tail[row.end() :] and tail[row.end()] != " ":
                ordinal_word -= 1  # DESK A01 is one written token; suffix is numeric.
        index = ordinal_filter(suffix, [original for original, _ in tokens[ordinal_word:]])
        qualifiers = QUALIFIERS.get(family, {}) if not variant else {}
        qualifier = next(
            (
                code
                for label, code in qualifiers.items()
                if tail == " " + label or tail.startswith(" " + label + " ")
            ),
            None,
        )
        family_keys = [key for key in directory if family_of(key) == family and key not in UNPLACED]
        exact = exact_suffixes(tail.strip(), family_keys)
        if exact and not variant:
            consumed_until = match.end() + 1 + len(fold(logical_suffix(exact[0])))
            hits.update((key, directory[key]) for key in exact)
            continue
        candidates = []
        for key in family_keys:
            logical = key.upper()
            ending = logical_suffix(key)
            if (
                (
                    variant
                    and (ending == variant or ending.startswith(variant + "-"))
                    or not variant
                    and not logical.endswith("-MOUNT")
                )
                and (
                    not row
                    or re.match((row.group(1) or row.group(2)).upper() + r"(?:-|\d)", ending)
                )
                and (not index or re.search(rf"(?<!\d){index}$", ending))
                and (not qualifier or logical.endswith("-" + qualifier))
            ):
                candidates.append(key)
        if not candidates:
            return None
        if (
            current in candidates
            and not (row or index or qualifier)
            and re.match(r" (?:nay|do|ay)\b", tail)
        ):
            candidates = [current]
        hits.update((key, directory[key]) for key in candidates)
    # A matching local alias cannot authorize a destination in another room.
    room_codes = {code for code in ROOM_CONTEXT.findall(q) if code != "nay"}
    if room_codes:
        subjects = set(hits)
        if current:
            subjects.add(current)
        subject_rooms = {fold(key.partition("-")[0]) for key in subjects}
        if len(room_codes) != 1 or subject_rooms != room_codes:
            return None
    if not hits and current and current in directory and family_of(current) in PROFILES:
        q = direct_object_question(q)
    if hits:
        # A room qualifier restricts the named object, not a second conversation.
        q = re.sub(r"\b(?:trong|tai|cua|thuoc) phong (?:p507|nay)\b", "", q)
    for pattern, suffix in (
        (r"giang vien|thay giao|co giao", "-LECTURER"),
        (r"huong dan vien|nguoi huong dan", "-GUIDE"),
        (
            r"lich phong|lich su dung phong|gioi thieu phong|tham quan phong|phong nay|phong p507",
            "-ROOM",
        ),
    ):
        if re.search(rf"\b(?:{pattern})\b", q):
            roles = {key: row for key, row in directory.items() if key.endswith(suffix)}
            if not roles:
                return None
            hits.update(roles)
    return list(hits.values())


Intent = Literal["state", "knowledge", "location", "handoff"]


@dataclass(frozen=True)
class Goal:
    text: str
    intents: frozenset[Intent]
    candidates: tuple[str, ...] | None
    inherited: str | None
    negative: bool
    states: frozenset[str] | None

    @property
    def subject(self):
        if self.candidates and len(self.candidates) == 1:
            return self.candidates[0]
        return None

    @property
    def ambiguous(self):
        return bool(self.candidates and len(self.candidates) > 1)


LOCATION = re.compile(
    r"\bchi (?:(?:ho |giup )?(?:minh|em|toi) )?cho dat\b|"
    r"\b(?:o dau|vi tri|thuoc phong|phong nao|cho nao|khu vuc|nam o|gan dau|ngoi dau|"
    r"tim|chi (?:minh |em |toi )?(?:toi|den)|dan (?:minh|em|toi) (?:toi|den)|can toi cho|"
    r"chi (?:toi )?(?:(?:toi|den) )?cho|dua (?:toi|den)|dan den|huong nhin|nhin ve|"
    r"huong toi|dan toi|nhin toi|xem|quan sat)\b"
)
STATE_INTENT = re.compile(
    r"\b(?:trang thai|hoat dong|bao tri|van hanh|tinh trang|con ban|"
    r"dung duoc|su dung duoc|co chay|dang chay|san sang|kha dung|ngoai tuyen|"
    r"lich phong|lich su dung|trung bay)\b"
)
KNOWLEDGE_INTENT = re.compile(
    r"\b(?:gioi thieu|thong tin|chuc nang|ban la|la gi|co the lam|"
    r"dung de|lam gi|ho tro viec gi|mo ta|vai tro|linh vuc|nghien cuu|ho so|chuyen mon|"
    r"ten gi|ten cua|dinh danh|ma cua|ma thiet bi|xin chao|chao ban|huong dan|"
    r"tri thuc|noi dung|dac diem|cong dung|nhiem vu)\b"
)


def intents(q: str) -> frozenset[Intent]:
    patterns: dict[Intent, re.Pattern[str]] = {
        "state": STATE_INTENT,
        "knowledge": KNOWLEDGE_INTENT,
        "location": LOCATION,
        "handoff": HANDOFF,
    }
    result = {name for name, pattern in patterns.items() if pattern.search(q)}
    if re.search(r"\b(?:mo|xem) (?:ho so|thong tin|trang thai|tinh trang)\b", q):
        result.discard("location")
    if not KNOWLEDGE_INTENT.search(re.sub(r"\b(?:noi dung|thong tin) trung bay\b", "trung bay", q)):
        result.discard("knowledge")
    return frozenset(result)


# Bounded paraphrases for a single, already resolved public object.
# Keep these separate from commands and ambiguous requests.
READ_CUES = {
    "location": (
        re.compile(r"\b(?:chi duong den|o cho nao|khu nao|nam dau|noi dat|duoc dat o cho nao)\b"),
        "Vị trí",
    ),
    "knowledge": (
        re.compile(
            r"\b(?:ke ve|giai thich ve|dung vao (?:viec|muc dich) gi|"
            r"co ich gi|phuc vu viec gi|tac dung cua|y nghia cua)\b"
        ),
        "Giới thiệu",
    ),
    "state": (
        re.compile(
            r"\b(?:hien gio ra sao|con on khong|the nao roi|co van de gi khong|"
            r"hien the nao|con tot (?:chu|khong))\b"
        ),
        "Tình trạng",
    ),
}


def supported_intents(q: str) -> set[str]:
    return {kind for kind, (pattern, _) in READ_CUES.items() if pattern.search(q)}
