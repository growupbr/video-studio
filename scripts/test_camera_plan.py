import unittest

from camera_plan import FRAMING_MIN_HOLD, PUNCH_CUT_CLEARANCE, PUNCH_MIN_GAP, Clip, plan, punch_frames


def caption_word(start_frame: int, keyword: bool = False, emphasis: bool = False) -> dict:
    return {"text": "x", "start_frame": start_frame, "keyword": keyword, "emphasis": emphasis}


def motion_with(*words: dict) -> dict:
    return {"items": [], "captions": [{"start_frame": 0, "end_frame": 1, "words": list(words)}]}


class PunchFramesTest(unittest.TestCase):
    def test_an_emphasis_word_starts_a_punch(self) -> None:
        motion = motion_with(caption_word(10), caption_word(20, emphasis=True))
        self.assertEqual(punch_frames(motion), [20])

    def test_a_phrase_mixing_keyword_and_emphasis_punches_once(self) -> None:
        motion = motion_with(caption_word(10, emphasis=True), caption_word(14, keyword=True))
        self.assertEqual(punch_frames(motion), [10])

    def test_a_plan_without_emphasis_still_punches_on_keywords(self) -> None:
        word = {"text": "x", "start_frame": 30, "keyword": True}
        later = {"text": "y", "start_frame": 30 + PUNCH_MIN_GAP + 1, "keyword": False}
        self.assertEqual(punch_frames(motion_with(word, later)), [30])


FACE_SAMPLE = {"center_x": 0.5, "center_y": 0.4, "eyes_y": 0.35}


def clips_of(*lengths: int) -> list[Clip]:
    clips = []
    cursor = 0
    for index, length in enumerate(lengths):
        clips.append(Clip(f"s{index:03d}", cursor, cursor + length, cursor, cursor + length))
        cursor += length
    return clips


def samples_for(clips: list[Clip]) -> list[dict]:
    return [{"frame": frame, "face": FACE_SAMPLE} for frame in range(0, clips[-1].source_end, 4)]


def framing_kinds(result: dict) -> list[str]:
    return [move["kind"] for move in result["moves"] if move["kind"] != "punch"]


def card(start_frame: int, end_frame: int) -> dict:
    return {"kind": "cta_card", "start_frame": start_frame, "end_frame": end_frame, "hides_captions": False}


class FramingHoldTest(unittest.TestCase):
    def test_a_cut_before_the_minimum_hold_keeps_the_framing(self) -> None:
        clips = clips_of(30, 30, 30)
        result = plan(clips, {"items": [], "captions": []}, samples_for(clips))
        self.assertEqual(framing_kinds(result), ["open", "hold", "close"])

    def test_a_held_cut_keeps_the_scale_of_the_framing_it_continues(self) -> None:
        clips = clips_of(60, 20, 60)
        result = plan(clips, {"items": [], "captions": []}, samples_for(clips))
        close_scales = [move["scale_from"] for move in result["moves"] if move["kind"] in ("close", "hold")]
        self.assertEqual(close_scales[0], close_scales[1])

    def test_no_framing_opens_right_before_a_card_forces_it_closed(self) -> None:
        clips = clips_of(60, 60, 20, 40)
        motion = {"items": [card(140, 180)], "captions": []}
        result = plan(clips, motion, samples_for(clips))
        self.assertEqual(framing_kinds(result), ["open", "close", "hold", "hold"])

    def test_a_card_still_closes_a_framing_inside_the_hold(self) -> None:
        clips = clips_of(60, 20, 40)
        motion = {"items": [card(60, 120)], "captions": []}
        result = plan(clips, motion, samples_for(clips))
        self.assertEqual(framing_kinds(result)[1], "close")

    def test_a_held_cut_raises_no_warning(self) -> None:
        clips = clips_of(30, 30)
        result = plan(clips, {"items": [], "captions": []}, samples_for(clips))
        self.assertEqual(result["warnings"], [])

    def test_the_minimum_hold_is_longer_than_a_short_cut(self) -> None:
        self.assertGreater(FRAMING_MIN_HOLD, 24)


class PunchAfterCutTest(unittest.TestCase):
    def test_a_punch_right_after_a_framing_change_is_dropped(self) -> None:
        clips = clips_of(60, 60)
        motion = motion_with(caption_word(60 + PUNCH_CUT_CLEARANCE - 1, emphasis=True))
        result = plan(clips, motion, samples_for(clips))
        self.assertNotIn("punch", [move["kind"] for move in result["moves"]])

    def test_a_punch_past_the_clearance_is_kept(self) -> None:
        clips = clips_of(60, 60)
        motion = motion_with(caption_word(60 + PUNCH_CUT_CLEARANCE, emphasis=True))
        result = plan(clips, motion, samples_for(clips))
        self.assertIn("punch", [move["kind"] for move in result["moves"]])

    def test_a_punch_right_after_a_held_cut_is_kept(self) -> None:
        clips = clips_of(30, 30)
        motion = motion_with(caption_word(32, emphasis=True))
        result = plan(clips, motion, samples_for(clips))
        self.assertIn("punch", [move["kind"] for move in result["moves"]])


if __name__ == "__main__":
    unittest.main()
