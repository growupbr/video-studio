import unittest

from retention_checks import hook_start_seconds, longest_static_stretch, visual_change_frames


def motion_with(items: list[dict]) -> dict:
    return {"items": items}


class RetentionChecksTest(unittest.TestCase):
    def test_hook_start_uses_first_part_of_hook_title(self) -> None:
        motion = motion_with([{"kind": "hook_title", "start_frame": 0, "end_frame": 100, "parts": [{"start_frame": 30}, {"start_frame": 2}]}])
        self.assertAlmostEqual(hook_start_seconds(motion, 24.0, 1.0), 2 / 24)

    def test_hook_start_applies_speed(self) -> None:
        motion = motion_with([{"kind": "hook_title", "start_frame": 0, "end_frame": 100, "parts": [{"start_frame": 44}]}])
        self.assertAlmostEqual(hook_start_seconds(motion, 24.0, 1.1), 44 / 24 / 1.1)

    def test_hook_start_is_none_without_hook_title(self) -> None:
        self.assertIsNone(hook_start_seconds(motion_with([]), 24.0, 1.0))

    def test_visual_changes_join_cuts_motion_camera_and_broll(self) -> None:
        cuts = {"clips": [{"start_frame": 0}, {"start_frame": 50}]}
        motion = motion_with([{"kind": "list_card", "start_frame": 60, "end_frame": 90, "parts": [{"start_frame": 70}]}])
        camera = {"moves": [{"kind": "punch", "start_frame": 20}]}
        broll = {"items": [{"start_frame": 100, "end_frame": 120}]}
        self.assertEqual(visual_change_frames(cuts, motion, camera, broll), [0, 20, 50, 60, 70, 90, 100, 120])

    def test_visual_changes_accept_missing_camera_and_broll(self) -> None:
        cuts = {"clips": [{"start_frame": 0}, {"start_frame": 50}]}
        self.assertEqual(visual_change_frames(cuts, motion_with([]), None, None), [0, 50])

    def test_longest_static_stretch_counts_the_tail(self) -> None:
        self.assertEqual(longest_static_stretch([0, 40, 60], 200), (60, 200))

    def test_longest_static_stretch_finds_inner_gap(self) -> None:
        self.assertEqual(longest_static_stretch([0, 120, 130], 140), (0, 120))


if __name__ == "__main__":
    unittest.main()
