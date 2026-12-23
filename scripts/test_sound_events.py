import unittest

from sound_events import collect_events

CUTS = {"clips": [{"id": "c01", "start_frame": 0, "end_frame": 100}, {"id": "c02", "start_frame": 200, "end_frame": 300}]}
CAMERA = {"sound_events": [{"frame": 40, "kind": "punch", "strength": 0.06}]}


def motion_with(accents: list[dict], words: list[dict]) -> dict:
    return {"captions": [{"words": words}], "items": [], "accents": accents}


class CollectEventsTest(unittest.TestCase):
    def test_accent_entry_becomes_an_event(self) -> None:
        motion = motion_with([{"id": "a01", "icon": "cup", "start_frame": 50, "end_frame": 90}], [{"text": "café", "start_frame": 48}])
        accents = [event for event in collect_events(CUTS, motion, CAMERA) if event["kind"] == "accent_in"]
        self.assertEqual(accents, [{"id": accents[0]["id"], "frame": 50, "kind": "accent_in", "source": "a01 cup", "word": "café"}])

    def test_word_icon_becomes_an_event_on_the_word(self) -> None:
        words = [{"text": "Isso", "start_frame": 60}, {"text": "pilotar", "start_frame": 70, "icon": "plane"}]
        icons = [event for event in collect_events(CUTS, motion_with([], words), CAMERA) if event["kind"] == "word_icon"]
        self.assertEqual([(event["frame"], event["source"], event["word"]) for event in icons], [(70, "plane pilotar", "pilotar")])

    def test_plan_without_accents_still_collects(self) -> None:
        motion = {"captions": [{"words": [{"text": "oi", "start_frame": 0}]}], "items": []}
        kinds = [event["kind"] for event in collect_events(CUTS, motion, CAMERA)]
        self.assertEqual(kinds, ["punch", "cut"])

    def test_events_are_sorted_and_numbered(self) -> None:
        motion = motion_with([{"id": "a01", "icon": "cup", "start_frame": 150, "end_frame": 160}], [{"text": "x", "start_frame": 10, "icon": "books"}])
        events = collect_events(CUTS, motion, CAMERA)
        self.assertEqual([event["frame"] for event in events], [10, 40, 100, 150])
        self.assertEqual([event["id"] for event in events], ["ev01", "ev02", "ev03", "ev04"])


if __name__ == "__main__":
    unittest.main()
