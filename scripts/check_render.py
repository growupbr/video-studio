import argparse
import math
import json
import re
import subprocess
import sys
from pathlib import Path

from retention_checks import retention_report

EXPECTED_WIDTH = 1080
EXPECTED_HEIGHT = 1920
EXPECTED_VIDEO_CODEC = "h264"
EXPECTED_AUDIO_CODEC = "aac"
LOUDNESS_TOLERANCE_LU = 1.0
PEAK_CEILING_DB = -1.0
FULL_SCREEN_KINDS = {"list_card"}
LOUDNESS_PATTERN = re.compile(r"I:\s+(-?[\d.]+) LUFS")
PEAK_PATTERN = re.compile(r"Peak:\s+(-?[\d.]+|-inf) dBFS")
BLACK_PATTERN = re.compile(r"black_start:([\d.]+) black_end:([\d.]+)")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Confere o vídeo final contra o corte, o motion e o som aprovados")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--render", required=True)
    parser.add_argument("--cuts", required=True)
    parser.add_argument("--motion", required=True)
    parser.add_argument("--sound", required=True)
    parser.add_argument("--speed", type=float, default=1.0)
    parser.add_argument("--camera")
    parser.add_argument("--broll")
    return parser


def read_json(path: Path) -> dict:
    if not path.is_file():
        sys.exit(f"arquivo ausente: {path}")
    return json.loads(path.read_text())


def run_ffmpeg_tool(command: list[str]) -> subprocess.CompletedProcess:
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        sys.exit(f"{command[0]} falhou: {result.stderr[-600:]}")
    return result


def probe(render: Path) -> dict:
    command = ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(render)]
    return json.loads(run_ffmpeg_tool(command).stdout)


def stream_of(probed: dict, codec_type: str) -> dict:
    streams = [stream for stream in probed["streams"] if stream["codec_type"] == codec_type]
    if len(streams) != 1:
        sys.exit(f"esperava 1 faixa {codec_type}, achei {len(streams)}")
    return streams[0]


def frame_rate(stream: dict) -> float:
    numerator, denominator = stream["r_frame_rate"].split("/")
    return int(numerator) / int(denominator)


def measure_loudness(render: Path) -> tuple[float, float]:
    command = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(render), "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"]
    stderr = run_ffmpeg_tool(command).stderr
    summary = stderr[stderr.rfind("Summary:"):]
    loudness = LOUDNESS_PATTERN.search(summary)
    peak = PEAK_PATTERN.search(summary)
    if loudness is None or peak is None:
        sys.exit("não achei I e Peak no resumo do ebur128")
    return float(loudness.group(1)), float(peak.group(1))


def black_intervals(render: Path) -> list[tuple[float, float]]:
    command = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(render), "-map", "0:v", "-vf", "blackdetect=d=0:pix_th=0.05", "-f", "null", "-"]
    stderr = run_ffmpeg_tool(command).stderr
    return [(float(start), float(end)) for start, end in BLACK_PATTERN.findall(stderr)]


def expected_duration_seconds(duration_frames: int, fps: float, speed: float) -> float:
    return math.ceil(duration_frames / speed) / fps


def full_screen_windows(motion: dict, fps: float, speed: float) -> list[tuple[float, float]]:
    return [
        (item["start_frame"] / fps / speed, item["end_frame"] / fps / speed)
        for item in motion["items"]
        if item["kind"] in FULL_SCREEN_KINDS
    ]


def inside_any(interval: tuple[float, float], windows: list[tuple[float, float]], margin: float) -> bool:
    start, end = interval
    return any(start >= window_start - margin and end <= window_end + margin for window_start, window_end in windows)


def optional_plan(claude_dir: Path, name: str | None) -> dict | None:
    return None if name is None else read_json(claude_dir / name)


def check(claude_dir: Path, args: argparse.Namespace) -> tuple[list[str], list[str]]:
    render = claude_dir / args.render
    if not render.is_file():
        sys.exit(f"render ausente: {render}")
    cuts = read_json(claude_dir / args.cuts)
    motion = read_json(claude_dir / args.motion)
    sound = read_json(claude_dir / args.sound)
    for plan_name, plan in (("motion", motion), ("som", sound)):
        if plan["cuts"] != args.cuts:
            sys.exit(f"o plano de {plan_name} foi gerado para {plan['cuts']}, não para {args.cuts}")

    if args.speed <= 0:
        sys.exit(f"--speed precisa ser positivo, veio {args.speed}")

    failures: list[str] = []
    fps = cuts["fps"]
    frame_seconds = 1 / fps
    probed = probe(render)
    video = stream_of(probed, "video")
    audio = stream_of(probed, "audio")

    size = (video["width"], video["height"])
    print(f"tamanho: {size[0]}×{size[1]}")
    if size != (EXPECTED_WIDTH, EXPECTED_HEIGHT):
        failures.append(f"tamanho {size[0]}×{size[1]}, esperado {EXPECTED_WIDTH}×{EXPECTED_HEIGHT}")

    rendered_fps = frame_rate(video)
    print(f"fps: {rendered_fps:g} · vídeo {video['codec_name']} · áudio {audio['codec_name']}")
    if abs(rendered_fps - fps) > 0.01:
        failures.append(f"fps {rendered_fps:g}, esperado {fps:g}")
    if video["codec_name"] != EXPECTED_VIDEO_CODEC or audio["codec_name"] != EXPECTED_AUDIO_CODEC:
        failures.append(f"codecs {video['codec_name']}/{audio['codec_name']}, esperado {EXPECTED_VIDEO_CODEC}/{EXPECTED_AUDIO_CODEC}")

    expected_duration = expected_duration_seconds(cuts["duration_frames"], fps, args.speed)
    duration = float(probed["format"]["duration"])
    print(f"duração: {duration:.3f} s (corte a {args.speed:g}×: {expected_duration:.3f} s)")
    if abs(duration - expected_duration) > frame_seconds * 1.5:
        failures.append(f"duração {duration:.3f} s, esperado {expected_duration:.3f} s")

    expected_loudness = sound["voice"]["measured_lufs"] + sound["voice"]["gain_db"]
    loudness, peak = measure_loudness(render)
    print(f"loudness: {loudness:.1f} LUFS (esperado {expected_loudness:.1f}, alvo do perfil {sound['voice']['target_lufs']:.1f}) · pico {peak:.1f} dBFS")
    if abs(loudness - expected_loudness) > LOUDNESS_TOLERANCE_LU:
        failures.append(f"loudness {loudness:.1f} LUFS, esperado {expected_loudness:.1f}")
    if peak > PEAK_CEILING_DB:
        failures.append(f"pico {peak:.1f} dBFS acima de {PEAK_CEILING_DB:.1f}")

    windows = full_screen_windows(motion, fps, args.speed)
    blacks = black_intervals(render)
    stray = [interval for interval in blacks if not inside_any(interval, windows, frame_seconds)]
    print(f"quadros escuros: {len(blacks)} trechos, {len(blacks) - len(stray)} dentro dos cartões de tela cheia")
    for start, end in stray:
        failures.append(f"quadro preto fora dos cartões: {start:.3f}–{end:.3f} s")

    first_frame_black = any(start < frame_seconds for start, _ in blacks)
    lines, alerts = retention_report(cuts, motion, optional_plan(claude_dir, args.camera), optional_plan(claude_dir, args.broll), args.speed, first_frame_black)
    print("retenção:")
    for line in lines:
        print(f"  {line}")
    return failures, alerts


def main() -> None:
    args = build_parser().parse_args()
    failures, alerts = check(args.claude_dir, args)
    if alerts:
        print("ALERTAS DE RETENÇÃO (não bloqueiam):")
        for alert in alerts:
            print(f"  - {alert}")
    if failures:
        print("FALHOU:")
        for failure in failures:
            print(f"  - {failure}")
        sys.exit(1)
    print("OK")


if __name__ == "__main__":
    main()
