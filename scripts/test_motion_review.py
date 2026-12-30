import tempfile
import unittest
from pathlib import Path

from motion_review import (
    CRITERIA,
    SLOP_CHECKS,
    contact_sheet_command,
    event_times,
    gate_report,
    phone_test_command,
    same_render,
    strip_command,
)


def clean_round(score: int = 8) -> dict:
    return {
        "render": "renders/review_v01.mp4",
        "scores": {criterion: score for criterion in CRITERIA},
        "problems": [],
        "slop": {check: [] for check in SLOP_CHECKS},
    }


class EventTimesTest(unittest.TestCase):
    def test_each_item_gives_entry_and_exit_in_output_seconds(self) -> None:
        motion = {"fps": 24.0, "items": [{"id": "mo02", "kind": "list_card", "start_frame": 220, "end_frame": 440}]}
        self.assertEqual(
            event_times(motion, 1.1),
            [("mo02-in", 220 / 24 / 1.1), ("mo02-out", 440 / 24 / 1.1)],
        )

    def test_events_are_sorted_by_time(self) -> None:
        motion = {
            "fps": 24.0,
            "items": [
                {"id": "mo04", "kind": "cta_card", "start_frame": 900, "end_frame": 960},
                {"id": "mo01", "kind": "hook_title", "start_frame": 0, "end_frame": 48},
            ],
        }
        self.assertEqual([event for event, _ in event_times(motion, 1.0)], ["mo01-in", "mo01-out", "mo04-in", "mo04-out"])


class CommandsTest(unittest.TestCase):
    def test_contact_sheet_takes_two_frames_per_second_in_a_six_by_five_grid(self) -> None:
        command = contact_sheet_command(Path("in.mp4"), Path("out/sheet_%02d.png"))
        self.assertIn("fps=2,scale=270:-1,tile=6x5", command)
        self.assertEqual(command[-1], "out/sheet_%02d.png")

    def test_phone_test_takes_one_frame_per_second_at_phone_width(self) -> None:
        command = phone_test_command(Path("in.mp4"), Path("out/phone_%02d.png"))
        self.assertIn("fps=1,scale=360:-1,tile=5x3", command)

    def test_strip_holds_twelve_frames_centered_on_the_event(self) -> None:
        command = strip_command(Path("in.mp4"), 10.0, Path("out/strip.png"))
        self.assertEqual(command[command.index("-ss") + 1], "9.500")
        self.assertIn("fps=12,scale=270:-1,tile=6x2", command)
        self.assertEqual(command[command.index("-frames:v") + 1], "1")

    def test_strip_never_starts_before_the_video(self) -> None:
        command = strip_command(Path("in.mp4"), 0.2, Path("out/strip.png"))
        self.assertEqual(command[command.index("-ss") + 1], "0.000")


class GateReportTest(unittest.TestCase):
    def test_three_clean_rounds_scoring_eight_release_the_video(self) -> None:
        self.assertEqual(gate_report({"rounds": [clean_round(6), clean_round(7), clean_round(8)]}), [])

    def test_fewer_than_three_rounds_block(self) -> None:
        self.assertIn("2 rodadas, o mínimo é 3", gate_report({"rounds": [clean_round(), clean_round()]}))

    def test_last_round_below_eight_blocks_and_names_the_criterion(self) -> None:
        last = clean_round()
        last["scores"]["variety"] = 7
        self.assertIn("variety ficou em 7 na última rodada", gate_report({"rounds": [clean_round(), clean_round(), last]}))

    def test_missing_criterion_blocks(self) -> None:
        last = clean_round()
        del last["scores"]["hook"]
        self.assertIn("rodada 3 sem nota em hook", gate_report({"rounds": [clean_round(), clean_round(), last]}))

    def test_score_outside_one_to_ten_blocks(self) -> None:
        first = clean_round()
        first["scores"]["hook"] = 11
        self.assertIn("rodada 1: hook = 11 fora de 1 a 10", gate_report({"rounds": [first, clean_round(), clean_round()]}))

    def test_more_than_three_problems_in_a_round_blocks(self) -> None:
        first = clean_round(5)
        first["problems"] = [{"time": f"0:0{index}", "issue": "x"} for index in range(4)]
        self.assertIn("rodada 1 lista 4 problemas, o máximo é 3", gate_report({"rounds": [first, clean_round(), clean_round()]}))

    def test_problem_without_time_blocks(self) -> None:
        first = clean_round(5)
        first["problems"] = [{"issue": "texto borrado"}]
        self.assertIn("rodada 1: problema sem tempo", gate_report({"rounds": [first, clean_round(), clean_round()]}))

    def test_slop_left_in_the_last_round_blocks_with_its_times(self) -> None:
        last = clean_round()
        last["slop"]["dead_beat"] = ["0:21"]
        self.assertIn("dead_beat ainda aparece em 0:21", gate_report({"rounds": [clean_round(), clean_round(), last]}))

    def test_missing_slop_check_blocks(self) -> None:
        last = clean_round()
        del last["slop"]["corner_label"]
        self.assertIn("rodada 3 sem a checagem corner_label", gate_report({"rounds": [clean_round(), clean_round(), last]}))


class SameRenderTest(unittest.TestCase):
    def test_identical_bytes_match_and_different_bytes_do_not(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            first, second, third = Path(folder, "a.mp4"), Path(folder, "b.mp4"), Path(folder, "c.mp4")
            first.write_bytes(b"frame")
            second.write_bytes(b"frame")
            third.write_bytes(b"other")
            self.assertTrue(same_render(first, second))
            self.assertFalse(same_render(first, third))


if __name__ == "__main__":
    unittest.main()
