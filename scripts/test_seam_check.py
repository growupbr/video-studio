import math
import tempfile
import unittest
import wave
from array import array
from pathlib import Path

from audio_energy import Energy, breath_spans, noise_floor
from seam_check import edge_level, is_click, level_jump, missing_boundary_words, normalize_word, quiet_edge

SAMPLE_RATE = 16000


def tone_samples(seconds: float, decibels: float | None) -> list[int]:
    if decibels is None:
        return [0] * int(SAMPLE_RATE * seconds)
    amplitude = 32768 * 10 ** (decibels / 20) * math.sqrt(2)
    return [round(amplitude * math.sin(2 * math.pi * 440 * index / SAMPLE_RATE)) for index in range(int(SAMPLE_RATE * seconds))]


def energy_from(parts: list[tuple[float, float | None]]) -> Energy:
    samples = array("h")
    for seconds, decibels in parts:
        samples.extend(tone_samples(seconds, decibels))
    with tempfile.TemporaryDirectory() as folder:
        wav_path = Path(folder) / "audio.wav"
        with wave.open(str(wav_path), "wb") as writer:
            writer.setnchannels(1)
            writer.setsampwidth(2)
            writer.setframerate(SAMPLE_RATE)
            writer.writeframes(samples.tobytes())
        return Energy(wav_path)


class EdgeLevelTest(unittest.TestCase):
    def test_reads_the_window_inside_the_clip(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.5, None)])
        self.assertAlmostEqual(edge_level(energy, 0.5, "end"), -20.0, delta=0.5)
        self.assertEqual(edge_level(energy, 0.5, "start"), -math.inf)


class ClickTest(unittest.TestCase):
    def test_voice_at_the_edge_is_a_click(self) -> None:
        energy = energy_from([(1.0, -20.0)])
        self.assertTrue(is_click(energy, 0.5, "end"))

    def test_quiet_edge_is_clean(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.5, -45.0)])
        self.assertFalse(is_click(energy, 0.5, "start"))


class QuietEdgeTest(unittest.TestCase):
    def test_end_moves_one_frame_later_into_quiet(self) -> None:
        energy = energy_from([(1.0, -20.0), (0.03, -38.0), (0.5, None)])
        self.assertAlmostEqual(quiet_edge(energy, 1.0, "end", 25.0, []), 1.04, places=3)

    def test_never_moves_into_a_word(self) -> None:
        energy = energy_from([(1.0, -20.0), (0.04, -38.0), (0.5, None)])
        self.assertIsNone(quiet_edge(energy, 1.0, "end", 25.0, [{"start": 1.0, "end": 1.6}]))

    def test_start_moves_earlier_into_quiet(self) -> None:
        energy = energy_from([(1.0, None), (1.0, -20.0)])
        self.assertAlmostEqual(quiet_edge(energy, 1.04, "start", 25.0, []), 0.96, places=3)


class LevelJumpTest(unittest.TestCase):
    def test_flags_more_than_six_decibels(self) -> None:
        energy = energy_from([(1.0, -20.0), (1.0, -28.0)])
        self.assertAlmostEqual(level_jump(energy, 1.0, 1.0), 8.0, delta=0.5)

    def test_similar_levels_return_none(self) -> None:
        energy = energy_from([(1.0, -20.0), (1.0, -23.0)])
        self.assertIsNone(level_jump(energy, 1.0, 1.0))

    def test_pause_inside_the_window_does_not_count(self) -> None:
        energy = energy_from([(0.9, -20.0), (0.1, None), (0.1, None), (0.9, -21.0)])
        self.assertIsNone(level_jump(energy, 1.0, 1.0))


QUIET_ROOM_DB = -70.0


class NoiseFloorTest(unittest.TestCase):
    def test_reads_the_room_tone_under_the_voice(self) -> None:
        energy = energy_from([(0.4, -20.0), (1.6, -48.0)])
        self.assertAlmostEqual(noise_floor(energy), -48.0, delta=0.5)


class BreathTest(unittest.TestCase):
    def test_room_tone_is_not_a_breath(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.5, -46.0)])
        self.assertEqual(breath_spans(energy, 0.4, 0.9, [{"start": 0.0, "end": 0.5}], -48.0), [])

    def test_breath_after_the_last_word(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.2, -42.0), (0.3, None)])
        spans = breath_spans(energy, 0.4, 0.7, [{"start": 0.0, "end": 0.5}], QUIET_ROOM_DB)
        self.assertEqual(len(spans), 1)
        self.assertAlmostEqual(spans[0][0], 0.5, delta=0.011)
        self.assertAlmostEqual(spans[0][1], 0.7, delta=0.011)

    def test_quiet_inside_a_word_is_not_a_breath(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.2, -42.0), (0.3, None)])
        self.assertEqual(breath_spans(energy, 0.4, 0.7, [{"start": 0.0, "end": 0.7}], QUIET_ROOM_DB), [])

    def test_short_decay_is_not_a_breath(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.03, -42.0), (0.47, None)])
        self.assertEqual(breath_spans(energy, 0.4, 0.8, [{"start": 0.0, "end": 0.5}], QUIET_ROOM_DB), [])

    def test_silence_is_not_a_breath(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.5, None)])
        self.assertEqual(breath_spans(energy, 0.5, 0.8, [{"start": 0.0, "end": 0.5}], QUIET_ROOM_DB), [])


class BoundaryWordTest(unittest.TestCase):
    def test_normalize_drops_case_accents_and_punctuation(self) -> None:
        self.assertEqual(normalize_word("Você?"), "voce")

    def test_close_spelling_counts_as_heard(self) -> None:
        self.assertEqual(missing_boundary_words("preço,", "cliente,", "despreço e deixar clines", []), [])

    def test_other_word_is_not_heard(self) -> None:
        self.assertEqual(missing_boundary_words("IA", "faz", "e aí faz", []), ["IA"])

    def test_both_words_heard(self) -> None:
        self.assertEqual(missing_boundary_words("empresa,", "Quem", "a empresa. quem decide", []), [])

    def test_reports_the_word_not_heard(self) -> None:
        self.assertEqual(missing_boundary_words("vai?", "Seu", "para onde a empresa seu", []), ["vai?"])

    def test_vocabulary_term_is_left_to_the_ear(self) -> None:
        self.assertEqual(missing_boundary_words("IA.", "Comenta", "comenta aqui", ["IA"]), [])

    def test_vocabulary_does_not_hide_other_words(self) -> None:
        self.assertEqual(missing_boundary_words("IA", "Decidir", "e aí", ["IA"]), ["Decidir"])


if __name__ == "__main__":
    unittest.main()
