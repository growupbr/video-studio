import assert from "node:assert/strict";
import { test } from "node:test";
import { isCaptionWord } from "./motion-plan";

const word = { text: "nunca", start_frame: 12, keyword: false };

test("a caption word from a plan made before emphasis existed is still valid", () => {
  assert.equal(isCaptionWord(word), true);
});

test("a caption word accepts a boolean emphasis", () => {
  assert.equal(isCaptionWord({ ...word, emphasis: true }), true);
});

test("a caption word rejects an emphasis that is not a boolean", () => {
  assert.equal(isCaptionWord({ ...word, emphasis: "yes" }), false);
});
