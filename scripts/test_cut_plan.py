import unittest

from cut_plan import SIBILANT_FLOOR_DB, VOICE_FLOOR_DB, clip_breaths, merge_short_clips, voice_floor_for
from test_seam_check import QUIET_ROOM_DB, energy_from


def clip(identifier: str, segment: int, start_frame: int, end_frame: int, text: str) -> dict:
    return {
        "id": identifier,
        "segment": segment,
        "source_start": round(start_frame / 30, 4),
        "source_end": round(end_frame / 30, 4),
        "start_frame": start_frame,
        "end_frame": end_frame,
        "text": text,
    }


class VoiceFloorTest(unittest.TestCase):
    def test_sibilant_endings_reach_lower(self) -> None:
        for word in ("mais,", "Vez.", "relax", "luz"):
            self.assertEqual(voice_floor_for(word), SIBILANT_FLOOR_DB, word)

    def test_other_endings_keep_the_voice_floor(self) -> None:
        for word in ("pé.", "peixe", "aqui"):
            self.assertEqual(voice_floor_for(word), VOICE_FLOOR_DB, word)

    def test_lower_floor_keeps_the_hiss(self) -> None:
        energy = energy_from([(0.3, -20.0), (0.2, -45.0), (0.2, None)])
        self.assertAlmostEqual(energy.voice_end(0.0, 0.7), 0.3, delta=0.011)
        self.assertAlmostEqual(energy.voice_end(0.0, 0.7, SIBILANT_FLOOR_DB), 0.5, delta=0.011)


class MergeShortClipsTest(unittest.TestCase):
    def test_short_clip_joins_the_previous_one_of_its_segment(self) -> None:
        merged = merge_short_clips([clip("s001", 0, 0, 30, "um"), clip("s002", 0, 40, 44, "dois"), clip("s003", 1, 90, 120, "três")], 30)
        self.assertEqual([item["id"] for item in merged], ["s001", "s002"])
        self.assertEqual((merged[0]["start_frame"], merged[0]["end_frame"]), (0, 44))
        self.assertEqual(merged[0]["source_end"], round(44 / 30, 4))
        self.assertEqual(merged[0]["text"], "um dois")
        self.assertEqual(merged[1]["text"], "três")

    def test_short_first_clip_joins_the_next_one_of_its_segment(self) -> None:
        merged = merge_short_clips([clip("s001", 0, 10, 14, "um"), clip("s002", 0, 20, 50, "dois")], 30)
        self.assertEqual(len(merged), 1)
        self.assertEqual((merged[0]["start_frame"], merged[0]["end_frame"]), (10, 50))
        self.assertEqual(merged[0]["source_start"], round(10 / 30, 4))
        self.assertEqual(merged[0]["text"], "um dois")

    def test_short_clip_alone_in_its_segment_stays(self) -> None:
        merged = merge_short_clips([clip("s001", 0, 0, 30, "um"), clip("s002", 1, 60, 64, "dois")], 30)
        self.assertEqual([item["text"] for item in merged], ["um", "dois"])

    def test_six_frames_is_long_enough(self) -> None:
        merged = merge_short_clips([clip("s001", 0, 0, 30, "um"), clip("s002", 0, 40, 46, "dois")], 30)
        self.assertEqual(len(merged), 2)


class ClipBreathsTest(unittest.TestCase):
    def test_breath_between_words_in_clip_frames(self) -> None:
        energy = energy_from([(0.5, -20.0), (0.3, -42.0), (0.5, -20.0)])
        words = [{"word": "um", "start": 0.0, "end": 0.5}, {"word": "dois", "start": 0.8, "end": 1.3}]
        breaths = clip_breaths(energy, {"source_start": 0.0, "source_end": 1.3}, words, QUIET_ROOM_DB, 30)
        self.assertEqual(breaths, [[15, 24]])

    def test_clip_without_breath_has_none(self) -> None:
        energy = energy_from([(1.0, -20.0)])
        words = [{"word": "um", "start": 0.0, "end": 1.0}]
        self.assertEqual(clip_breaths(energy, {"source_start": 0.0, "source_end": 1.0}, words, QUIET_ROOM_DB, 30), [])


if __name__ == "__main__":
    unittest.main()
