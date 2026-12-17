import unittest

from vocabulary import asr_options, read_vocabulary

BRAND = """# Marca

## Voz

- Fala direto.

## Vocabulário

Termos que o Whisper erra.

- IA
- `Remotion`
- Acme: nome da marca
-
-

## Nunca

- Prometer lucro.
"""


class ReadVocabulary(unittest.TestCase):
    def test_reads_only_the_bullets_of_the_section(self) -> None:
        self.assertEqual(read_vocabulary(BRAND), ["IA", "Remotion", "Acme"])

    def test_missing_section_gives_no_terms(self) -> None:
        self.assertEqual(read_vocabulary("# Marca\n\n## Voz\n\n- Fala direto.\n"), [])

    def test_empty_section_gives_no_terms(self) -> None:
        self.assertEqual(read_vocabulary("## Vocabulário\n\n## Nunca\n\n- Prometer lucro.\n"), [])

    def test_section_at_the_end_of_the_file(self) -> None:
        self.assertEqual(read_vocabulary("## Vocabulário\n- IA\n- Reels"), ["IA", "Reels"])

    def test_repeated_terms_appear_once(self) -> None:
        self.assertEqual(read_vocabulary("## Vocabulário\n- IA\n- IA\n"), ["IA"])


class AsrOptions(unittest.TestCase):
    def test_no_terms_change_nothing(self) -> None:
        self.assertEqual(asr_options([]), {})

    def test_terms_become_prompt_and_hotwords(self) -> None:
        self.assertEqual(
            asr_options(["IA", "Remotion"]),
            {"initial_prompt": "IA, Remotion.", "hotwords": "IA Remotion"},
        )


if __name__ == "__main__":
    unittest.main()
