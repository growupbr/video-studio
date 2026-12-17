import unittest

from pick_sfx import assign_sounds, event_cues

RULES = {
    "repeat_gap_seconds": 20,
    "refused": [],
    "functions": {
        "broll_in": {"events": [], "pool": ["whoosh/a.wav", "whoosh/b.wav"], "gain_db": -11, "repeat_ok": False},
        "list_item": {"events": ["list_card_part"], "pool": ["drop.wav"], "gain_db": -11, "repeat_ok": True},
        "impact": {"events": [], "pool": ["hit.wav"], "gain_db": -17, "repeat_ok": False},
    },
}
GAP_FRAMES = 600


def cue(frame: int, function: str) -> dict:
    return {"frame": frame, "function": function, "reason": "teste"}


def no_peak(name: str) -> int:
    return 0


class AssignSoundsTest(unittest.TestCase):
    def test_rotates_pool_inside_repeat_gap(self) -> None:
        chosen, skipped = assign_sounds([cue(100, "broll_in"), cue(300, "broll_in")], RULES, GAP_FRAMES, no_peak)
        self.assertEqual([effect["library"] for effect in chosen], ["whoosh/a.wav", "whoosh/b.wav"])
        self.assertEqual(skipped, [])

    def test_reuses_sound_after_repeat_gap(self) -> None:
        chosen, _ = assign_sounds([cue(100, "broll_in"), cue(800, "broll_in")], RULES, GAP_FRAMES, no_peak)
        self.assertEqual([effect["library"] for effect in chosen], ["whoosh/a.wav", "whoosh/a.wav"])

    def test_skips_when_pool_is_exhausted(self) -> None:
        chosen, skipped = assign_sounds([cue(100, "impact"), cue(200, "impact")], RULES, GAP_FRAMES, no_peak)
        self.assertEqual(len(chosen), 1)
        self.assertEqual(len(skipped), 1)

    def test_repeat_ok_allows_list_rhythm(self) -> None:
        chosen, _ = assign_sounds([cue(100, "list_item"), cue(130, "list_item")], RULES, GAP_FRAMES, no_peak)
        self.assertEqual(len(chosen), 2)

    def test_one_sound_per_frame(self) -> None:
        chosen, skipped = assign_sounds([cue(100, "list_item"), cue(100, "impact")], RULES, GAP_FRAMES, no_peak)
        self.assertEqual(len(chosen), 1)
        self.assertEqual(len(skipped), 1)

    def test_start_aligns_peak_and_clamps_at_zero(self) -> None:
        chosen, _ = assign_sounds([cue(3, "impact"), cue(900, "list_item")], RULES, GAP_FRAMES, lambda name: 6)
        self.assertEqual([effect["start_frame"] for effect in chosen], [0, 894])


class EventCuesTest(unittest.TestCase):
    def test_maps_only_kinds_with_a_function(self) -> None:
        events = [
            {"frame": 10, "kind": "cut", "source": "c1"},
            {"frame": 20, "kind": "list_card_part", "source": "mo02.1"},
        ]
        self.assertEqual([entry["function"] for entry in event_cues(events, RULES)], ["list_item"])


if __name__ == "__main__":
    unittest.main()
