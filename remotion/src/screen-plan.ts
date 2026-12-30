import { Edges, edges } from "./motion/timeline";
import { isRecord } from "./static-json";

export type RowTone = "normal" | "accent" | "muted" | "strike";

export type TimedRow = {
  text: string;
  frame: number;
  tone: RowTone;
};

export type Highlight = {
  frame: number;
  left: number;
  top: number;
  width: number;
  height: number;
};

export type TerminalRow = {
  label: string;
  frame: number;
  result: string;
  result_frame: number;
  tone: RowTone;
};

export type BrowserShot = {
  kind: "browser";
  start_frame: number;
  url: string;
  image: string;
  image_width: number;
  image_height: number;
  highlights: Highlight[];
};

export type TerminalShot = {
  kind: "terminal";
  start_frame: number;
  command: string;
  command_frame: number;
  rows: TerminalRow[];
};

export type ChatShot = {
  kind: "chat";
  start_frame: number;
  question: string;
  question_frame: number;
  tabs: TimedRow[];
  answers: TimedRow[];
};

export type CardShot = {
  kind: "card";
  start_frame: number;
  title: string;
  badge?: TimedRow;
  rows: TimedRow[];
};

export type Shot = BrowserShot | TerminalShot | ChatShot | CardShot;

export type Screen = {
  id: string;
  start_frame: number;
  end_frame: number;
  step: number;
  steps: number;
  label: string;
  role: string;
  shots: Shot[];
};

export type ShotWindow = {
  shot: Shot;
  start_frame: number;
  end_frame: number;
};

const ROW_TONES: readonly string[] = ["normal", "accent", "muted", "strike"];

const isFrame = (value: unknown): boolean => Number.isInteger(value);

const isPositive = (value: unknown): boolean =>
  typeof value === "number" && value > 0;

const isTimedRow = (value: unknown): value is TimedRow =>
  isRecord(value) &&
  typeof value.text === "string" &&
  isFrame(value.frame) &&
  typeof value.tone === "string" &&
  ROW_TONES.includes(value.tone);

const isHighlight = (value: unknown): value is Highlight =>
  isRecord(value) &&
  isFrame(value.frame) &&
  typeof value.left === "number" &&
  typeof value.top === "number" &&
  isPositive(value.width) &&
  isPositive(value.height);

const isTerminalRow = (value: unknown): value is TerminalRow =>
  isRecord(value) &&
  typeof value.label === "string" &&
  isFrame(value.frame) &&
  typeof value.result === "string" &&
  isFrame(value.result_frame) &&
  typeof value.tone === "string" &&
  ROW_TONES.includes(value.tone);

const isListOf = <Entry>(
  value: unknown,
  isEntry: (entry: unknown) => entry is Entry,
): value is Entry[] => Array.isArray(value) && value.every(isEntry);

const isShotBody = (shot: Record<string, unknown>): boolean => {
  switch (shot.kind) {
    case "browser":
      return (
        typeof shot.url === "string" &&
        typeof shot.image === "string" &&
        isPositive(shot.image_width) &&
        isPositive(shot.image_height) &&
        isListOf(shot.highlights, isHighlight)
      );
    case "terminal":
      return (
        typeof shot.command === "string" &&
        isFrame(shot.command_frame) &&
        isListOf(shot.rows, isTerminalRow)
      );
    case "chat":
      return (
        typeof shot.question === "string" &&
        isFrame(shot.question_frame) &&
        isListOf(shot.tabs, isTimedRow) &&
        isListOf(shot.answers, isTimedRow)
      );
    case "card":
      return (
        typeof shot.title === "string" &&
        (shot.badge === undefined || isTimedRow(shot.badge)) &&
        isListOf(shot.rows, isTimedRow)
      );
    default:
      return false;
  }
};

const isShot = (value: unknown): value is Shot =>
  isRecord(value) && isFrame(value.start_frame) && isShotBody(value);

const shotsFitScreen = (
  shots: readonly Shot[],
  startFrame: number,
  endFrame: number,
): boolean =>
  shots.length > 0 &&
  shots.every(
    (shot, index) =>
      shot.start_frame >= startFrame &&
      shot.start_frame < endFrame &&
      (index === 0 || shot.start_frame > shots[index - 1].start_frame),
  );

const isScreen = (value: unknown): value is Screen =>
  isRecord(value) &&
  typeof value.id === "string" &&
  isFrame(value.start_frame) &&
  isFrame(value.end_frame) &&
  (value.end_frame as number) > (value.start_frame as number) &&
  isFrame(value.steps) &&
  isFrame(value.step) &&
  (value.step as number) >= 1 &&
  (value.step as number) <= (value.steps as number) &&
  typeof value.label === "string" &&
  typeof value.role === "string" &&
  isListOf(value.shots, isShot) &&
  shotsFitScreen(
    value.shots,
    value.start_frame as number,
    value.end_frame as number,
  );

const screenLabel = (value: unknown): string =>
  isRecord(value) && typeof value.id === "string"
    ? value.id
    : JSON.stringify(value);

export const parseScreens = (value: unknown, source: string): Screen[] => {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new Error(`${source}: screens precisa ser uma lista`);
  }
  const invalid = value.find((screen) => !isScreen(screen));
  if (invalid !== undefined) {
    throw new Error(`${source}: tela inválida ${screenLabel(invalid)}`);
  }
  const screens = value as Screen[];
  const overlapping = screens.find((screen, index) =>
    screens
      .slice(0, index)
      .some(
        (earlier) =>
          screen.start_frame < earlier.end_frame &&
          earlier.start_frame < screen.end_frame,
      ),
  );
  if (overlapping !== undefined) {
    throw new Error(`${source}: a tela ${overlapping.id} cruza outra tela`);
  }
  return screens;
};

export const shotWindow = (
  screen: Screen,
  frame: number,
): ShotWindow | null => {
  if (frame < screen.start_frame || frame >= screen.end_frame) {
    return null;
  }
  const index = screen.shots.reduce(
    (found, shot, position) => (shot.start_frame <= frame ? position : found),
    -1,
  );
  if (index < 0) {
    return null;
  }
  const next = screen.shots[index + 1];
  return {
    shot: screen.shots[index],
    start_frame: screen.shots[index].start_frame,
    end_frame: next === undefined ? screen.end_frame : next.start_frame,
  };
};

export const screenEdges = (
  screen: Screen,
  frame: number,
  fps: number,
  totalFrames: number,
): Edges =>
  edges({
    frame,
    fps,
    startFrame: screen.start_frame,
    endFrame: screen.end_frame,
    totalFrames,
    preset: "heavy",
  });

export const stagePresenceAt = (
  screens: readonly Screen[],
  frame: number,
  fps: number,
  totalFrames: number,
): number => {
  const current = screens.find(
    (screen) => frame >= screen.start_frame && frame < screen.end_frame,
  );
  if (current === undefined) {
    return 0;
  }
  return Math.min(1, screenEdges(current, frame, fps, totalFrames).visibility);
};
