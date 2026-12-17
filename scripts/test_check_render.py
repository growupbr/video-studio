import unittest

from check_render import expected_duration_seconds, full_screen_windows


class CheckRenderTest(unittest.TestCase):
    def test_duration_at_speed_rounds_frames_up(self) -> None:
        self.assertAlmostEqual(expected_duration_seconds(1102, 24.0, 1.1), 1002 / 24)

    def test_duration_at_normal_speed_is_the_cut(self) -> None:
        self.assertAlmostEqual(expected_duration_seconds(1102, 24.0, 1.0), 1102 / 24)

    def test_full_screen_windows_follow_speed(self) -> None:
        motion = {"items": [{"kind": "list_card", "start_frame": 220, "end_frame": 440}, {"kind": "hook_title", "start_frame": 0, "end_frame": 100}]}
        self.assertEqual(full_screen_windows(motion, 24.0, 1.1), [(220 / 24 / 1.1, 440 / 24 / 1.1)])


if __name__ == "__main__":
    unittest.main()
