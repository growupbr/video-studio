import argparse
import json
import subprocess
import sys
import wave
from pathlib import Path


def seconds_of(path: Path) -> str:
    try:
        with wave.open(str(path)) as audio:
            return f"{audio.getnframes() / audio.getframerate():.1f}"
    except (wave.Error, EOFError):
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
            capture_output=True,
            text=True,
            check=True,
        )
        return f"{float(probe.stdout.strip()):.1f}"


def mixkit_sections(library: Path, manifest: list[dict]) -> list[str]:
    by_folder: dict[str, list[dict]] = {}
    for item in manifest:
        by_folder.setdefault(item["folder"], []).append(item)
    lines: list[str] = []
    for folder in sorted(by_folder):
        lines += [f"## {folder}/ (Mixkit)", "", "| Arquivo | Título | Segundos | Subtipo |", "| --- | --- | --- | --- |"]
        for item in sorted(by_folder[folder], key=lambda entry: entry["file"]):
            path = library / item["file"]
            if path.exists():
                lines.append(f"| `{item['file']}` | {item['title']} | {seconds_of(path)} | {item['category']} |")
        lines.append("")
    return lines


def kenney_sections(library: Path) -> list[str]:
    kenney = library / "kenney"
    if not kenney.is_dir():
        return []
    lines: list[str] = []
    for pack in sorted(folder for folder in kenney.iterdir() if folder.is_dir()):
        lines += [f"## kenney/{pack.name}/ (Kenney, CC0)", "", "| Arquivo | Segundos |", "| --- | --- |"]
        lines += [f"| `{sound.relative_to(library)}` | {seconds_of(sound)} |" for sound in sorted(pack.rglob("*.wav"))]
        lines.append("")
    return lines


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Gera o INDICE.md da biblioteca de sfx a partir dos arquivos baixados.")
    parser.add_argument("library", type=Path, help="pasta da biblioteca, ex.: perfis/<perfil>/sfx")
    parser.add_argument("--manifest", type=Path, required=True, help="JSON do Mixkit com folder, file, title e category")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    if not args.library.is_dir():
        sys.exit(f"não existe: {args.library}")
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    header = ["# Índice da biblioteca de sfx", "", "Gerado a partir dos arquivos baixados. Licença de cada fonte em `../catalogo.md`.", ""]
    lines = header + mixkit_sections(args.library, manifest) + kenney_sections(args.library)
    (args.library / "INDICE.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"{sum(1 for line in lines if line.startswith('| `'))} arquivos no índice")


if __name__ == "__main__":
    main()
