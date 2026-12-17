import argparse
import json
import math
import sys
import wave
from array import array
from pathlib import Path

MAX_WORD_SECONDS = 1.2
ENERGY_WINDOW_SECONDS = 0.01
SEARCH_BEFORE_SECONDS = 0.05
SEARCH_AFTER_SECONDS = 0.03
WORD_GUARD_SECONDS = 0.01
VOICE_FLOOR_DB = -40.0
INT16_FULL_SCALE = 32768


class Energy:
    def __init__(self, wav_path: Path) -> None:
        with wave.open(str(wav_path), "rb") as reader:
            if reader.getnchannels() != 1 or reader.getsampwidth() != 2:
                sys.exit(f"esperado WAV mono de 16 bits: {wav_path}")
            self.sample_rate = reader.getframerate()
            samples = array("h", reader.readframes(reader.getnframes()))
        self.window = int(self.sample_rate * ENERGY_WINDOW_SECONDS)
        self.rms = [
            math.sqrt(sum(value * value for value in samples[index : index + self.window]) / self.window)
            for index in range(0, len(samples) - self.window, self.window)
        ]

    def voice_end(self, word_start: float, word_end: float) -> float:
        floor = INT16_FULL_SCALE * 10 ** (VOICE_FLOOR_DB / 20)
        first = max(0, int(word_start / ENERGY_WINDOW_SECONDS))
        last = min(len(self.rms) - 1, int(word_end / ENERGY_WINDOW_SECONDS))
        for index in range(last, first - 1, -1):
            if self.rms[index] >= floor:
                return min(word_end, (index + 1) * ENERGY_WINDOW_SECONDS)
        return word_end

    def quietest(self, low: float, high: float, preferred: float) -> float:
        first = max(0, int(low / ENERGY_WINDOW_SECONDS))
        last = min(len(self.rms) - 1, int(high / ENERGY_WINDOW_SECONDS))
        if last < first:
            return preferred
        candidates = range(first, last + 1)
        best = min(candidates, key=lambda index: (self.rms[index], abs(index * ENERGY_WINDOW_SECONDS - preferred)))
        return best * ENERGY_WINDOW_SECONDS + ENERGY_WINDOW_SECONDS / 2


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


def split_on_pauses(words: list[dict], max_pause: float) -> list[list[dict]]:
    groups = [[words[0]]]
    for previous, current in zip(words, words[1:]):
        if current["start"] - previous["end"] > max_pause:
            groups.append([])
        groups[-1].append(current)
    return groups


def clip_bounds(group: list[dict], floor: float, ceiling: float, energy: Energy, lead: float, tail: float) -> tuple[float, float]:
    word_start = group[0]["start"]
    word_end = energy.voice_end(group[-1]["start"], group[-1]["end"])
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
    clips = build_clips(transcript, segment_ids, energy, settings)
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
