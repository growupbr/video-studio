import unittest

from style_metrics import (
    FaceFrame,
    FaceGeometry,
    SceneScore,
    cut_times,
    eye_line_spread,
    fingerprint,
    is_jump,
    merge_close,
    novelty_gap,
    parse_scene_scores,
    shots,
    summarize,
    words_per_second,
    zoom_times,
)


def face(nose_x: float = 500.0, eye_distance: float = 100.0, eye_line: float = 600.0) -> FaceGeometry:
    return FaceGeometry(nose_x=nose_x, nose_y=700.0, eye_line=eye_line, eye_distance=eye_distance)


def steady_frames(seconds: float, fps: float = 10.0, geometry: FaceGeometry | None = None) -> list[FaceFrame]:
    return [FaceFrame(seconds=index / fps, face=geometry or face()) for index in range(round(seconds * fps))]


class ParseSceneScoresTest(unittest.TestCase):
    def test_reads_score_and_time_from_ffmpeg_log(self) -> None:
        log = (
            "[Parsed_scdet_0 @ 0x1] lavfi.scd.score: 27.618, lavfi.scd.time: 1.433333\n"
            "frame=  10 fps=0.0\n"
            "[Parsed_scdet_0 @ 0x1] lavfi.scd.score: 3.100, lavfi.scd.time: 2.5\n"
        )
        self.assertEqual(parse_scene_scores(log), [SceneScore(1.433333, 27.618), SceneScore(2.5, 3.1)])

    def test_log_without_events_gives_empty_list(self) -> None:
        self.assertEqual(parse_scene_scores("frame= 100 fps=30\n"), [])


class IsJumpTest(unittest.TestCase):
    def test_steady_face_is_not_a_jump(self) -> None:
        self.assertFalse(is_jump(face(), face(nose_x=505.0)))

    def test_face_moving_more_than_limit_of_eye_distance_is_a_jump(self) -> None:
        self.assertTrue(is_jump(face(), face(nose_x=516.0)))

    def test_sudden_scale_change_is_a_jump(self) -> None:
        self.assertTrue(is_jump(face(), face(eye_distance=105.0)))

    def test_face_appearing_or_leaving_is_a_jump(self) -> None:
        self.assertTrue(is_jump(None, face()))
        self.assertTrue(is_jump(face(), None))

    def test_no_face_on_both_frames_is_not_a_jump(self) -> None:
        self.assertFalse(is_jump(None, None))


class MergeCloseTest(unittest.TestCase):
    def test_keeps_first_of_events_closer_than_gap(self) -> None:
        self.assertEqual(merge_close([3.0, 1.0, 1.1, 2.0], 0.25), [1.0, 2.0, 3.0])

    def test_empty_stays_empty(self) -> None:
        self.assertEqual(merge_close([], 0.5), [])


class CutTimesTest(unittest.TestCase):
    def test_joins_scene_cuts_and_face_jumps(self) -> None:
        frames = steady_frames(2.0) + [FaceFrame(seconds=2.0 + index / 10, face=face(nose_x=800.0)) for index in range(10)]
        scores = [SceneScore(1.0, 20.0), SceneScore(1.5, 5.0), SceneScore(2.05, 30.0)]
        self.assertEqual(cut_times(scores, frames), [1.0, 2.0])

    def test_ignores_jump_at_first_frame(self) -> None:
        self.assertEqual(cut_times([], steady_frames(1.0)), [])


class ShotsTest(unittest.TestCase):
    def test_splits_duration_at_cuts(self) -> None:
        self.assertEqual(shots([1.0, 2.5], 4.0), [(0.0, 1.0), (1.0, 2.5), (2.5, 4.0)])

    def test_no_cut_is_one_shot(self) -> None:
        self.assertEqual(shots([], 3.0), [(0.0, 3.0)])


class ZoomTimesTest(unittest.TestCase):
    def test_slow_push_in_inside_a_shot_counts_once(self) -> None:
        frames = [FaceFrame(seconds=index / 10, face=face(eye_distance=100.0 + index)) for index in range(20)]
        self.assertEqual(zoom_times(frames, [], 2.0), [0.7])

    def test_steady_shot_has_no_zoom(self) -> None:
        self.assertEqual(zoom_times(steady_frames(2.0), [], 2.0), [])

    def test_scale_jump_at_cut_belongs_to_the_cut_not_to_a_zoom(self) -> None:
        frames = steady_frames(1.0) + [FaceFrame(seconds=1.0 + index / 10, face=face(eye_distance=130.0)) for index in range(10)]
        self.assertEqual(zoom_times(frames, [1.0], 2.0), [])

    def test_shot_without_enough_faces_has_no_zoom(self) -> None:
        frames = [FaceFrame(seconds=index / 10, face=None) for index in range(20)]
        self.assertEqual(zoom_times(frames, [], 2.0), [])


class EyeLineSpreadTest(unittest.TestCase):
    def test_spread_is_population_deviation_in_percent_of_height(self) -> None:
        frames = [FaceFrame(0.0, face(eye_line=500.0)), FaceFrame(0.1, face(eye_line=700.0)), FaceFrame(0.2, None)]
        self.assertAlmostEqual(eye_line_spread(frames, 1000), 10.0)

    def test_without_faces_spread_is_none(self) -> None:
        self.assertIsNone(eye_line_spread([FaceFrame(0.0, None)], 1000))


class NoveltyGapTest(unittest.TestCase):
    def test_median_gap_counts_both_ends(self) -> None:
        self.assertEqual(novelty_gap([1.0, 3.0], 4.0), 1.0)

    def test_no_event_is_the_whole_video(self) -> None:
        self.assertEqual(novelty_gap([], 5.0), 5.0)


class WordsPerSecondTest(unittest.TestCase):
    def test_counts_aligned_words_over_duration(self) -> None:
        segments = [{"words": [{"word": "oi"}, {"word": "tudo"}]}, {"words": [{"word": "bem"}]}]
        self.assertEqual(words_per_second(segments, 2.0), 1.5)


class FingerprintTest(unittest.TestCase):
    def test_reports_the_five_numbers(self) -> None:
        result = fingerprint([SceneScore(1.0, 20.0)], steady_frames(2.0), 1000, [{"words": [{"word": "oi"}]}], 2.0)
        self.assertEqual(
            result,
            {
                "cuts_per_second": 0.5,
                "zooms_per_minute": 0.0,
                "eye_line_spread": 0.0,
                "novelty_gap_seconds": 1.0,
                "words_per_second": 0.5,
            },
        )


class SummarizeTest(unittest.TestCase):
    def test_averages_each_side_and_skips_missing_values(self) -> None:
        yours = [{"cuts_per_second": 1.0, "eye_line_spread": None}, {"cuts_per_second": 2.0, "eye_line_spread": 4.0}]
        references = [{"cuts_per_second": 0.5, "eye_line_spread": 2.0}]
        self.assertEqual(
            summarize(yours, references),
            {
                "cuts_per_second": {"yours": 1.5, "references": 0.5},
                "eye_line_spread": {"yours": 4.0, "references": 2.0},
            },
        )

    def test_side_without_videos_is_none(self) -> None:
        self.assertEqual(summarize([], [{"cuts_per_second": 0.5}]), {"cuts_per_second": {"yours": None, "references": 0.5}})


if __name__ == "__main__":
    unittest.main()
