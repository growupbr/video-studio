import unittest

from caption_blocks import mark_emphasis, mark_keywords, time_blocks


def spoken(*texts: str) -> list[dict]:
    return [
        {"text": text, "segment": 1, "start_frame": index * 10, "end_frame": index * 10 + 8}
        for index, text in enumerate(texts)
    ]


class MarkEmphasisTest(unittest.TestCase):
    def test_marks_each_occurrence_of_a_phrase(self) -> None:
        words = spoken("Ninguém", "ouve,", "ninguém", "responde.")
        mark_emphasis(words, ["ninguém ouve", "responde"])
        self.assertEqual([word["emphasis"] for word in words], [True, True, False, True])

    def test_ignores_case_and_punctuation(self) -> None:
        words = spoken("Só", "ISSO.")
        mark_emphasis(words, ["só isso"])
        self.assertTrue(all(word["emphasis"] for word in words))

    def test_no_phrases_marks_nothing(self) -> None:
        words = spoken("texto")
        mark_emphasis(words, [])
        self.assertFalse(words[0]["emphasis"])


class TimeBlocksTest(unittest.TestCase):
    def test_carries_keyword_and_emphasis_to_each_word(self) -> None:
        words = spoken("comenta", "IA.")
        mark_keywords(words, ["ia"])
        mark_emphasis(words, ["comenta"])
        block = time_blocks([words], 24, 100)[0]
        self.assertEqual(
            block["words"],
            [
                {"text": "comenta", "start_frame": 0, "keyword": False, "emphasis": True},
                {"text": "IA", "start_frame": 10, "keyword": True, "emphasis": False},
            ],
        )


if __name__ == "__main__":
    unittest.main()
