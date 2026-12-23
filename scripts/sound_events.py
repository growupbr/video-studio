import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

PEAK_CEILING_DB = -1.0
LOUDNESS_PATTERN = re.compile(r"I:\s+(-?[\d.]+) LUFS")
PEAK_PATTERN = re.compile(r"Peak:\s+(-?[\d.]+|-inf) dBFS")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Mede a voz do corte e junta os eventos para o som")
    parser.add_argument("claude_dir", type=Path)
    parser.add_argument("--cuts", required=True)
    parser.add_argument("--motion", required=True)
    parser.add_argument("--camera", required=True)
    parser.add_argument("--target", type=float, required=True, help="loudness alvo da voz em LUFS, do perfil")
    parser.add_argument("--out", required=True)
    return parser


def read_json(path: Path) -> dict:
    if not path.is_file():
        sys.exit(f"arquivo ausente: {path}")
    return json.loads(path.read_text())


def concat_filter(clips: list[dict], fps: float) -> str:
    trims = [
        f"[0:a]atrim=start={clip['start_frame'] / fps:.4f}:end={clip['end_frame'] / fps:.4f},asetpts=N/SR/TB[a{index}]"
        for index, clip in enumerate(clips)
    ]
    labels = "".join(f"[a{index}]" for index in range(len(clips)))
    return ";".join(trims) + f";{labels}concat=n={len(clips)}:v=0:a=1,ebur128=peak=true[out]"


def measure_voice(video: Path, clips: list[dict], fps: float) -> tuple[float, float]:
    command = [
        "ffmpeg", "-hide_banner", "-nostats", "-i", str(video),
        "-filter_complex", concat_filter(clips, fps), "-map", "[out]", "-f", "null", "-",
    ]
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        sys.exit(f"ffmpeg falhou: {result.stderr[-600:]}")
    summary = result.stderr[result.stderr.rfind("Summary:"):]
    loudness = LOUDNESS_PATTERN.search(summary)
    peak = PEAK_PATTERN.search(summary)
    if loudness is None or peak is None:
        sys.exit("não achei I e Peak no resumo do ebur128")
    return float(loudness.group(1)), float(peak.group(1))


def spoken_word(motion: dict, frame: int) -> str:
    current = ""
    for block in motion["captions"]:
        for word in block["words"]:
            if word["start_frame"] <= frame:
                current = word["text"]
    return current


def collect_events(cuts: dict, motion: dict, camera: dict) -> list[dict]:
    raw_events = []
    cursor = 0
    for clip in cuts["clips"]:
        if cursor > 0:
            raw_events.append({"frame": cursor, "kind": "cut", "source": clip["id"]})
        cursor += clip["end_frame"] - clip["start_frame"]
    for event in camera["sound_events"]:
        if event["kind"] == "punch":
            raw_events.append({"frame": event["frame"], "kind": "punch", "source": f"camera {event['strength']}"})
    for item in motion["items"]:
        raw_events.append({"frame": item["start_frame"], "kind": f"{item['kind']}_in", "source": item["id"]})
        for index, part in enumerate(item["parts"], start=1):
            if part["start_frame"] != item["start_frame"]:
                raw_events.append({"frame": part["start_frame"], "kind": f"{item['kind']}_part", "source": f"{item['id']}.{index}"})
    for accent in motion.get("accents", []):
        raw_events.append({"frame": accent["start_frame"], "kind": "accent_in", "source": f"{accent['id']} {accent['icon']}"})
    for block in motion["captions"]:
        for word in block["words"]:
            if "icon" in word:
                raw_events.append({"frame": word["start_frame"], "kind": "word_icon", "source": f"{word['icon']} {word['text']}"})
    raw_events.sort(key=lambda event: (event["frame"], event["kind"]))
    return [
        {"id": f"ev{index:02d}", **event, "word": spoken_word(motion, event["frame"])}
        for index, event in enumerate(raw_events, start=1)
    ]


def main() -> None:
    args = build_parser().parse_args()
    out_path = args.claude_dir / args.out
    if out_path.exists():
        sys.exit(f"{out_path} já existe: gere uma versão nova")
    cuts = read_json(args.claude_dir / args.cuts)
    motion = read_json(args.claude_dir / args.motion)
    camera = read_json(args.claude_dir / args.camera)
    for name, plan in (("motion", motion), ("camera", camera)):
        if plan["cuts"] != args.cuts:
            sys.exit(f"o {name} aponta para {plan['cuts']}, não para {args.cuts}")
    loudness, peak = measure_voice(args.claude_dir / cuts["video"], cuts["clips"], cuts["fps"])
    wanted_gain = args.target - loudness
    gain = min(wanted_gain, PEAK_CEILING_DB - peak)
    payload = {
        "cuts": args.cuts,
        "duration_frames": cuts["duration_frames"],
        "voice": {
            "measured_lufs": loudness,
            "peak_dbfs": peak,
            "target_lufs": args.target,
            "gain_db": round(gain, 2),
            "limited_by_peak": gain < wanted_gain,
        },
        "events": collect_events(cuts, motion, camera),
        "sfx": [],
    }
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=1))
    print(f"{out_path.name}: voz {loudness} LUFS, pico {peak} dBFS, ganho {gain:+.2f} dB, {len(payload['events'])} eventos")
    if gain < wanted_gain:
        print(f"  aviso: o pico limita o ganho; faltam {wanted_gain - gain:.2f} dB para o alvo")


if __name__ == "__main__":
    main()
