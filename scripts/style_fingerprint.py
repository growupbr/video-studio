import argparse
import json
import os
import sys
from pathlib import Path

import cv2
import mediapipe as mp

from check_render import probe, run_ffmpeg_tool, stream_of
from cover_pick import DETECTION_WIDTH, FIRST_EYE_CORNER, NOSE_TIP, SECOND_EYE_CORNER, open_landmarker, open_video
from style_metrics import NOVELTY_SCORE, FaceFrame, FaceGeometry, fingerprint, parse_scene_scores, summarize
from transcribe import transcribe

ROOT = Path(__file__).resolve().parent.parent
VIDEO_SUFFIXES = {".mp4", ".mov", ".m4v", ".webm"}
LABELS = {
    "cuts_per_second": "cortes por segundo",
    "zooms_per_minute": "zooms por minuto",
    "eye_line_spread": "linha dos olhos (% da altura)",
    "novelty_gap_seconds": "intervalo entre novidades (s)",
    "words_per_second": "palavras por segundo",
}


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Mede o estilo dos renders e das referências de um perfil")
    parser.add_argument("profile_dir", type=Path)
    parser.add_argument("--render", type=Path, action="append", default=[])
    parser.add_argument("--model", default="large-v3")
    parser.add_argument("--language", default="pt")
    return parser


def geometry_of(landmarks: list, width: int, height: int) -> FaceGeometry:
    first, second, nose = landmarks[FIRST_EYE_CORNER], landmarks[SECOND_EYE_CORNER], landmarks[NOSE_TIP]
    eye_distance = (((first.x - second.x) * width) ** 2 + ((first.y - second.y) * height) ** 2) ** 0.5
    return FaceGeometry(
        nose_x=nose.x * width,
        nose_y=nose.y * height,
        eye_line=(first.y + second.y) / 2 * height,
        eye_distance=eye_distance,
    )


def track_faces(video_path: Path) -> list[FaceFrame]:
    capture = open_video(video_path)
    fps = capture.get(cv2.CAP_PROP_FPS)
    frames: list[FaceFrame] = []
    with open_landmarker() as landmarker:
        index = 0
        while True:
            ok, image = capture.read()
            if not ok:
                break
            height, width = image.shape[:2]
            scale = DETECTION_WIDTH / width
            small = cv2.resize(image, (DETECTION_WIDTH, round(height * scale))) if scale < 1 else image
            frame_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(small, cv2.COLOR_BGR2RGB))
            result = landmarker.detect_for_video(frame_image, round(index * 1000 / fps))
            face = geometry_of(result.face_landmarks[0], width, height) if result.face_landmarks else None
            frames.append(FaceFrame(seconds=index / fps, face=face))
            index += 1
    capture.release()
    return frames


def scene_log(video_path: Path) -> str:
    command = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(video_path), "-an", "-vf", f"scdet=threshold={NOVELTY_SCORE}", "-f", "null", "-"]
    return run_ffmpeg_tool(command).stderr


def measure(video_path: Path, model: str, language: str) -> dict:
    probed = probe(video_path)
    duration = float(probed["format"]["duration"])
    height = int(stream_of(probed, "video")["height"])
    print(f"medindo {video_path.name} ({duration:.1f} s)")
    scores = parse_scene_scores(scene_log(video_path))
    frames = track_faces(video_path)
    segments = transcribe(video_path, model, language, [])["segments"]
    return fingerprint(scores, frames, height, segments, duration)


def cached_measure(cache: dict, key: str, video_path: Path, model: str, language: str) -> dict:
    size = video_path.stat().st_size
    entry = cache.get(key)
    if entry is not None and entry["size"] == size:
        return entry
    return {"size": size, "metrics": measure(video_path, model, language)}


def reference_files(references_dir: Path) -> list[Path]:
    if not references_dir.is_dir():
        return []
    return sorted(path for path in references_dir.iterdir() if path.suffix.lower() in VIDEO_SUFFIXES)


def render_key(render: Path) -> str:
    return os.path.relpath(render.resolve(), ROOT)


def print_table(summary: dict) -> None:
    print(f"{'métrica':<32}{'você':>8}{'referências':>14}")
    for metric, sides in summary.items():
        yours = "-" if sides["yours"] is None else f"{sides['yours']:.2f}"
        references = "-" if sides["references"] is None else f"{sides['references']:.2f}"
        print(f"{LABELS.get(metric, metric):<32}{yours:>8}{references:>14}")


def main() -> None:
    args = build_parser().parse_args()
    if not args.profile_dir.is_dir():
        sys.exit(f"perfil ausente: {args.profile_dir}")
    for render in args.render:
        if not render.is_file():
            sys.exit(f"render ausente: {render}")
    output = args.profile_dir / "analises" / "fingerprint.json"
    previous = json.loads(output.read_text()) if output.is_file() else {"references": {}, "videos": {}}
    references = {
        path.name: cached_measure(previous["references"], path.name, path, args.model, args.language)
        for path in reference_files(args.profile_dir / "referencias")
    }
    videos = dict(previous["videos"])
    for render in args.render:
        key = render_key(render)
        videos[key] = cached_measure(videos, key, render, args.model, args.language)
    summary = summarize([entry["metrics"] for entry in videos.values()], [entry["metrics"] for entry in references.values()])
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"references": references, "videos": videos, "summary": summary}, ensure_ascii=False, indent=2))
    print_table(summary)
    print(f"gravado {output}")


if __name__ == "__main__":
    main()
