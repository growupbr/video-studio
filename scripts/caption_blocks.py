import argparse
import json
import sys
import unicodedata
from pathlib import Path

MAX_BLOCK_WORDS = 3
MIN_READ_SECONDS = 1.0
HOLD_AFTER_WORD_SECONDS = 0.25
BRIDGE_GAP_SECONDS = 0.5
BLOCK_COST = 1
SINGLE_WORD_COST = 3
WEAK_ENDING_COST = 10
SPLIT_KEYWORD_COST = 20
CLOSING_PUNCTUATION = (".", ",", "?", "!", ";", ":")
DISPLAY_STRIP = ".,;:"
WEAK_ENDINGS = {
    "o", "a", "os", "as", "um", "uma", "de", "do", "da", "dos", "das", "e", "que", "em", "no", "na",
    "para", "pra", "por", "com", "se", "você", "seu", "sua", "como", "isso",
}


def normalize(text: str) -> str:
    stripped = "".join(char for char in text.lower() if char.isalnum() or char.isspace())
    return unicodedata.normalize("NFC", stripped).strip()


def load_json(path: Path) -> dict:
    if not path.exists():
        sys.exit(f"não existe: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def transcript_words(transcript: dict) -> list[dict]:
    return [
        word
        for segment in transcript["segments"]
        for word in segment.get("words", [])
        if "start" in word and "end" in word
    ]


def sequence_words(cuts: dict, words: list[dict]) -> list[dict]:
    fps = cuts["fps"]
    placed: list[dict] = []
    sequence_frame = 0
    for clip in cuts["clips"]:
        clip_start = clip["start_frame"] / fps
        clip_end = clip["end_frame"] / fps
        length = clip["end_frame"] - clip["start_frame"]
        for word in words:
            middle = (word["start"] + word["end"]) / 2
            if not clip_start <= middle < clip_end:
                continue
            offset = round((max(word["start"], clip_start) - clip_start) * fps)
            end_offset = round((min(word["end"], clip_end) - clip_start) * fps)
            placed.append({
                "text": word["word"].strip(),
                "clip": clip["id"],
                "segment": clip["segment"],
                "start_frame": sequence_frame + min(offset, length - 1),
                "end_frame": sequence_frame + max(end_offset, offset + 1),
            })
        sequence_frame += length
    return placed


def clip_ranges(cuts: dict) -> dict[str, tuple[int, int]]:
    ranges: dict[str, tuple[int, int]] = {}
    sequence_frame = 0
    for clip in cuts["clips"]:
        length = clip["end_frame"] - clip["start_frame"]
        ranges[clip["id"]] = (sequence_frame, sequence_frame + length)
        sequence_frame += length
    return ranges


def phrase_matches(words: list[dict], phrases: list[str]) -> list[tuple[int, int]]:
    normalized = [normalize(word["text"]) for word in words]
    matches: list[tuple[int, int]] = []
    for phrase in (normalize(text).split() for text in phrases):
        size = len(phrase)
        matches.extend(
            (index, size)
            for index in range(len(words) - size + 1)
            if size and normalized[index : index + size] == phrase
        )
    return matches


def mark_keywords(words: list[dict], keywords: list[str]) -> None:
    for word in words:
        word["keyword"] = False
        word["keyword_group"] = None
    for index, size in phrase_matches(words, keywords):
        for word in words[index : index + size]:
            word["keyword"] = True
            word["keyword_group"] = index


def mark_emphasis(words: list[dict], phrases: list[str]) -> None:
    for word in words:
        word["emphasis"] = False
    for index, size in phrase_matches(words, phrases):
        for word in words[index : index + size]:
            word["emphasis"] = True


def split_phrases(words: list[dict]) -> list[list[dict]]:
    phrases: list[list[dict]] = []
    current: list[dict] = []
    for index, word in enumerate(words):
        current.append(word)
        following = words[index + 1] if index + 1 < len(words) else None
        ends_phrase = word["text"].endswith(CLOSING_PUNCTUATION)
        if ends_phrase or following is None or following["segment"] != word["segment"]:
            phrases.append(current)
            current = []
    return phrases


def block_cost(block: list[dict], following: dict | None) -> int:
    cost = BLOCK_COST + (SINGLE_WORD_COST if len(block) == 1 else 0)
    last = block[-1]
    if following is None:
        return cost
    if normalize(last["text"]) in WEAK_ENDINGS:
        cost += WEAK_ENDING_COST
    if last["keyword_group"] is not None and following["keyword_group"] == last["keyword_group"]:
        cost += SPLIT_KEYWORD_COST
    return cost


def split_phrase(phrase: list[dict]) -> list[list[dict]]:
    size = len(phrase)
    best: list[tuple[int, list[list[dict]]]] = [(0, [])]
    for end in range(1, size + 1):
        options = []
        for length in range(1, min(MAX_BLOCK_WORDS, end) + 1):
            block = phrase[end - length : end]
            following = phrase[end] if end < size else None
            previous_cost, previous_blocks = best[end - length]
            options.append((previous_cost + block_cost(block, following), previous_blocks + [block]))
        best.append(min(options, key=lambda option: option[0]))
    return best[size][1]


def group_blocks(words: list[dict]) -> list[list[dict]]:
    return [block for phrase in split_phrases(words) for block in split_phrase(phrase)]


def time_blocks(blocks: list[list[dict]], fps: float, duration: int) -> list[dict]:
    timed: list[dict] = []
    for index, block in enumerate(blocks):
        start = block[0]["start_frame"]
        next_start = blocks[index + 1][0]["start_frame"] if index + 1 < len(blocks) else duration
        wanted = max(block[-1]["end_frame"] + round(HOLD_AFTER_WORD_SECONDS * fps), start + round(MIN_READ_SECONDS * fps))
        if next_start - wanted <= round(BRIDGE_GAP_SECONDS * fps):
            wanted = next_start
        timed.append({
            "start_frame": start,
            "end_frame": min(wanted, next_start),
            "words": [
                {
                    "text": word["text"].strip(DISPLAY_STRIP),
                    "start_frame": word["start_frame"],
                    "keyword": word["keyword"],
                    "emphasis": word["emphasis"],
                }
                for word in block
            ],
        })
    return timed


def find_word(words: list[dict], target: str, low: int, high: int, item_id: str) -> int:
    wanted = normalize(target)
    for word in words:
        if low <= word["start_frame"] < high and normalize(word["text"]) == wanted:
            return word["start_frame"]
    sys.exit(f"{item_id}: a palavra '{target}' não aparece entre os quadros {low} e {high}")


def resolve_item(item: dict, words: list[dict], ranges: dict[str, tuple[int, int]], duration: int) -> dict:
    for key in ("from_clip", "to_clip"):
        if item.get(key) is not None and item[key] not in ranges:
            sys.exit(f"{item['id']}: trecho desconhecido {item[key]}")
    low = ranges[item["from_clip"]][0]
    high = ranges[item["to_clip"]][1] if item.get("to_clip") else duration
    start = find_word(words, item["from_word"], low, high, item["id"]) if item.get("from_word") else low
    parts = [
        {
            "text": part["text"],
            "accent": part.get("accent", False),
            "start_frame": find_word(words, part["word"], start, high, item["id"]) if part.get("word") else start,
        }
        for part in item.get("parts", [])
    ]
    return {
        "id": item["id"],
        "kind": item["kind"],
        "start_frame": start,
        "end_frame": high,
        "hides_captions": item.get("hides_captions", False),
        "parts": parts,
    }


def drop_hidden(captions: list[dict], items: list[dict]) -> list[dict]:
    windows = [(item["start_frame"], item["end_frame"]) for item in items if item["hides_captions"]]
    kept: list[dict] = []
    for caption in captions:
        if any(low <= caption["start_frame"] < high for low, high in windows):
            continue
        cut_at = min((low for low, _ in windows if caption["start_frame"] < low < caption["end_frame"]), default=None)
        kept.append(caption if cut_at is None else {**caption, "end_frame": cut_at})
    return kept


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Gera legenda em blocos e itens de motion no tempo da sequência.")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--cuts", required=True, help="plano de cortes aprovado, ex.: cuts_v03.json")
    parser.add_argument("--items", required=True, help="itens de motion ancorados em trechos e palavras")
    parser.add_argument("--out", required=True)
    parser.add_argument("--transcript", default="transcript_v01.json")
    parser.add_argument("--keywords", default="", help="palavras-chave separadas por vírgula, ex.: guia")
    parser.add_argument("--emphasis", default="", help="palavras de peso separadas por vírgula, ex.: nunca,de graça")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    folder: Path = args.claude_dir
    out_path = folder / args.out
    if out_path.exists():
        sys.exit(f"já existe, gere uma versão nova: {out_path}")
    cuts = load_json(folder / args.cuts)
    duration = sum(clip["end_frame"] - clip["start_frame"] for clip in cuts["clips"])
    words = sequence_words(cuts, transcript_words(load_json(folder / args.transcript)))
    mark_keywords(words, [keyword for keyword in args.keywords.split(",") if keyword.strip()])
    mark_emphasis(words, [phrase for phrase in args.emphasis.split(",") if phrase.strip()])
    ranges = clip_ranges(cuts)
    items = [resolve_item(item, words, ranges, duration) for item in load_json(folder / args.items)["items"]]
    captions = drop_hidden(time_blocks(group_blocks(words), cuts["fps"], duration), items)
    motion = {
        "cuts": args.cuts,
        "fps": cuts["fps"],
        "duration_frames": duration,
        "captions": captions,
        "items": items,
    }
    out_path.write_text(json.dumps(motion, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{out_path.name}: {len(captions)} blocos de legenda, {len(items)} itens")


if __name__ == "__main__":
    main()
