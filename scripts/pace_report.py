import argparse
import sys
from pathlib import Path

from caption_blocks import load_json, sequence_words, transcript_words

WINDOW_SECONDS = 5.0
SLOW_RATIO = 0.8
SPEED_STEP = 0.05


def speech_rate(words: list[dict], fps: float, duration_frames: int) -> float:
    return len(words) / (duration_frames / fps)


def slow_windows(words: list[dict], fps: float, duration_frames: int, target_wps: float) -> list[tuple[float, float, float]]:
    window_frames = round(WINDOW_SECONDS * fps)
    found: list[tuple[float, float, float]] = []
    for start in range(0, duration_frames, window_frames):
        end = min(start + window_frames, duration_frames)
        if end - start < window_frames / 2:
            break
        count = sum(1 for word in words if start <= word["start_frame"] < end)
        rate = count / ((end - start) / fps)
        if rate < target_wps * SLOW_RATIO:
            found.append((start / fps, end / fps, rate))
    return found


def long_pauses(words: list[dict], fps: float, max_air_seconds: float) -> list[tuple[float, float, str]]:
    found: list[tuple[float, float, str]] = []
    for previous, current in zip(words, words[1:]):
        gap = (current["start_frame"] - previous["end_frame"]) / fps
        if gap > max_air_seconds:
            found.append((previous["end_frame"] / fps, gap, f"{previous['text']} … {current['text']}"))
    return found


def suggest_speed(rate: float, target_wps: float, lowest: float, highest: float) -> float:
    wanted = round(target_wps / rate / SPEED_STEP) * SPEED_STEP
    return round(min(max(wanted, lowest), highest), 2)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Mede o ritmo do corte e sugere a velocidade do render.")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--cuts", required=True)
    parser.add_argument("--transcript", default="transcript_v01.json")
    parser.add_argument("--target-wps", required=True, type=float, help="palavras por segundo de tela que o perfil busca")
    parser.add_argument("--max-air", required=True, type=float, help="o maior ar entre frases do perfil, em segundos; a folga do corte é somada")
    parser.add_argument("--speed-range", required=True, type=float, nargs=2, metavar=("MIN", "MAX"))
    return parser


def main() -> None:
    args = build_parser().parse_args()
    lowest, highest = args.speed_range
    if not 1.0 <= lowest <= highest:
        sys.exit("--speed-range precisa de MIN ≥ 1.0 e MIN ≤ MAX")
    cuts = load_json(args.claude_dir / args.cuts)
    fps = cuts["fps"]
    duration = cuts["duration_frames"]
    words = sequence_words(cuts, transcript_words(load_json(args.claude_dir / args.transcript)))
    if not words:
        sys.exit("nenhuma palavra da transcrição cai dentro do corte")
    rate = speech_rate(words, fps, duration)
    speed = suggest_speed(rate, args.target_wps, lowest, highest)
    print(f"{len(words)} palavras em {duration / fps:.1f} s: {rate:.2f} palavras/s (alvo {args.target_wps:.2f} na tela)")
    print(f"velocidade sugerida: {speed:.2f}× → {duration / fps / speed:.1f} s, {rate * speed:.2f} palavras/s na tela")
    for start, end, window_rate in slow_windows(words, fps, duration, args.target_wps / speed):
        print(f"trecho lento {start:5.1f}–{end:5.1f} s: {window_rate:.2f} palavras/s")
    padding = cuts["settings"]["lead"] + cuts["settings"]["tail"]
    for at, gap, context in long_pauses(words, fps, args.max_air + padding):
        print(f"pausa de {gap:.2f} s em {at:5.1f} s: {context}")


if __name__ == "__main__":
    main()
