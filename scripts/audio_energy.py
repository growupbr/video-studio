import math
import sys
import wave
from array import array
from pathlib import Path

ENERGY_WINDOW_SECONDS = 0.01
VOICE_FLOOR_DB = -40.0
INT16_FULL_SCALE = 32768
BREATH_LOW_DB = -50.0
BREATH_HIGH_DB = -35.0
BREATH_MIN_WINDOWS = 15
BREATH_ABOVE_FLOOR_DB = 6.0
NOISE_FLOOR_PERCENTILE = 0.2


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

    def voice_end(self, word_start: float, word_end: float, floor_db: float = VOICE_FLOOR_DB) -> float:
        floor = INT16_FULL_SCALE * 10 ** (floor_db / 20)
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


def to_decibels(rms: float) -> float:
    if rms <= 0:
        return -math.inf
    return 20 * math.log10(rms / INT16_FULL_SCALE)


def window_index(seconds: float) -> int:
    return round(seconds / ENERGY_WINDOW_SECONDS)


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
