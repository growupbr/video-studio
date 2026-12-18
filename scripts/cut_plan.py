import argparse
import json
import math
import string
import sys
from pathlib import Path

from audio_energy import VOICE_FLOOR_DB, Energy, breath_spans, noise_floor

MAX_WORD_SECONDS = 1.2
SEARCH_BEFORE_SECONDS = 0.05
SEARCH_AFTER_SECONDS = 0.03
WORD_GUARD_SECONDS = 0.01
SIBILANT_FLOOR_DB = -50.0
SIBILANT_ENDINGS = ("s", "z", "x", "ch")
MIN_CLIP_FRAMES = 6


def to_frame(seconds: float, fps: float) -> int:
    return round(seconds * fps)


def timed_words(segment: dict) -> list[dict]:
    words = []
    for word in segment.get("words", []):
        if "start" not in word or "end" not in word:
            continue
        end = min(word["end"], word["start"] + MAX_WORD_SECONDS)
        words.append({"word": word["word"], "start": word["start"], "end": end})
    return words


def voice_floor_for(word: str) -> float:
    bare = word.lower().strip(string.punctuation)
    return SIBILANT_FLOOR_DB if bare.endswith(SIBILANT_ENDINGS) else VOICE_FLOOR_DB


def clip_words(transcript: dict, clip: dict, energy: Energy) -> list[dict]:
    words = [
        word
        for word in timed_words(transcript["segments"][clip["segment"]])
        if word["start"] < clip["source_end"] and word["end"] > clip["source_start"]
    ]
    if words:
        last = words[-1]
        words[-1] = {**last, "end": energy.voice_end(last["start"], last["end"], voice_floor_for(last["word"]))}
    return words


def split_on_pauses(words: list[dict], max_pause: float) -> list[list[dict]]:
    groups = [[words[0]]]
    for previous, current in zip(words, words[1:]):
        if current["start"] - previous["end"] > max_pause:
            groups.append([])
        groups[-1].append(current)
    return groups


def clip_bounds(group: list[dict], floor: float, ceiling: float, energy: Energy, lead: float, tail: float) -> tuple[float, float]:
    word_start = group[0]["start"]
    word_end = energy.voice_end(group[-1]["start"], group[-1]["end"], voice_floor_for(group[-1]["word"]))
    start_target = word_start - lead
    start = energy.quietest(
        max(floor, start_target - SEARCH_BEFORE_SECONDS),
        min(word_start - WORD_GUARD_SECONDS, start_target + SEARCH_AFTER_SECONDS),
        start_target,
    )
    end_target = word_end + tail
    end = energy.quietest(
        max(word_end + WORD_GUARD_SECONDS, end_target - SEARCH_AFTER_SECONDS),
        min(ceiling, end_target + SEARCH_BEFORE_SECONDS),
        end_target,
    )
    return start, end


def build_clips(transcript: dict, segment_ids: list[int], energy: Energy, settings: argparse.Namespace) -> list[dict]:
    segments = transcript["segments"]
    clips = []
    for segment_id in segment_ids:
        if not 0 <= segment_id < len(segments):
            sys.exit(f"segmento inexistente: {segment_id}")
        words = timed_words(segments[segment_id])
        if not words:
            sys.exit(f"segmento {segment_id} sem palavras com tempo")
        groups = split_on_pauses(words, settings.max_pause)
        for position, group in enumerate(groups):
            floor = groups[position - 1][-1]["end"] + WORD_GUARD_SECONDS if position > 0 else 0.0
            ceiling = groups[position + 1][0]["start"] - WORD_GUARD_SECONDS if position + 1 < len(groups) else math.inf
            start, end = clip_bounds(group, floor, ceiling, energy, settings.lead, settings.tail)
            start_frame = to_frame(start, settings.fps)
            end_frame = to_frame(end, settings.fps)
            previous = clips[-1] if clips else None
            if previous and previous["segment"] == segment_id and start_frame <= previous["end_frame"]:
                previous["end_frame"] = end_frame
                previous["source_end"] = round(end_frame / settings.fps, 4)
                previous["text"] += " " + " ".join(word["word"] for word in group)
                continue
            clips.append(
                {
                    "id": f"s{len(clips) + 1:03d}",
                    "segment": segment_id,
                    "source_start": round(start_frame / settings.fps, 4),
                    "source_end": round(end_frame / settings.fps, 4),
                    "start_frame": start_frame,
                    "end_frame": end_frame,
                    "text": " ".join(word["word"] for word in group),
                }
            )
    return clips


def clip_frames(clip: dict) -> int:
    return clip["end_frame"] - clip["start_frame"]


def join_clips(first: dict, second: dict, fps: float) -> dict:
    return {
        **first,
        "end_frame": second["end_frame"],
        "source_end": round(second["end_frame"] / fps, 4),
        "text": f"{first['text']} {second['text']}",
    }


def merge_short_clips(clips: list[dict], fps: float) -> list[dict]:
    merged: list[dict] = []
    pending = list(clips)
    while pending:
        current = pending.pop(0)
        if clip_frames(current) >= MIN_CLIP_FRAMES:
            merged.append(current)
        elif merged and merged[-1]["segment"] == current["segment"]:
            merged[-1] = join_clips(merged[-1], current, fps)
        elif pending and pending[0]["segment"] == current["segment"]:
            pending[0] = join_clips(current, pending[0], fps)
        else:
            merged.append(current)
    return [{**clip, "id": f"s{position + 1:03d}"} for position, clip in enumerate(merged)]


def clip_breaths(energy: Energy, clip: dict, words: list[dict], floor_db: float, fps: float) -> list[list[int]]:
    origin = to_frame(clip["source_start"], fps)
    return [
        [to_frame(start, fps) - origin, to_frame(end, fps) - origin]
        for start, end in breath_spans(energy, clip["source_start"], clip["source_end"], words, floor_db)
    ]


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Gera cuts_vNN.json a partir dos segmentos escolhidos.")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--segments", required=True, help="ids dos segmentos na ordem do vídeo, ex.: 0,6,7")
    parser.add_argument("--out", required=True)
    parser.add_argument("--transcript", default="transcript_v01.json")
    parser.add_argument("--audio", default="audio_16k_v01.wav")
    parser.add_argument("--video", required=True, help="vídeo das emendas, relativo à pasta _CLAUDE")
    parser.add_argument("--fps", type=float, required=True)
    parser.add_argument("--max-pause", type=float, default=0.15)
    parser.add_argument("--lead", type=float, default=0.04)
    parser.add_argument("--tail", type=float, default=0.06)
    return parser


def main() -> None:
    settings = build_parser().parse_args()
    claude_dir = settings.claude_dir.resolve()
    out_path = claude_dir / settings.out
    if out_path.exists():
        sys.exit(f"já existe, gere uma versão nova: {out_path}")
    transcript = json.loads((claude_dir / settings.transcript).read_text(encoding="utf-8"))
    energy = Energy(claude_dir / settings.audio)
    segment_ids = [int(value) for value in settings.segments.split(",")]
    clips = merge_short_clips(build_clips(transcript, segment_ids, energy, settings), settings.fps)
    floor_db = noise_floor(energy)
    for clip in clips:
        clip["breaths"] = clip_breaths(energy, clip, clip_words(transcript, clip, energy), floor_db, settings.fps)
    total_frames = sum(clip["end_frame"] - clip["start_frame"] for clip in clips)
    plan = {
        "video": settings.video,
        "fps": settings.fps,
        "settings": {"max_pause": settings.max_pause, "lead": settings.lead, "tail": settings.tail},
        "duration_frames": total_frames,
        "duration_seconds": round(total_frames / settings.fps, 2),
        "clips": clips,
    }
    out_path.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{out_path.name}: {len(clips)} trechos, {plan['duration_seconds']} s")


if __name__ == "__main__":
    main()
