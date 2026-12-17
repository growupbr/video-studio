from dataclasses import dataclass

SAMPLE_EVERY_FRAMES = 6
BLINK_LIMIT = 0.4
JAW_OPEN_LIMIT = 0.3
MIN_GAP_SECONDS = 2.0
COVER_COUNT = 3


@dataclass(frozen=True)
class CoverSample:
    frame: int
    seconds: float
    sharpness: float
    face_area: float
    frontality: float
    blink: float
    jaw_open: float
    face_center_y: float


def frontality(nose_x: float, first_eye_x: float, second_eye_x: float) -> float:
    half_span = abs(second_eye_x - first_eye_x) / 2
    if half_span == 0:
        return 0.0
    offset = abs(nose_x - (first_eye_x + second_eye_x) / 2)
    return max(0.0, 1.0 - offset / half_span)


def is_usable(blink: float, jaw_open: float) -> bool:
    return blink <= BLINK_LIMIT and jaw_open <= JAW_OPEN_LIMIT


def cover_score(sample: CoverSample) -> float:
    return sample.sharpness * sample.face_area * sample.frontality


def pick_covers(samples: list[CoverSample], count: int) -> list[CoverSample]:
    usable = [sample for sample in samples if is_usable(sample.blink, sample.jaw_open)]
    picks: list[CoverSample] = []
    for sample in sorted(usable, key=cover_score, reverse=True):
        if all(abs(sample.seconds - pick.seconds) >= MIN_GAP_SECONDS for pick in picks):
            picks.append(sample)
        if len(picks) == count:
            break
    return picks


def sampled_frames(clips: list[dict], fps: float) -> list[int]:
    frames: set[int] = set()
    for clip in clips:
        first = round(clip["source_start"] * fps)
        last = round(clip["source_end"] * fps)
        frames.update(range(first, last, SAMPLE_EVERY_FRAMES))
    return sorted(frames)
