import re
from dataclasses import dataclass
from statistics import mean, median, pstdev

CUT_SCORE = 8.0
NOVELTY_SCORE = 4.0
JUMP_DISPLACEMENT = 0.15
JUMP_SCALE = 0.04
CUT_MERGE_SECONDS = 0.25
NOVELTY_MERGE_SECONDS = 0.5
ZOOM_LIMIT = 0.04
ZOOM_WINDOW = 3
SCENE_PATTERN = re.compile(r"lavfi\.scd\.score: ([0-9.]+), lavfi\.scd\.time: ([0-9.]+)")


@dataclass(frozen=True)
class SceneScore:
    seconds: float
    score: float


@dataclass(frozen=True)
class FaceGeometry:
    nose_x: float
    nose_y: float
    eye_line: float
    eye_distance: float


@dataclass(frozen=True)
class FaceFrame:
    seconds: float
    face: FaceGeometry | None


def parse_scene_scores(log: str) -> list[SceneScore]:
    return [SceneScore(float(seconds), float(score)) for score, seconds in SCENE_PATTERN.findall(log)]


def is_jump(previous: FaceGeometry | None, current: FaceGeometry | None) -> bool:
    if previous is None or current is None:
        return (previous is None) != (current is None)
    displacement = ((current.nose_x - previous.nose_x) ** 2 + (current.nose_y - previous.nose_y) ** 2) ** 0.5
    scale = abs(current.eye_distance / previous.eye_distance - 1)
    return displacement / previous.eye_distance >= JUMP_DISPLACEMENT or scale >= JUMP_SCALE


def merge_close(times: list[float], gap: float) -> list[float]:
    merged: list[float] = []
    for moment in sorted(times):
        if not merged or moment - merged[-1] >= gap:
            merged.append(moment)
    return merged


def face_jumps(frames: list[FaceFrame]) -> list[float]:
    return [current.seconds for previous, current in zip(frames, frames[1:]) if is_jump(previous.face, current.face)]


def cut_times(scores: list[SceneScore], frames: list[FaceFrame]) -> list[float]:
    scene_cuts = [score.seconds for score in scores if score.score >= CUT_SCORE]
    return merge_close(scene_cuts + face_jumps(frames), CUT_MERGE_SECONDS)


def shots(cuts: list[float], duration: float) -> list[tuple[float, float]]:
    bounds = [0.0, *cuts, duration]
    return list(zip(bounds, bounds[1:]))


def shot_zoom_time(frames: list[FaceFrame]) -> float | None:
    measured = [(frame.seconds, frame.face.eye_distance) for frame in frames if frame.face is not None]
    if len(measured) <= ZOOM_WINDOW:
        return None
    baseline = median(distance for _, distance in measured[:ZOOM_WINDOW])
    for index in range(ZOOM_WINDOW, len(measured)):
        window = [distance for _, distance in measured[index - ZOOM_WINDOW + 1 : index + 1]]
        if abs(median(window) / baseline - 1) >= ZOOM_LIMIT:
            return measured[index][0]
    return None


def zoom_times(frames: list[FaceFrame], cuts: list[float], duration: float) -> list[float]:
    found: list[float] = []
    for start, end in shots(cuts, duration):
        moment = shot_zoom_time([frame for frame in frames if start <= frame.seconds < end])
        if moment is not None:
            found.append(moment)
    return found


def eye_line_spread(frames: list[FaceFrame], height: int) -> float | None:
    lines = [frame.face.eye_line for frame in frames if frame.face is not None]
    if not lines:
        return None
    return pstdev(lines) / height * 100


def novelty_gap(events: list[float], duration: float) -> float:
    bounds = [0.0, *events, duration]
    return median(end - start for start, end in zip(bounds, bounds[1:]))


def words_per_second(segments: list[dict], duration: float) -> float:
    return sum(len(segment["words"]) for segment in segments) / duration


def rounded(value: float | None) -> float | None:
    return None if value is None else round(value, 2)


def fingerprint(scores: list[SceneScore], frames: list[FaceFrame], height: int, segments: list[dict], duration: float) -> dict:
    cuts = cut_times(scores, frames)
    zooms = zoom_times(frames, cuts, duration)
    novelty_scenes = [score.seconds for score in scores if score.score >= NOVELTY_SCORE]
    novelties = merge_close(cuts + zooms + novelty_scenes, NOVELTY_MERGE_SECONDS)
    return {
        "cuts_per_second": rounded(len(cuts) / duration),
        "zooms_per_minute": rounded(len(zooms) / duration * 60),
        "eye_line_spread": rounded(eye_line_spread(frames, height)),
        "novelty_gap_seconds": rounded(novelty_gap(novelties, duration)),
        "words_per_second": rounded(words_per_second(segments, duration)),
    }


def side_mean(measures: list[dict], metric: str) -> float | None:
    values = [measure[metric] for measure in measures if measure.get(metric) is not None]
    return rounded(mean(values)) if values else None


def summarize(yours: list[dict], references: list[dict]) -> dict:
    metrics = list(dict.fromkeys(metric for measure in yours + references for metric in measure))
    return {metric: {"yours": side_mean(yours, metric), "references": side_mean(references, metric)} for metric in metrics}
