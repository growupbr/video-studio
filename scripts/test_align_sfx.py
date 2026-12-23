import unittest

from align_sfx import align_effects

EVENTS = [
    {"id": "ev01", "frame": 100, "kind": "cut", "source": "c02", "word": "a"},
    {"id": "ev02", "frame": 104, "kind": "punch", "source": "camera 0.06", "word": "a"},
    {"id": "ev03", "frame": 300, "kind": "word_icon", "source": "plane pilotar", "word": "pilotar"},
    {"id": "ev04", "frame": 302, "kind": "hook_title_part", "source": "mo05.2", "word": "pilotar"},
]


def effect(anchor: int) -> dict:
    return {"id": "sx01", "src": "assets/sfx/hit.wav", "anchor_frame": anchor, "start_frame": anchor, "gain_db": -18, "reason": "virada"}


def two_frames(src: str) -> int:
    return 2


class AlignEffectsTest(unittest.TestCase):
    def test_anchor_snaps_to_nearest_visual_event_and_start_leads_by_peak(self) -> None:
        aligned, unmatched = align_effects([effect(103)], EVENTS, 3, two_frames)
        self.assertEqual((aligned[0]["anchor_frame"], aligned[0]["start_frame"], aligned[0]["event"]), (104, 102, "ev02 punch camera 0.06"))
        self.assertEqual(unmatched, [])

    def test_cut_is_never_a_target(self) -> None:
        aligned, unmatched = align_effects([effect(99)], EVENTS, 3, two_frames)
        self.assertEqual(aligned[0]["anchor_frame"], 99)
        self.assertEqual(len(unmatched), 1)

    def test_tie_goes_to_the_earlier_event(self) -> None:
        aligned, _ = align_effects([effect(301)], EVENTS, 3, two_frames)
        self.assertEqual(aligned[0]["anchor_frame"], 300)

    def test_effect_without_event_keeps_anchor_but_still_leads_by_peak(self) -> None:
        aligned, unmatched = align_effects([effect(200)], EVENTS, 3, two_frames)
        self.assertEqual((aligned[0]["anchor_frame"], aligned[0]["start_frame"]), (200, 198))
        self.assertNotIn("event", aligned[0])
        self.assertEqual(unmatched, ["sx01 quadro 200: nenhum evento visual a até 3 quadros (virada)"])

    def test_start_never_goes_below_zero(self) -> None:
        aligned, _ = align_effects([effect(1)], [], 3, two_frames)
        self.assertEqual(aligned[0]["start_frame"], 0)

    def test_other_fields_are_kept(self) -> None:
        aligned, _ = align_effects([effect(104)], EVENTS, 3, two_frames)
        self.assertEqual((aligned[0]["src"], aligned[0]["gain_db"], aligned[0]["reason"]), ("assets/sfx/hit.wav", -18, "virada"))


if __name__ == "__main__":
    unittest.main()
