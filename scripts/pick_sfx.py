import argparse
import json
import shutil
import sys
from collections.abc import Callable
from pathlib import Path

from sfx_peaks import peak_seconds

ASSET_FOLDER = Path("assets") / "sfx"


def read_json(path: Path) -> dict:
    if not path.is_file():
        sys.exit(f"não existe: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def validate_rules(rules: dict, library: Path) -> None:
    refused = set(rules["refused"])
    for name, function in rules["functions"].items():
        if not function["pool"]:
            sys.exit(f"a função {name} não tem nenhum som")
        for sound in function["pool"]:
            if sound in refused:
                sys.exit(f"a função {name} lista um som recusado: {sound}")
            if not (library / sound).is_file():
                sys.exit(f"a função {name} aponta para um som que não existe: {library / sound}")


def parse_cue(text: str) -> dict:
    parts = text.split(":", 2)
    if len(parts) != 3 or not parts[0].isdigit():
        sys.exit(f"deixa inválida '{text}': use QUADRO:FUNÇÃO:MOTIVO, ex.: 120:impact:Pronto.")
    return {"frame": int(parts[0]), "function": parts[1], "reason": parts[2]}


def event_cues(events: list[dict], rules: dict) -> list[dict]:
    function_of = {kind: name for name, function in rules["functions"].items() for kind in function["events"]}
    return [
        {"frame": event["frame"], "function": function_of[event["kind"]], "reason": f"{event['kind']} {event['source']}"}
        for event in events
        if event["kind"] in function_of
    ]


def broll_cues(broll: dict) -> list[dict]:
    return [{"frame": item["start_frame"], "function": "broll_in", "reason": f"entrada do {item['id']}"} for item in broll["items"]]


def assign_sounds(cues: list[dict], rules: dict, gap_frames: int, peak_frames_of: Callable[[str], int]) -> tuple[list[dict], list[str]]:
    last_used: dict[str, int] = {}
    taken_frames: set[int] = set()
    chosen: list[dict] = []
    skipped: list[str] = []
    for cue in sorted(cues, key=lambda entry: entry["frame"]):
        if cue["function"] not in rules["functions"]:
            sys.exit(f"função desconhecida no perfil: {cue['function']}")
        if cue["frame"] in taken_frames:
            skipped.append(f"quadro {cue['frame']}: já tem som ({cue['reason']})")
            continue
        function = rules["functions"][cue["function"]]
        free = [
            sound
            for sound in function["pool"]
            if function["repeat_ok"] or sound not in last_used or cue["frame"] - last_used[sound] >= gap_frames
        ]
        if not free:
            skipped.append(f"quadro {cue['frame']}: todos os sons de {cue['function']} tocaram há menos de {gap_frames} quadros")
            continue
        sound = free[0]
        last_used[sound] = cue["frame"]
        taken_frames.add(cue["frame"])
        chosen.append({
            "id": f"sfx{len(chosen) + 1:02d}",
            "src": (ASSET_FOLDER / Path(sound).name).as_posix(),
            "anchor_frame": cue["frame"],
            "start_frame": max(0, cue["frame"] - peak_frames_of(sound)),
            "gain_db": float(function["gain_db"]),
            "library": sound,
            "reason": cue["reason"],
        })
    return chosen, skipped


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Escolhe os sfx por função, pelas regras do perfil, e grava um sound_vNN.json novo.")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--sound", required=True, help="sound_vNN.json com os eventos, ex.: o que o sound_events.py gerou")
    parser.add_argument("--profile", required=True, type=Path, help="pasta do perfil, ex.: perfis/<perfil>")
    parser.add_argument("--out", required=True)
    parser.add_argument("--broll", help="broll_vNN.json: cada entrada de B-roll ganha a função broll_in")
    parser.add_argument("--speed", type=float, default=1.0, help="a velocidade do render; o intervalo sem repetir conta em segundos de tela")
    parser.add_argument("--cue", action="append", default=[], help="deixa manual QUADRO:FUNÇÃO:MOTIVO, repetível")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    out_path = args.claude_dir / args.out
    if out_path.exists():
        sys.exit(f"já existe, gere uma versão nova: {out_path}")
    library = args.profile / "sfx"
    rules = read_json(args.profile / "sfx-rules.json")
    validate_rules(rules, library)
    sound = read_json(args.claude_dir / args.sound)
    fps = read_json(args.claude_dir / sound["cuts"])["fps"]
    cues = event_cues(sound["events"], rules) + [parse_cue(text) for text in args.cue]
    if args.broll:
        cues += broll_cues(read_json(args.claude_dir / args.broll))
    chosen, skipped = assign_sounds(
        cues, rules, round(rules["repeat_gap_seconds"] * fps * args.speed), lambda name: round(peak_seconds(library / name) * fps)
    )
    (args.claude_dir / ASSET_FOLDER).mkdir(parents=True, exist_ok=True)
    for effect in chosen:
        target = args.claude_dir / effect["src"]
        if not target.exists():
            shutil.copy2(library / effect["library"], target)
    out_path.write_text(json.dumps({**sound, "sfx": chosen}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for effect in chosen:
        print(f"{effect['id']} quadro {effect['anchor_frame']:4d} {effect['gain_db']:+.0f} dB {effect['library']} · {effect['reason']}")
    for line in skipped:
        print(f"pulado: {line}")


if __name__ == "__main__":
    main()
