import argparse
import math
from array import array
from pathlib import Path

from sfx_peaks import SAMPLE_RATE, decode_mono

WINDOW_SECONDS = 0.35
INT16_FULL_SCALE = 32768
SILENCE_DB = -99.0


def rms_db(samples: list[int] | array) -> float:
    if not samples:
        return SILENCE_DB
    power = sum(sample * sample for sample in samples) / len(samples)
    return 10 * math.log10(power / INT16_FULL_SCALE**2) if power > 0 else SILENCE_DB


def window_levels(before: array, after: array, start: int) -> tuple[float, float]:
    end = min(start + int(WINDOW_SECONDS * SAMPLE_RATE), len(after), len(before))
    effect = [after[index] - before[index] for index in range(start, end)]
    return rms_db(effect), rms_db(after[start:end])


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Compara um render sem sfx com um render com sfx e mede o nível do sfx contra o mix em cada quadro."
    )
    parser.add_argument("without_sfx", type=Path)
    parser.add_argument("with_sfx", type=Path)
    parser.add_argument("frames", nargs="+", type=int, help="quadros do vídeo renderizado onde cada sfx toca")
    parser.add_argument("--fps", type=float, required=True)
    return parser


def main() -> None:
    args = build_parser().parse_args()
    before, after = decode_mono(args.without_sfx), decode_mono(args.with_sfx)
    for frame in args.frames:
        effect_db, mix_db = window_levels(before, after, int(frame / args.fps * SAMPLE_RATE))
        print(f"quadro {frame:4d}: sfx {effect_db:6.1f} dB · mix {mix_db:6.1f} dB · {mix_db - effect_db:5.1f} dB abaixo")


if __name__ == "__main__":
    main()
