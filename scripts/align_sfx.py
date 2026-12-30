import argparse
import json
import sys
from collections.abc import Callable
from pathlib import Path

from sfx_peaks import peak_seconds
from sound_events import collect_events, read_json

UNTARGETED_KINDS = {"cut"}


def nearest_visual_event(frame: int, events: list[dict], tolerance: int) -> dict | None:
    candidates = [
        event for event in events if event["kind"] not in UNTARGETED_KINDS and abs(event["frame"] - frame) <= tolerance
    ]
    if not candidates:
        return None
    return min(candidates, key=lambda event: (abs(event["frame"] - frame), event["frame"]))


def align_effects(
    effects: list[dict], events: list[dict], tolerance: int, peak_frames_of: Callable[[str], int]
) -> tuple[list[dict], list[str]]:
    aligned: list[dict] = []
    unmatched: list[str] = []
    for effect in effects:
        target = nearest_visual_event(effect["anchor_frame"], events, tolerance)
        updated = {key: value for key, value in effect.items() if key != "event"}
        if target is None:
            unmatched.append(f"{effect['id']} quadro {effect['anchor_frame']}: nenhum evento visual a até {tolerance} quadros ({effect['reason']})")
        else:
            updated["anchor_frame"] = target["frame"]
            updated["event"] = f"{target['id']} {target['kind']} {target['source']}"
        updated["start_frame"] = max(0, updated["anchor_frame"] - peak_frames_of(effect["src"]))
        aligned.append(updated)
    return aligned, unmatched


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Prende cada sfx ao evento visual mais próximo e adianta o início pelo pico do som.")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--sound", required=True, help="sound_vNN.json com os sfx já escolhidos")
    parser.add_argument("--motion", required=True)
    parser.add_argument("--camera", required=True)
    parser.add_argument("--tolerance", type=int, required=True, help="distância máxima, em quadros do plano, entre o sfx e o evento")
    parser.add_argument("--out", required=True)
    return parser


def main() -> None:
    args = build_parser().parse_args()
    out_path = args.claude_dir / args.out
    if out_path.exists():
        sys.exit(f"{out_path} já existe: gere uma versão nova")
    sound = read_json(args.claude_dir / args.sound)
    cuts = read_json(args.claude_dir / sound["cuts"])
    motion = read_json(args.claude_dir / args.motion)
    camera = read_json(args.claude_dir / args.camera)
    for name, plan in (("motion", motion), ("camera", camera)):
        if plan["cuts"] != sound["cuts"]:
            sys.exit(f"o {name} aponta para {plan['cuts']}, não para {sound['cuts']}")
    events = collect_events(cuts, motion, camera)
    aligned, unmatched = align_effects(
        sound["sfx"], events, args.tolerance, lambda src: round(peak_seconds(args.claude_dir / src) * cuts["fps"])
    )
    out_path.write_text(json.dumps({**sound, "sfx": aligned}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for effect in aligned:
        print(f"{effect['id']} pico no quadro {effect['anchor_frame']:4d}, início {effect['start_frame']:4d} · {effect.get('event', 'sem evento')}")
    for line in unmatched:
        print(f"aviso: {line}")


if __name__ == "__main__":
    main()
