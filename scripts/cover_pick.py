import argparse
import json
import sys
from dataclasses import asdict
from pathlib import Path

import cv2
import mediapipe as mp

from cover_score import COVER_COUNT, CoverSample, cover_score, frontality, pick_covers, sampled_frames

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "face_landmarker.task"
DETECTION_WIDTH = 720
SHARPNESS_SIDE = 256
NOSE_TIP = 1
FIRST_EYE_CORNER = 33
SECOND_EYE_CORNER = 263


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Escolhe os quadros candidatos à capa dentro do corte aprovado")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--cuts", required=True, help="cuts_vNN.json aprovado, relativo à _CLAUDE")
    parser.add_argument("--version", type=int, default=1)
    return parser


def open_landmarker() -> mp.tasks.vision.FaceLandmarker:
    if not MODEL_PATH.is_file():
        sys.exit(f"modelo ausente: {MODEL_PATH} (rode scripts/check-environment.sh)")
    options = mp.tasks.vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(MODEL_PATH)),
        running_mode=mp.tasks.vision.RunningMode.VIDEO,
        num_faces=1,
        output_face_blendshapes=True,
    )
    return mp.tasks.vision.FaceLandmarker.create_from_options(options)


def face_box(landmarks: list, width: int, height: int) -> tuple[int, int, int, int]:
    xs = [point.x for point in landmarks]
    ys = [point.y for point in landmarks]
    left = max(0, int(min(xs) * width))
    top = max(0, int(min(ys) * height))
    right = min(width, int(max(xs) * width))
    bottom = min(height, int(max(ys) * height))
    return left, top, right, bottom


def sharpness_of(image, box: tuple[int, int, int, int]) -> float:
    left, top, right, bottom = box
    if right - left < 2 or bottom - top < 2:
        return 0.0
    face = cv2.resize(image[top:bottom, left:right], (SHARPNESS_SIDE, SHARPNESS_SIDE), interpolation=cv2.INTER_AREA)
    return float(cv2.Laplacian(cv2.cvtColor(face, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var())


def measure(landmarker, image, frame: int, fps: float) -> CoverSample | None:
    height, width = image.shape[:2]
    small = cv2.resize(image, (DETECTION_WIDTH, round(height * DETECTION_WIDTH / width)), interpolation=cv2.INTER_AREA)
    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(small, cv2.COLOR_BGR2RGB))
    result = landmarker.detect_for_video(mp_image, round(frame * 1000 / fps))
    if not result.face_landmarks or not result.face_blendshapes:
        return None
    landmarks = result.face_landmarks[0]
    shapes = {category.category_name: category.score for category in result.face_blendshapes[0]}
    left, top, right, bottom = face_box(landmarks, width, height)
    return CoverSample(
        frame=frame,
        seconds=round(frame / fps, 3),
        sharpness=round(sharpness_of(image, (left, top, right, bottom)), 2),
        face_area=round((right - left) * (bottom - top) / (width * height), 4),
        frontality=round(frontality(landmarks[NOSE_TIP].x, landmarks[FIRST_EYE_CORNER].x, landmarks[SECOND_EYE_CORNER].x), 3),
        blink=round(max(shapes["eyeBlinkLeft"], shapes["eyeBlinkRight"]), 3),
        jaw_open=round(shapes["jawOpen"], 3),
        face_center_y=round((top + bottom) / 2 / height, 4),
    )


def open_video(video_path: Path) -> cv2.VideoCapture:
    capture = cv2.VideoCapture(str(video_path))
    if not capture.isOpened():
        sys.exit(f"não abriu: {video_path}")
    return capture


def collect_samples(video_path: Path, clips: list[dict]) -> tuple[float, list[CoverSample]]:
    capture = open_video(video_path)
    fps = capture.get(cv2.CAP_PROP_FPS)
    pending = set(sampled_frames(clips, fps))
    samples: list[CoverSample] = []
    frame_index = 0
    with open_landmarker() as landmarker:
        while pending and capture.grab():
            if frame_index in pending:
                _, image = capture.retrieve()
                sample = measure(landmarker, image, frame_index, fps)
                if sample is not None:
                    samples.append(sample)
                pending.discard(frame_index)
            frame_index += 1
    capture.release()
    return fps, samples


def save_frames(video_path: Path, targets: dict[int, Path]) -> None:
    capture = open_video(video_path)
    pending = dict(targets)
    frame_index = 0
    while pending and capture.grab():
        if frame_index in pending:
            _, image = capture.retrieve()
            cv2.imwrite(str(pending.pop(frame_index)), image)
        frame_index += 1
    capture.release()


def main() -> None:
    args = build_parser().parse_args()
    suffix = f"v{args.version:02d}"
    out_path = args.claude_dir / "analysis" / f"cover_{suffix}.json"
    if out_path.exists():
        sys.exit(f"{out_path} já existe: peça uma versão nova")
    cuts = json.loads((args.claude_dir / args.cuts).read_text())
    video_path = args.claude_dir / cuts["video"]
    fps, samples = collect_samples(video_path, cuts["clips"])
    picks = pick_covers(samples, COVER_COUNT)
    if not picks:
        sys.exit("nenhum quadro com rosto, olhos abertos e boca fechada no corte")
    (args.claude_dir / "covers").mkdir(parents=True, exist_ok=True)
    covers = [
        {"rank": rank, "score": round(cover_score(pick), 2), "image": f"covers/frame_{rank}_{suffix}.png", **asdict(pick)}
        for rank, pick in enumerate(picks, start=1)
    ]
    save_frames(video_path, {cover["frame"]: args.claude_dir / cover["image"] for cover in covers})
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"video": cuts["video"], "cuts": args.cuts, "fps": fps, "sampled": len(samples), "covers": covers}, indent=2))
    for cover in covers:
        print(f"{cover['rank']}. {cover['seconds']:.2f} s  nota {cover['score']}  {cover['image']}")


if __name__ == "__main__":
    main()
