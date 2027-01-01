"""Last check on every string that leaves for another agent. Plain code, no model."""
import re
import unicodedata

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
# 9+ digits, with spaces, dots or dashes allowed between them: phones, IDs, card numbers
LONG_NUMBER = re.compile(r"(?<!\d)\d(?:[ .\-]?\d){8,}(?!\d)")

# Removed before the number check, so "2027-01-02 14:00-15:00" is not taken for a phone number
DATE_TIME = re.compile(r"(?<!\d)(?:\d{4}-\d{2}-\d{2}|\d{1,2}[:.]\d{2}(?::\d{2})?)(?!\d)")


class Blocked(Exception):
    pass


def _squash(s: str) -> str:
    """Drop case, spacing and punctuation so 'a b.c' and 'ABC' compare equal."""
    return "".join(c for c in unicodedata.normalize("NFKC", s).casefold() if c.isalnum())


def identifiers(never_reveal: list[str]) -> list[str]:
    out = []
    for s in never_reveal:
        for part in (s, s.split("@")[0]):
            if len(_squash(part)) >= 4:
                out.append(_squash(part))
    return out


def check(text: str, never_reveal: list[str], allowed: str) -> str:
    """Return text unchanged, or raise. `allowed` is what this peer may already know."""
    squashed = _squash(text)
    for ident in identifiers(never_reveal):
        if ident in squashed:
            raise Blocked("ข้อความมีข้อมูลในรายการห้ามเปิดเผย")
    known = _squash(allowed)
    plain = unicodedata.normalize("NFKC", text)
    for pattern, label, body in ((EMAIL, "อีเมล", plain),
                                 (LONG_NUMBER, "เลขยาว (เบอร์โทร/เลขประจำตัว)", DATE_TIME.sub("|", plain))):
        for m in pattern.finditer(body):
            if _squash(m.group()) not in known:
                raise Blocked(f"ข้อความมี{label}ที่เจ้าของไม่ได้อนุญาต")
    return text


def clean_inbound(text: str, limit: int = 4000) -> str:
    """Strip control and invisible formatting characters from a peer's text."""
    text = "".join(c for c in text if c in "\n\t" or unicodedata.category(c) not in ("Cc", "Cf", "Co"))
    return text[:limit]
