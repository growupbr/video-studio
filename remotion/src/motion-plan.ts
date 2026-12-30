import { Edges, edges } from "./motion/timeline";
import { Screen, parseScreens } from "./screen-plan";
import { fetchStaticJson, isRecord } from "./static-json";

export type CaptionWord = {
  text: string;
  start_frame: number;
  keyword: boolean;
  emphasis?: boolean;
  icon?: AccentSymbol;
};

export type CaptionBlock = {
  start_frame: number;
  end_frame: number;
  words: CaptionWord[];
};

export type MotionItemKind =
  | "hook_title"
  | "list_card"
  | "cta_card"
  | "org_chart";

export type MotionPart = {
  text: string;
  accent: boolean;
  start_frame: number;
};

export type ListMarker = "check";

export type ListLayout = "split" | "full";

export type MotionItem = {
  id: string;
  kind: MotionItemKind;
  start_frame: number;
  end_frame: number;
  parts: MotionPart[];
  marker?: ListMarker;
  layout?: ListLayout;
  mascot_frame?: number;
};

export type AccentSymbol = "cup" | "plane" | "books";

export type Accent = {
  id: string;
  icon: AccentSymbol;
  start_frame: number;
  end_frame: number;
};

export type MotionPlan = {
  cuts: string;
  duration_frames: number;
  captions: CaptionBlock[];
  items: MotionItem[];
  accents: Accent[];
  screens: Screen[];
};

export const listPanels = (items: readonly MotionItem[]): MotionItem[] =>
  items.filter((item) => item.kind === "list_card" && item.layout !== "full");

export const isFullPanel = (item: MotionItem): boolean =>
  item.kind === "org_chart" ||
  (item.kind === "list_card" && item.layout === "full");

export const panelEdges = (
  item: MotionItem,
  frame: number,
  fps: number,
  totalFrames: number,
): Edges =>
  edges({
    frame,
    fps,
    startFrame: item.start_frame,
    endFrame: item.end_frame,
    totalFrames,
    preset: "heavy",
  });

export const panelPresenceAt = (
  items: readonly MotionItem[],
  frame: number,
  fps: number,
  totalFrames: number,
): number =>
  listPanels(items)
    .filter((item) => frame >= item.start_frame && frame < item.end_frame)
    .reduce(
      (presence, item) =>
        Math.max(
          presence,
          Math.min(1, panelEdges(item, frame, fps, totalFrames).visibility),
        ),
      0,
    );

const MOTION_ITEM_KINDS: readonly string[] = [
  "hook_title",
  "list_card",
  "cta_card",
  "org_chart",
];

const LIST_MARKERS: readonly string[] = ["check"];

const LIST_LAYOUTS: readonly string[] = ["split", "full"];

const ACCENT_SYMBOLS: readonly string[] = ["cup", "plane", "books"];

const isFrameRange = (value: Record<string, unknown>): boolean =>
  Number.isInteger(value.start_frame) &&
  Number.isInteger(value.end_frame) &&
  (value.end_frame as number) > (value.start_frame as number);

export const isCaptionWord = (value: unknown): value is CaptionWord =>
  isRecord(value) &&
  typeof value.text === "string" &&
  Number.isInteger(value.start_frame) &&
  typeof value.keyword === "boolean" &&
  (value.emphasis === undefined || typeof value.emphasis === "boolean") &&
  (value.icon === undefined ||
    (typeof value.icon === "string" && ACCENT_SYMBOLS.includes(value.icon)));

const isCaptionBlock = (value: unknown): value is CaptionBlock =>
  isRecord(value) &&
  isFrameRange(value) &&
  Array.isArray(value.words) &&
  value.words.every(isCaptionWord);

const isMotionPart = (value: unknown): value is MotionPart =>
  isRecord(value) &&
  typeof value.text === "string" &&
  typeof value.accent === "boolean" &&
  Number.isInteger(value.start_frame);

export const isMotionItem = (value: unknown): value is MotionItem =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.kind === "string" &&
  MOTION_ITEM_KINDS.includes(value.kind) &&
  isFrameRange(value) &&
  Array.isArray(value.parts) &&
  value.parts.every(isMotionPart) &&
  (value.marker === undefined ||
    (typeof value.marker === "string" &&
      LIST_MARKERS.includes(value.marker))) &&
  (value.layout === undefined ||
    (typeof value.layout === "string" &&
      LIST_LAYOUTS.includes(value.layout))) &&
  (value.mascot_frame === undefined || Number.isInteger(value.mascot_frame));

export const isAccent = (value: unknown): value is Accent =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.icon === "string" &&
  ACCENT_SYMBOLS.includes(value.icon) &&
  isFrameRange(value);

export const parseMotionPlan = (value: unknown, source: string): MotionPlan => {
  if (!isRecord(value)) {
    throw new Error(`${source}: o plano não é um objeto`);
  }
  if (
    typeof value.cuts !== "string" ||
    !Number.isInteger(value.duration_frames)
  ) {
    throw new Error(`${source}: faltam cuts ou duration_frames`);
  }
  if (!Array.isArray(value.captions) || !Array.isArray(value.items)) {
    throw new Error(`${source}: faltam captions ou items`);
  }
  const invalidCaption = value.captions.find(
    (caption) => !isCaptionBlock(caption),
  );
  if (invalidCaption !== undefined) {
    throw new Error(
      `${source}: bloco de legenda inválido ${JSON.stringify(invalidCaption)}`,
    );
  }
  const invalidItem = value.items.find((item) => !isMotionItem(item));
  if (invalidItem !== undefined) {
    throw new Error(`${source}: item inválido ${JSON.stringify(invalidItem)}`);
  }
  const accents = value.accents ?? [];
  if (!Array.isArray(accents)) {
    throw new Error(`${source}: accents precisa ser uma lista`);
  }
  const invalidAccent = accents.find((accent) => !isAccent(accent));
  if (invalidAccent !== undefined) {
    throw new Error(
      `${source}: accent inválido ${JSON.stringify(invalidAccent)}`,
    );
  }
  return {
    cuts: value.cuts,
    duration_frames: value.duration_frames as number,
    captions: value.captions as CaptionBlock[],
    items: value.items as MotionItem[],
    accents: accents as Accent[],
    screens: parseScreens(value.screens, source),
  };
};

export const loadMotionPlan = async (
  planFile: string,
  signal: AbortSignal | null,
): Promise<MotionPlan> =>
  parseMotionPlan(await fetchStaticJson(planFile, signal), planFile);
