from pathlib import Path

SECTION_TITLE = "## vocabulário"


def read_vocabulary(markdown: str) -> list[str]:
    terms: list[str] = []
    inside = False
    for line in markdown.splitlines():
        stripped = line.strip()
        if stripped.startswith("## "):
            inside = stripped.lower() == SECTION_TITLE
            continue
        if not inside or not stripped.startswith("-"):
            continue
        term = stripped[1:].split(":", 1)[0].strip().strip("`").strip()
        if term and term not in terms:
            terms.append(term)
    return terms


def read_brand_vocabulary(brand_path: Path | None) -> list[str]:
    if brand_path is None:
        return []
    return read_vocabulary(brand_path.read_text(encoding="utf-8"))


def asr_options(terms: list[str]) -> dict[str, str]:
    if not terms:
        return {}
    return {"initial_prompt": ", ".join(terms) + ".", "hotwords": " ".join(terms)}
