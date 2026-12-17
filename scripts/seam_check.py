import argparse
import difflib
import json
import math
import string
import sys
import unicodedata
from pathlib import Path

from cut_plan import ENERGY_WINDOW_SECONDS, INT16_FULL_SCALE, Energy, timed_words
from vocabulary import read_brand_vocabulary

CLICK_FLOOR_DB = -40.0
JUMP_WINDOW_SECONDS = 1.0
JUMP_LIMIT_DB = 6.0
BREATH_REACH_SECONDS = 0.3
BREATH_LOW_DB = -50.0
BREATH_HIGH_DB = -35.0
BREATH_MIN_WINDOWS = 15
BREATH_ABOVE_FLOOR_DB = 6.0
NOISE_FLOOR_PERCENTILE = 0.2
VOICE_FLOOR_DB = -40.0
SPELLING_SIMILARITY = 0.6
MAX_EDGE_SHIFT_FRAMES = 3
HEARING_SIDE_SECONDS = 1.0
SAMPLE_RATE = 16000
BATCH_SIZE = 8


def to_decibels(rms: float) -> float:
    if rms <= 0:
        return -math.inf
    return 20 * math.log10(rms / INT16_FULL_SCALE)


def window_index(seconds: float) -> int:
    return round(seconds / ENERGY_WINDOW_SECONDS)


def edge_level(energy: Energy, seconds: float, side: str) -> float:
    index = window_index(seconds) - 1 if side == "end" else window_index(seconds)
    if not 0 <= index < len(energy.rms):
        return -math.inf
    return to_decibels(energy.rms[index])


def is_click(energy: Energy, seconds: float, side: str) -> bool:
    return edge_level(energy, seconds, side) > CLICK_FLOOR_DB


def voice_level(energy: Energy, first: int, last: int) -> float:
    windows = [value for value in energy.rms[max(0, first) : min(len(energy.rms), last)] if to_decibels(value) >= VOICE_FLOOR_DB]
    if not windows:
        return -math.inf
    power = sum(value * value for value in windows) / len(windows)
    return to_decibels(math.sqrt(power))


def quiet_edge(energy: Energy, seconds: float, side: str, fps: float, words: list[dict]) -> float | None:
    for shift in range(1, MAX_EDGE_SHIFT_FRAMES + 1):
        for direction in (1, -1) if side == "end" else (-1, 1):
            candidate = seconds + direction * shift / fps
            if candidate < 0 or inside_word(min(seconds, candidate), max(seconds, candidate), words):
                continue
            if not is_click(energy, candidate, side):
                return round(candidate, 4)
    return None


def level_jump(energy: Energy, end_seconds: float, start_seconds: float) -> float | None:
    span = window_index(JUMP_WINDOW_SECONDS)
    before = voice_level(energy, window_index(end_seconds) - span, window_index(end_seconds))
    after = voice_level(energy, window_index(start_seconds), window_index(start_seconds) + span)
    if math.isinf(before) or math.isinf(after):
        return None
    difference = abs(before - after)
    return round(difference, 1) if difference > JUMP_LIMIT_DB else None


def inside_word(window_start: float, window_end: float, words: list[dict]) -> bool:
    return any(word["start"] < window_end and word["end"] > window_start for word in words)


def noise_floor(energy: Energy) -> float:
    audible = sorted(value for value in energy.rms if value > 0)
    if not audible:
        return -math.inf
    return to_decibels(audible[int(len(audible) * NOISE_FLOOR_PERCENTILE)])


def breath_spans(energy: Energy, low: float, high: float, words: list[dict], floor_db: float) -> list[tuple[float, float]]:
    quietest_breath = max(BREATH_LOW_DB, floor_db + BREATH_ABOVE_FLOOR_DB)
    spans = []
    run_start = None
    last = min(window_index(high), len(energy.rms))
    for index in range(max(0, window_index(low)), last + 1):
        window_start = index * ENERGY_WINDOW_SECONDS
        window_end = window_start + ENERGY_WINDOW_SECONDS
        breathing = (
            index < last
            and quietest_breath <= to_decibels(energy.rms[index]) <= BREATH_HIGH_DB
            and not inside_word(window_start, window_end, words)
        )
        if breathing and run_start is None:
            run_start = index
        if not breathing and run_start is not None:
            if index - run_start >= BREATH_MIN_WINDOWS:
                spans.append((round(run_start * ENERGY_WINDOW_SECONDS, 2), round(index * ENERGY_WINDOW_SECONDS, 2)))
            run_start = None
    return spans


def normalize_word(word: str) -> str:
    decomposed = unicodedata.normalize("NFD", word.lower())
    plain = "".join(character for character in decomposed if unicodedata.category(character) != "Mn")
    return plain.strip(string.punctuation + "¿¡«»“”‘’…")


def is_heard(word: str, heard_words: list[str]) -> bool:
    target = normalize_word(word)
    return any(
        target in token or difflib.SequenceMatcher(None, target, token).ratio() >= SPELLING_SIMILARITY
        for token in heard_words
    )


def missing_boundary_words(last_word: str, first_word: str, heard: str, terms: list[str]) -> list[str]:
    heard_words = [normalize_word(token) for token in heard.split()]
    vocabulary = {normalize_word(term) for term in terms}
    return [word for word in (last_word, first_word) if normalize_word(word) not in vocabulary and not is_heard(word, heard_words)]


def clip_words(transcript: dict, clip: dict, energy: Energy) -> list[dict]:
    words = [
        word
        for word in timed_words(transcript["segments"][clip["segment"]])
        if word["start"] < clip["source_end"] and word["end"] > clip["source_start"]
    ]
    if words:
        words[-1] = {**words[-1], "end": energy.voice_end(words[-1]["start"], words[-1]["end"])}
    return words


def edge_findings(energy: Energy, clip: dict, words: list[dict], floor_db: float, fps: float) -> list[dict]:
    findings = []
    edges = (
        ("start", clip["source_start"], clip["source_start"], clip["source_start"] + BREATH_REACH_SECONDS),
        ("end", clip["source_end"], clip["source_end"] - BREATH_REACH_SECONDS, clip["source_end"]),
    )
    for side, seconds, low, high in edges:
        if is_click(energy, seconds, side):
            findings.append({"clip": clip["id"], "edge": side, "kind": "click", "source_time": seconds, "level_db": round(edge_level(energy, seconds, side), 1), "quiet_at": quiet_edge(energy, seconds, side, fps, words)})
        for span_start, span_end in breath_spans(energy, low, high, words, floor_db):
            findings.append({"clip": clip["id"], "edge": side, "kind": "breath", "source_time": seconds, "span": [span_start, span_end]})
    return findings


class Hearing:
    def __init__(self, audio_path: Path, model_name: str, language: str) -> None:
        import numpy
        import whisperx

        self.numpy = numpy
        self.language = language
        self.audio = whisperx.load_audio(str(audio_path))
        self.model = whisperx.load_model(model_name, "cpu", compute_type="int8", language=language)

    def around(self, end_seconds: float, start_seconds: float) -> str:
        before = self.audio[int((end_seconds - HEARING_SIDE_SECONDS) * SAMPLE_RATE) : int(end_seconds * SAMPLE_RATE)]
        after = self.audio[int(start_seconds * SAMPLE_RATE) : int((start_seconds + HEARING_SIDE_SECONDS) * SAMPLE_RATE)]
        result = self.model.transcribe(self.numpy.concatenate([before, after]), batch_size=BATCH_SIZE, language=self.language)
        return " ".join(segment["text"] for segment in result["segments"])


def seam_findings(energy: Energy, hearing: Hearing, previous: dict, current: dict, previous_words: list[dict], current_words: list[dict], terms: list[str]) -> list[dict]:
    seam = f"{previous['id']}|{current['id']}"
    findings = []
    jump = level_jump(energy, previous["source_end"], current["source_start"])
    if jump is not None:
        findings.append({"seam": seam, "kind": "jump", "difference_db": jump})
    if previous_words and current_words:
        heard = hearing.around(previous["source_end"], current["source_start"])
        missing = missing_boundary_words(previous_words[-1]["word"], current_words[0]["word"], heard, terms)
        if missing:
            findings.append({"seam": seam, "kind": "word", "missing": missing, "heard": heard.strip()})
    return findings


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Aponta clique, salto de nível, respiração colada e palavra cortada em cada emenda.")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--cuts", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--transcript", default="transcript_v01.json")
    parser.add_argument("--audio", default="audio_16k_v01.wav")
    parser.add_argument("--model", default="large-v3")
    parser.add_argument("--language", default="pt")
    parser.add_argument("--brand", type=Path, help="brand.md com a seção ## Vocabulário")
    return parser


def main() -> None:
    settings = build_parser().parse_args()
    claude_dir = settings.claude_dir.resolve()
    out_path = claude_dir / settings.out
    if out_path.exists():
        sys.exit(f"já existe, gere uma versão nova: {out_path}")
    cuts = json.loads((claude_dir / settings.cuts).read_text(encoding="utf-8"))
    transcript = json.loads((claude_dir / settings.transcript).read_text(encoding="utf-8"))
    energy = Energy(claude_dir / settings.audio)
    hearing = Hearing(claude_dir / settings.audio, settings.model, settings.language)
    terms = read_brand_vocabulary(settings.brand)
    clips = cuts["clips"]
    words = [clip_words(transcript, clip, energy) for clip in clips]
    floor_db = noise_floor(energy)
    findings = []
    for position, clip in enumerate(clips):
        findings.extend(edge_findings(energy, clip, words[position], floor_db, cuts["fps"]))
        if position > 0:
            findings.extend(seam_findings(energy, hearing, clips[position - 1], clip, words[position - 1], words[position], terms))
    report = {"cuts": settings.cuts, "seams": max(0, len(clips) - 1), "noise_floor_db": round(floor_db, 1), "findings": findings}
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{out_path.name}: {report['seams']} emendas, {len(findings)} problemas")
    for finding in findings:
        print(json.dumps(finding, ensure_ascii=False))


if __name__ == "__main__":
    main()
