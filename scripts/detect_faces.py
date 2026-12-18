import argparse
import json
import sys
from pathlib import Path

import cv2

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "face_detection_yunet_2023mar.onnx"
DETECTION_WIDTH = 360
SCORE_THRESHOLD = 0.7


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Detecta o rosto no intermediário e grava o cache em analysis/")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--video", required=True, help="caminho relativo à _CLAUDE")
    parser.add_argument("--out", default="analysis/faces_v01.json")
    parser.add_argument("--every", type=int, default=6, help="amostra a cada N quadros")
    return parser


def open_detector(width: int, height: int) -> cv2.FaceDetectorYN:
    if not MODEL_PATH.is_file():
        sys.exit(f"modelo ausente: {MODEL_PATH} (face_detection_yunet_2023mar.onnx do opencv_zoo)")
    return cv2.FaceDetectorYN.create(str(MODEL_PATH), "", (width, height), SCORE_THRESHOLD)


def best_face(detector: cv2.FaceDetectorYN, image, width: int, height: int) -> dict | None:
    _, faces = detector.detect(image)
    if faces is None or len(faces) == 0:
        return None
    face = max(faces, key=lambda candidate: candidate[2] * candidate[3])
    box_x, box_y, box_width, box_height = (float(value) for value in face[0:4])
    right_eye = (float(face[4]) / width, float(face[5]) / height)
    left_eye = (float(face[6]) / width, float(face[7]) / height)
    return {
        "center_x": round((box_x + box_width / 2) / width, 4),
        "center_y": round((box_y + box_height / 2) / height, 4),
        "width": round(box_width / width, 4),
        "height": round(box_height / height, 4),
        "eyes_y": round((right_eye[1] + left_eye[1]) / 2, 4),
        "score": round(float(face[14]), 3),
    }


def sample_faces(video_path: Path, every: int) -> tuple[float, list[dict]]:
    capture = cv2.VideoCapture(str(video_path))
    if not capture.isOpened():
        sys.exit(f"não abriu: {video_path}")
    fps = capture.get(cv2.CAP_PROP_FPS)
    source_width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
    source_height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
    width = DETECTION_WIDTH
    height = round(source_height * DETECTION_WIDTH / source_width)
    detector = open_detector(width, height)
    samples = []
    frame_index = 0
    while capture.grab():
        if frame_index % every == 0:
            _, image = capture.retrieve()
            face = best_face(detector, cv2.resize(image, (width, height), interpolation=cv2.INTER_AREA), width, height)
            samples.append({"frame": frame_index, "face": face})
        frame_index += 1
    capture.release()
    return fps, samples


def main() -> None:
    args = build_parser().parse_args()
    out_path = args.claude_dir / args.out
    if out_path.exists():
        sys.exit(f"{out_path} já existe: o cache vale, ou peça uma versão nova")
    fps, samples = sample_faces(args.claude_dir / args.video, args.every)
    found = sum(1 for sample in samples if sample["face"] is not None)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"video": args.video, "fps": fps, "every": args.every, "samples": samples}))
    print(f"{out_path.name}: {found}/{len(samples)} amostras com rosto")


if __name__ == "__main__":
    main()
