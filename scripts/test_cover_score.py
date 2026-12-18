import unittest

from cover_score import (
    BLINK_LIMIT,
    JAW_OPEN_LIMIT,
    MIN_GAP_SECONDS,
    SAMPLE_EVERY_FRAMES,
    CoverSample,
    cover_score,
    frontality,
    is_usable,
    pick_covers,
    sampled_frames,
)


def sample_at(seconds: float, sharpness: float = 100.0, face_area: float = 0.1, facing: float = 1.0) -> CoverSample:
    return CoverSample(
        frame=round(seconds * 24),
        seconds=seconds,
        sharpness=sharpness,
        face_area=face_area,
        frontality=facing,
        blink=0.0,
        jaw_open=0.0,
        face_center_y=0.4,
    )


class FrontalityTest(unittest.TestCase):
    def test_a_nose_between_the_eyes_is_fully_frontal(self) -> None:
        self.assertEqual(frontality(0.5, 0.4, 0.6), 1.0)

    def test_a_nose_over_one_eye_is_not_frontal(self) -> None:
        self.assertEqual(frontality(0.6, 0.4, 0.6), 0.0)

    def test_a_half_turned_head_scores_half(self) -> None:
        self.assertAlmostEqual(frontality(0.55, 0.4, 0.6), 0.5)

    def test_eyes_in_mirrored_order_measure_the_same(self) -> None:
        self.assertAlmostEqual(frontality(0.55, 0.6, 0.4), 0.5)

    def test_eyes_on_the_same_point_are_not_frontal(self) -> None:
        self.assertEqual(frontality(0.5, 0.5, 0.5), 0.0)


class UsableTest(unittest.TestCase):
    def test_open_eyes_and_closed_mouth_are_usable(self) -> None:
        self.assertTrue(is_usable(blink=0.1, jaw_open=0.1))

    def test_a_blink_over_the_limit_is_discarded(self) -> None:
        self.assertFalse(is_usable(blink=BLINK_LIMIT + 0.01, jaw_open=0.0))

    def test_an_open_jaw_over_the_limit_is_discarded(self) -> None:
        self.assertFalse(is_usable(blink=0.0, jaw_open=JAW_OPEN_LIMIT + 0.01))

    def test_values_on_the_limit_are_usable(self) -> None:
        self.assertTrue(is_usable(blink=BLINK_LIMIT, jaw_open=JAW_OPEN_LIMIT))


class ScoreTest(unittest.TestCase):
    def test_the_score_multiplies_sharpness_size_and_frontality(self) -> None:
        self.assertAlmostEqual(cover_score(sample_at(1.0, sharpness=200.0, face_area=0.05, facing=0.5)), 5.0)


class PickCoversTest(unittest.TestCase):
    def test_the_best_three_come_first_by_score(self) -> None:
        samples = [sample_at(0.0, sharpness=10), sample_at(3.0, sharpness=40), sample_at(6.0, sharpness=30), sample_at(9.0, sharpness=20)]
        self.assertEqual([pick.seconds for pick in pick_covers(samples, 3)], [3.0, 6.0, 9.0])

    def test_a_pick_too_close_to_a_better_one_is_skipped(self) -> None:
        samples = [sample_at(1.0, sharpness=50), sample_at(1.0 + MIN_GAP_SECONDS / 2, sharpness=45), sample_at(5.0, sharpness=10)]
        self.assertEqual([pick.seconds for pick in pick_covers(samples, 2)], [1.0, 5.0])

    def test_a_pick_exactly_at_the_gap_is_kept(self) -> None:
        samples = [sample_at(1.0, sharpness=50), sample_at(1.0 + MIN_GAP_SECONDS, sharpness=45)]
        self.assertEqual(len(pick_covers(samples, 3)), 2)

    def test_unusable_samples_never_become_covers(self) -> None:
        blinking = CoverSample(frame=0, seconds=0.0, sharpness=999.0, face_area=1.0, frontality=1.0, blink=0.9, jaw_open=0.0, face_center_y=0.4)
        self.assertEqual(pick_covers([blinking, sample_at(4.0)], 3), [sample_at(4.0)])

    def test_no_samples_give_no_covers(self) -> None:
        self.assertEqual(pick_covers([], 3), [])


class SampledFramesTest(unittest.TestCase):
    def test_frames_are_taken_every_step_inside_each_clip(self) -> None:
        clips = [{"source_start": 0.0, "source_end": 1.0}, {"source_start": 2.0, "source_end": 2.5}]
        frames = sampled_frames(clips, fps=24.0)
        self.assertEqual(frames, [0, 6, 12, 18, 48, 54])
        self.assertTrue(all(later - earlier >= SAMPLE_EVERY_FRAMES for earlier, later in zip(frames, frames[1:])))

    def test_overlapping_clips_do_not_repeat_frames(self) -> None:
        clips = [{"source_start": 0.0, "source_end": 1.0}, {"source_start": 0.5, "source_end": 1.0}]
        self.assertEqual(sampled_frames(clips, fps=24.0), [0, 6, 12, 18])


if __name__ == "__main__":
    unittest.main()
