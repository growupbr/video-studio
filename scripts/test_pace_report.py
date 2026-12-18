import unittest

from pace_report import long_pauses, slow_windows, speech_rate, suggest_speed


def word(text: str, start: int, end: int) -> dict:
    return {"text": text, "start_frame": start, "end_frame": end}


class PaceReportTest(unittest.TestCase):
    def test_speech_rate_counts_words_per_second(self) -> None:
        words = [word("um", 0, 5), word("dois", 6, 10), word("três", 12, 20)]
        self.assertAlmostEqual(speech_rate(words, 24.0, 24), 3.0)

    def test_suggest_speed_rounds_to_step(self) -> None:
        self.assertEqual(suggest_speed(2.53, 2.8, 1.05, 1.15), 1.1)

    def test_suggest_speed_clamps_to_range(self) -> None:
        self.assertEqual(suggest_speed(1.5, 2.8, 1.05, 1.15), 1.15)
        self.assertEqual(suggest_speed(3.5, 2.8, 1.05, 1.15), 1.05)

    def test_long_pauses_only_above_limit(self) -> None:
        words = [word("a", 0, 10), word("b", 13, 20), word("c", 36, 40)]
        self.assertEqual([round(gap, 2) for _, gap, _ in long_pauses(words, 24.0, 0.25)], [0.67])

    def test_slow_windows_flags_sparse_stretch(self) -> None:
        dense = [word(str(index), index * 8, index * 8 + 6) for index in range(15)]
        sparse = [word("x", 130, 140), word("y", 200, 210)]
        windows = slow_windows(dense + sparse, 24.0, 240, 2.5)
        self.assertEqual([(start, end) for start, end, _ in windows], [(5.0, 10.0)])


if __name__ == "__main__":
    unittest.main()
