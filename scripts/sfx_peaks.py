import argparse
import subprocess
from array import array
from pathlib import Path

SAMPLE_RATE = 48000


def decode_mono(path: Path) -> array:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "s16le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    return array("h", raw)


def peak_seconds(path: Path) -> float:
    samples = decode_mono(path)
    if not samples:
        raise ValueError(f"áudio vazio: {path}")
    peak_index = max(range(len(samples)), key=lambda index: abs(samples[index]))
    return peak_index / SAMPLE_RATE


def integrated_lufs(path: Path) -> str:
    report = subprocess.run(
        ["ffmpeg", "-v", "info", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    ).stderr
    readings = [line.split()[1] for line in report.splitlines() if line.strip().startswith("I:")]
    if not readings:
        raise ValueError(f"sem leitura de loudness: {path}")
    return readings[-1]


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Duração, posição do pico e loudness integrada de cada arquivo de áudio.")
    parser.add_argument("files", nargs="+", type=Path)
    return parser


def main() -> None:
    for path in build_parser().parse_args().files:
        duration = len(decode_mono(path)) / SAMPLE_RATE
        print(f"{duration:5.2f}s pico@{peak_seconds(path):4.2f}s I={integrated_lufs(path):>6} {path.name}")


if __name__ == "__main__":
    main()
