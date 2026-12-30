import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseScreens,
  Screen,
  shotWindow,
  stagePresenceAt,
} from "./screen-plan";

const terminalShot = {
  kind: "terminal",
  start_frame: 100,
  command: "/ads audit",
  command_frame: 102,
  rows: [
    {
      label: "Meta",
      frame: 120,
      result: "funcionando",
      result_frame: 140,
      tone: "normal",
    },
  ],
};

const cardShot = {
  kind: "card",
  start_frame: 160,
  title: "Nota do gancho",
  badge: { text: "8/10 · exemplo", frame: 165, tone: "accent" },
  rows: [{ text: "Seg · Reels", frame: 170, tone: "muted" }],
};

const browserShot = {
  kind: "browser",
  start_frame: 180,
  url: "github.com/owner/repo",
  image: "assets/screens/repo.png",
  image_width: 960,
  image_height: 640,
  highlights: [{ frame: 190, left: 20, top: 40, width: 300, height: 60 }],
};

const chatShot = {
  kind: "chat",
  start_frame: 190,
  question: "Onde comprar?",
  question_frame: 192,
  tabs: [{ text: "ChatGPT", frame: 191, tone: "normal" }],
  answers: [{ text: "1. Sua empresa", frame: 195, tone: "accent" }],
};

const screen = {
  id: "sc01",
  start_frame: 100,
  end_frame: 200,
  step: 1,
  steps: 5,
  label: "1. Ferramenta",
  role: "cargo",
  shots: [terminalShot, cardShot, browserShot, chatShot],
};

const parseOne = (value: unknown): Screen[] =>
  parseScreens([value], "plan.json");

test("a plan made before screens existed has none", () => {
  assert.deepEqual(parseScreens(undefined, "plan.json"), []);
});

test("a screen with the four kinds of shot is accepted as written", () => {
  assert.deepEqual(parseOne(screen), [screen]);
});

test("screens must be a list", () => {
  assert.throws(() => parseScreens({}, "plan.json"), /plan.json: screens/);
});

test("a screen needs at least one shot", () => {
  assert.throws(() => parseOne({ ...screen, shots: [] }), /sc01/);
});

test("the step sits between 1 and the number of steps", () => {
  assert.throws(() => parseOne({ ...screen, step: 0 }), /sc01/);
  assert.throws(() => parseOne({ ...screen, step: 6 }), /sc01/);
});

test("an unknown kind of shot is refused", () => {
  assert.throws(
    () => parseOne({ ...screen, shots: [{ ...cardShot, kind: "video" }] }),
    /sc01/,
  );
});

test("an unknown tone is refused", () => {
  const rows = [{ text: "Seg", frame: 170, tone: "green" }];
  assert.throws(
    () => parseOne({ ...screen, shots: [{ ...cardShot, rows }] }),
    /sc01/,
  );
});

test("a highlight with no area is refused", () => {
  const highlights = [{ frame: 190, left: 0, top: 0, width: 0, height: 10 }];
  assert.throws(
    () => parseOne({ ...screen, shots: [{ ...browserShot, highlights }] }),
    /sc01/,
  );
});

test("shots start inside the screen, in increasing order", () => {
  assert.throws(
    () =>
      parseOne({
        ...screen,
        shots: [{ ...cardShot, start_frame: 99 }],
      }),
    /sc01/,
  );
  assert.throws(
    () =>
      parseOne({
        ...screen,
        shots: [
          { ...cardShot, start_frame: 150 },
          { ...terminalShot, start_frame: 150 },
        ],
      }),
    /sc01/,
  );
  assert.throws(
    () =>
      parseOne({
        ...screen,
        shots: [{ ...cardShot, start_frame: 200 }],
      }),
    /sc01/,
  );
});

test("two screens may not overlap in time", () => {
  assert.throws(
    () =>
      parseScreens(
        [screen, { ...screen, id: "sc02", start_frame: 199, end_frame: 260 }],
        "plan.json",
      ),
    /sc02/,
  );
});

test("each shot lasts until the next one, the last until the screen ends", () => {
  const [parsed] = parseOne(screen);
  assert.equal(shotWindow(parsed, 99), null);
  assert.deepEqual(shotWindow(parsed, 100), {
    shot: parsed.shots[0],
    start_frame: 100,
    end_frame: 160,
  });
  assert.deepEqual(shotWindow(parsed, 185), {
    shot: parsed.shots[2],
    start_frame: 180,
    end_frame: 190,
  });
  assert.deepEqual(shotWindow(parsed, 199), {
    shot: parsed.shots[3],
    start_frame: 190,
    end_frame: 200,
  });
  assert.equal(shotWindow(parsed, 200), null);
});

test("the stage is absent outside every screen and fully present inside", () => {
  const screens = parseOne(screen);
  assert.equal(stagePresenceAt(screens, 50, 24, 400), 0);
  assert.equal(stagePresenceAt(screens, 200, 24, 400), 0);
  assert.ok(stagePresenceAt(screens, 101, 24, 400) < 1);
  assert.ok(Math.abs(stagePresenceAt(screens, 150, 24, 400) - 1) < 0.01);
});

test("the stage leaves before the screen ends", () => {
  const screens = parseOne(screen);
  assert.ok(stagePresenceAt(screens, 199, 24, 400) < 0.5);
});
