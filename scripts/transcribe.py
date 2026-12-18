import argparse
import json
import sys
from pathlib import Path

from vocabulary import asr_options, read_brand_vocabulary

DEVICE = "cpu"
COMPUTE_TYPE = "int8"
BATCH_SIZE = 8


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Word-level transcription with WhisperX on CPU.")
    parser.add_argument("audio", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--model", default="large-v3")
    parser.add_argument("--language", default="pt")
    parser.add_argument("--brand", type=Path, help="brand.md com a seção ## Vocabulário")
    return parser.parse_args()


def transcribe(audio_path: Path, model_name: str, language: str, terms: list[str]) -> dict:
    import whisperx

    audio = whisperx.load_audio(str(audio_path))
    model = whisperx.load_model(model_name, DEVICE, compute_type=COMPUTE_TYPE, language=language, asr_options=asr_options(terms))
    raw = model.transcribe(audio, batch_size=BATCH_SIZE, language=language)
    align_model, metadata = whisperx.load_align_model(language_code=language, device=DEVICE)
    return whisperx.align(raw["segments"], align_model, metadata, audio, DEVICE, return_char_alignments=False)


def main() -> int:
    arguments = parse_arguments()
    if not arguments.audio.is_file():
        print(f"audio not found: {arguments.audio}", file=sys.stderr)
        return 1
    if arguments.output.exists():
        print(f"refusing to overwrite: {arguments.output}", file=sys.stderr)
        return 1
    terms = read_brand_vocabulary(arguments.brand)
    result = transcribe(arguments.audio, arguments.model, arguments.language, terms)
    payload = {"language": arguments.language, "model": arguments.model, "vocabulary": terms, "segments": result["segments"]}
    arguments.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2))
    print(f"wrote {arguments.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
