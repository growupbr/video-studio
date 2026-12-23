import argparse
import hashlib
import json
import sys
from pathlib import Path

from check_render import run_ffmpeg_tool

CRITERIA = ("hook", "phone_readability", "motion_quality", "variety", "composition", "brand_fidelity", "sound_sync")
SLOP_CHECKS = (
    "everything_fades_in",
    "centered_title_over_gradient",
    "corner_label",
    "blurry_or_overlapping_text",
    "linear_slide",
    "dead_beat",
)
MINIMUM_ROUNDS = 3
PASSING_SCORE = 8
MAXIMUM_PROBLEMS = 3
STRIP_FRAMES = 12
STRIP_FPS = 12
CHUNK_BYTES = 1 << 20


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Gera as folhas de revisão do motion e confere o portão da crítica")
    commands = parser.add_subparsers(dest="command", required=True)
    sheets = commands.add_parser("sheets", help="contact sheet, teste de celular e faixa de cada evento de motion")
    sheets.add_argument("claude_dir", type=Path)
    sheets.add_argument("--render", required=True)
    sheets.add_argument("--motion", required=True)
    sheets.add_argument("--speed", type=float, required=True)
    sheets.add_argument("--version", type=int, required=True)
    gate = commands.add_parser("gate", help="libera o vídeo só com 3 rodadas e todas as notas >= 8")
    gate.add_argument("claude_dir", type=Path)
    gate.add_argument("--review", required=True)
    same = commands.add_parser("same", help="compara o md5 de duas renderizações")
    same.add_argument("first", type=Path)
    same.add_argument("second", type=Path)
    return parser


def event_times(motion: dict, speed: float) -> list[tuple[str, float]]:
    fps = float(motion["fps"])
    events = []
    for item in motion["items"]:
        events.append((f"{item['id']}-in", item["start_frame"] / fps / speed))
        events.append((f"{item['id']}-out", item["end_frame"] / fps / speed))
    return sorted(events, key=lambda event: event[1])


def frames_command(render: Path, video_filter: str, output: Path) -> list[str]:
    return ["ffmpeg", "-hide_banner", "-loglevel", "error", "-n", "-i", str(render), "-vf", video_filter, "-vsync", "vfr", str(output)]


def contact_sheet_command(render: Path, output_pattern: Path) -> list[str]:
    return frames_command(render, "fps=2,scale=270:-1,tile=6x5", output_pattern)


def phone_test_command(render: Path, output_pattern: Path) -> list[str]:
    return frames_command(render, "fps=1,scale=360:-1,tile=5x3", output_pattern)


def strip_command(render: Path, center_seconds: float, output: Path) -> list[str]:
    start = max(0.0, center_seconds - STRIP_FRAMES / STRIP_FPS / 2)
    return [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-n",
        "-ss", f"{start:.3f}", "-i", str(render),
        "-vf", f"fps={STRIP_FPS},scale=270:-1,tile=6x2", "-frames:v", "1", str(output),
    ]


def round_problems(number: int, review_round: dict) -> list[str]:
    problems = []
    scores = review_round.get("scores", {})
    for criterion in CRITERIA:
        if criterion not in scores:
            problems.append(f"rodada {number} sem nota em {criterion}")
            continue
        score = scores[criterion]
        if not isinstance(score, int) or not 1 <= score <= 10:
            problems.append(f"rodada {number}: {criterion} = {score} fora de 1 a 10")
    listed = review_round.get("problems", [])
    if len(listed) > MAXIMUM_PROBLEMS:
        problems.append(f"rodada {number} lista {len(listed)} problemas, o máximo é {MAXIMUM_PROBLEMS}")
    for problem in listed:
        if not problem.get("time"):
            problems.append(f"rodada {number}: problema sem tempo")
    slop = review_round.get("slop", {})
    for check in SLOP_CHECKS:
        if check not in slop:
            problems.append(f"rodada {number} sem a checagem {check}")
    return problems


def gate_report(review: dict) -> list[str]:
    rounds = review.get("rounds", [])
    report = []
    if len(rounds) < MINIMUM_ROUNDS:
        report.append(f"{len(rounds)} rodadas, o mínimo é {MINIMUM_ROUNDS}")
    for number, review_round in enumerate(rounds, start=1):
        report.extend(round_problems(number, review_round))
    if not rounds:
        return report
    last = rounds[-1]
    for criterion, score in last.get("scores", {}).items():
        if isinstance(score, int) and score < PASSING_SCORE:
            report.append(f"{criterion} ficou em {score} na última rodada")
    for check, times in last.get("slop", {}).items():
        if times:
            report.append(f"{check} ainda aparece em {', '.join(times)}")
    return report


def file_digest(path: Path) -> str:
    digest = hashlib.md5()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(CHUNK_BYTES), b""):
            digest.update(chunk)
    return digest.hexdigest()


def same_render(first: Path, second: Path) -> bool:
    return file_digest(first) == file_digest(second)


def read_json(path: Path) -> dict:
    if not path.is_file():
        sys.exit(f"arquivo ausente: {path}")
    return json.loads(path.read_text())


def write_sheets(args: argparse.Namespace) -> None:
    render = args.claude_dir / args.render
    if not render.is_file():
        sys.exit(f"render ausente: {render}")
    motion = read_json(args.claude_dir / args.motion)
    output_dir = args.claude_dir / "analysis" / f"motion_review_sheets_v{args.version:02d}"
    if output_dir.exists():
        sys.exit(f"já existe, use outra versão: {output_dir}")
    output_dir.mkdir(parents=True)
    run_ffmpeg_tool(contact_sheet_command(render, output_dir / "contact_%02d.png"))
    run_ffmpeg_tool(phone_test_command(render, output_dir / "phone_%02d.png"))
    for event, seconds in event_times(motion, args.speed):
        run_ffmpeg_tool(strip_command(render, seconds, output_dir / f"strip_{event}.png"))
        print(f"{event:<12}{seconds:>7.2f} s")
    print(f"gravado {output_dir}")


def check_gate(args: argparse.Namespace) -> None:
    report = gate_report(read_json(args.claude_dir / args.review))
    if report:
        print("bloqueado:")
        for line in report:
            print(f"- {line}")
        sys.exit(1)
    print("liberado: 3 rodadas ou mais, todas as notas >= 8 e nenhum sinal de slop")


def check_same(args: argparse.Namespace) -> None:
    for path in (args.first, args.second):
        if not path.is_file():
            sys.exit(f"render ausente: {path}")
    if not same_render(args.first, args.second):
        sys.exit(f"md5 diferente: {args.first.name} e {args.second.name} não são determinísticos")
    print(f"md5 igual: {file_digest(args.first)}")


def main() -> None:
    args = build_parser().parse_args()
    handlers = {"sheets": write_sheets, "gate": check_gate, "same": check_same}
    handlers[args.command](args)


if __name__ == "__main__":
    main()
