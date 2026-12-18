import argparse
import json
import statistics
import sys
from dataclasses import dataclass
from pathlib import Path

CLOSE_SCALES = [1.3, 1.25, 1.35]
PUSH_AMOUNTS = [0.03, 0.02, 0.04, 0.05]
RECEDE_AMOUNT = -0.03
RECEDE_EVERY = 5
EMPHASIS_PUSH = 0.08
EMPHASIS_MIN_FRAMES = 72
PUNCH_SCALES = [1.1, 1.08, 1.12]
PUNCH_SETTLE_FRAMES = 7
PUNCH_RESIDUE = 0.35
PUNCH_MIN_GAP = 48
CLOSE_EYES_Y = 0.35
CARD_EYES_Y = 0.28
MIN_CUT_CHANGE = 0.05
FRAMING_MIN_HOLD = 40
PUNCH_CUT_CLEARANCE = 8


@dataclass
class Clip:
    clip_id: str
    out_start: int
    out_end: int
    source_start: int
    source_end: int


@dataclass
class Face:
    center_x: float
    center_y: float
    eyes_y: float


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Plano de câmera por quadro a partir dos cortes, do motion e do rosto")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--cuts", required=True)
    parser.add_argument("--motion", required=True)
    parser.add_argument("--faces", default="analysis/faces_v01.json")
    parser.add_argument("--out", required=True)
    return parser


def read_json(path: Path) -> dict:
    if not path.is_file():
        sys.exit(f"arquivo ausente: {path}")
    return json.loads(path.read_text())


def build_clips(cuts: dict) -> list[Clip]:
    clips = []
    cursor = 0
    for raw in cuts["clips"]:
        length = raw["end_frame"] - raw["start_frame"]
        clips.append(Clip(raw["id"], cursor, cursor + length, raw["start_frame"], raw["end_frame"]))
        cursor += length
    return clips


def face_for(samples: list[dict], start: int, end: int, fallback: Face) -> Face:
    found = [sample["face"] for sample in samples if start <= sample["frame"] < end and sample["face"]]
    if not found:
        return fallback
    return Face(
        statistics.median(face["center_x"] for face in found),
        statistics.median(face["center_y"] for face in found),
        statistics.median(face["eyes_y"] for face in found),
    )


def overall_face(samples: list[dict]) -> Face:
    found = [sample["face"] for sample in samples if sample["face"]]
    if not found:
        sys.exit("nenhum rosto no cache: confira o vídeo ou o modelo")
    return Face(
        statistics.median(face["center_x"] for face in found),
        statistics.median(face["center_y"] for face in found),
        statistics.median(face["eyes_y"] for face in found),
    )


def overlaps(clip: Clip, item: dict) -> bool:
    return clip.out_start < item["end_frame"] and item["start_frame"] < clip.out_end


def punch_frames(motion: dict) -> list[int]:
    hidden = [item for item in motion["items"] if item["hides_captions"]]
    frames = []
    previous_weighted = False
    for block in motion["captions"]:
        for word in block["words"]:
            weighted = word["keyword"] or word.get("emphasis", False)
            starts_group = weighted and not previous_weighted
            previous_weighted = weighted
            if not starts_group:
                continue
            frame = word["start_frame"]
            if any(item["start_frame"] <= frame < item["end_frame"] for item in hidden):
                continue
            if frames and frame - frames[-1] < PUNCH_MIN_GAP:
                continue
            frames.append(frame)
    return frames


def ease_out_quad(progress: float) -> float:
    return 1 - (1 - progress) ** 2


def clamp_offset(offset: float, scale: float) -> float:
    limit = (scale - 1) / 2
    return max(-limit, min(limit, offset))


def base_offsets(face: Face, scale: float, eyes_target: float) -> tuple[float, float]:
    if scale <= 1:
        return 0.0, 0.0
    offset_x = clamp_offset((0.5 - face.center_x) * scale, scale)
    offset_y = clamp_offset(eyes_target - 0.5 - (face.eyes_y - 0.5) * scale, scale)
    return offset_x, offset_y


def zoom_around(face: Face, base_scale: float, offset: tuple[float, float], multiplier: float) -> dict:
    anchor_x = 0.5 + (face.center_x - 0.5) * base_scale + offset[0]
    anchor_y = 0.5 + (face.center_y - 0.5) * base_scale + offset[1]
    scale = max(1.0, base_scale * multiplier)
    offset_x = (0.5 + offset[0] - anchor_x) * multiplier + anchor_x - 0.5
    offset_y = (0.5 + offset[1] - anchor_y) * multiplier + anchor_y - 0.5
    return {"scale": round(scale, 4), "x": round(clamp_offset(offset_x, scale), 4), "y": round(clamp_offset(offset_y, scale), 4)}


def punch_multiplier(frame: int, punch_start: int, punch_scale: float) -> float:
    elapsed = frame - punch_start
    peak = punch_scale - 1
    residue = peak * PUNCH_RESIDUE
    if elapsed >= PUNCH_SETTLE_FRAMES:
        return 1 + residue
    return 1 + peak - (peak - residue) * ease_out_quad(elapsed / PUNCH_SETTLE_FRAMES)


def card_starts_soon(clip: Clip, cards: list[dict]) -> bool:
    return any(clip.out_start < card["start_frame"] < clip.out_start + FRAMING_MIN_HOLD for card in cards)


def choose_framing(index: int, clip: Clip, under_card: bool, cards: list[dict], previous_base_scale: float, last_change_frame: int) -> str:
    if index == 0:
        return "close" if under_card else "open"
    previous_closed = previous_base_scale > 1
    if under_card:
        return "hold" if previous_closed else "close"
    if clip.out_start - last_change_frame < FRAMING_MIN_HOLD:
        return "hold"
    if not previous_closed:
        return "close"
    return "hold" if card_starts_soon(clip, cards) else "open"


def first_punch(punches: list[int], clip: Clip, framing: str, index: int) -> int | None:
    clearance = 0 if framing == "hold" or index == 0 else PUNCH_CUT_CLEARANCE
    for frame in punches:
        if clip.out_start + clearance <= frame < clip.out_end:
            return frame
    return None


def plan(clips: list[Clip], motion: dict, samples: list[dict]) -> dict:
    fallback = overall_face(samples)
    cards = [item for item in motion["items"] if item["kind"] == "cta_card"]
    punches = punch_frames(motion)
    frames: list[dict] = []
    moves: list[dict] = []
    warnings: list[str] = []
    sound_events: list[dict] = []
    previous_end_scale: float | None = None
    base_scale = 1.0
    last_change_frame = 0
    close_count = 0
    punch_count = 0

    for index, clip in enumerate(clips):
        face = face_for(samples, clip.source_start, clip.source_end, fallback)
        under_card = any(overlaps(clip, card) for card in cards)
        framing = choose_framing(index, clip, under_card, cards, base_scale, last_change_frame)
        if framing != "hold":
            last_change_frame = clip.out_start
            base_scale = CLOSE_SCALES[close_count % len(CLOSE_SCALES)] if framing == "close" else 1.0
            close_count += 1 if framing == "close" else 0
        eyes_target = CARD_EYES_Y if under_card else CLOSE_EYES_Y
        offset = base_offsets(face, base_scale, eyes_target)
        length = clip.out_end - clip.out_start
        if length >= EMPHASIS_MIN_FRAMES:
            push = EMPHASIS_PUSH
        elif index % RECEDE_EVERY == RECEDE_EVERY - 1 and base_scale > 1:
            push = RECEDE_AMOUNT
        else:
            push = PUSH_AMOUNTS[index % len(PUSH_AMOUNTS)]
        punch_start = first_punch(punches, clip, framing, index)
        move_id = f"cam{len(moves) + 1:02d}"
        moves.append({
            "id": move_id, "kind": framing, "clip": clip.clip_id,
            "start_frame": clip.out_start, "end_frame": clip.out_end,
            "scale_from": base_scale, "push": push, "curve": "linear",
        })
        punch_scale = 1.0
        if punch_start is not None:
            punch_scale = PUNCH_SCALES[punch_count % len(PUNCH_SCALES)]
            punch_count += 1
            moves.append({
                "id": f"cam{len(moves) + 1:02d}", "kind": "punch", "clip": clip.clip_id,
                "start_frame": punch_start, "end_frame": min(clip.out_end, punch_start + PUNCH_SETTLE_FRAMES),
                "scale_from": punch_scale, "push": 0, "curve": "power2.out",
            })
            sound_events.append({"frame": punch_start, "kind": "punch", "strength": round(punch_scale - 1, 3)})
        for frame in range(clip.out_start, clip.out_end):
            progress = (frame - clip.out_start) / max(1, length - 1)
            multiplier = 1 + push * progress
            if punch_start is not None and frame >= punch_start:
                multiplier *= punch_multiplier(frame, punch_start, punch_scale)
            frames.append(zoom_around(face, base_scale, offset, multiplier))
        start_scale = frames[clip.out_start]["scale"]
        if previous_end_scale is not None:
            change = abs(start_scale - previous_end_scale) / previous_end_scale
            if framing != "hold" and change < MIN_CUT_CHANGE:
                warnings.append(f"{move_id} ({clip.clip_id}): mudança de plano de {change:.1%} no corte")
            sound_events.append({"frame": clip.out_start, "kind": "cut", "strength": round(change, 3)})
        previous_end_scale = frames[-1]["scale"]

    return {"frames": frames, "moves": moves, "warnings": warnings, "sound_events": sound_events}


def main() -> None:
    args = build_parser().parse_args()
    out_path = args.claude_dir / args.out
    if out_path.exists():
        sys.exit(f"{out_path} já existe: gere uma versão nova")
    cuts = read_json(args.claude_dir / args.cuts)
    motion = read_json(args.claude_dir / args.motion)
    faces = read_json(args.claude_dir / args.faces)
    if motion["cuts"] != args.cuts:
        sys.exit(f"o motion aponta para {motion['cuts']}, não para {args.cuts}")
    clips = build_clips(cuts)
    result = plan(clips, motion, faces["samples"])
    if len(result["frames"]) != cuts["duration_frames"]:
        sys.exit(f"o plano tem {len(result['frames'])} quadros, os cortes têm {cuts['duration_frames']}")
    payload = {"cuts": args.cuts, "motion": args.motion, "fps": cuts["fps"], "duration_frames": cuts["duration_frames"], **result}
    out_path.write_text(json.dumps(payload))
    punches = sum(1 for move in result["moves"] if move["kind"] == "punch")
    holds = sum(1 for move in result["moves"] if move["kind"] == "hold")
    print(f"{out_path.name}: {len(result['moves'])} movimentos, {holds} cortes sem troca de plano, {punches} punches, {len(result['warnings'])} avisos")
    for warning in result["warnings"]:
        print(f"  aviso: {warning}")


if __name__ == "__main__":
    main()
