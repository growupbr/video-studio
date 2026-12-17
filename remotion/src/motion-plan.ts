import { fetchStaticJson, isRecord } from "./static-json";

export type CaptionWord = {
  text: string;
  start_frame: number;
  keyword: boolean;
  emphasis?: boolean;
};

export type CaptionBlock = {
  start_frame: number;
  end_frame: number;
  words: CaptionWord[];
};

export type MotionItemKind = "hook_title" | "list_card" | "cta_card";

export type MotionPart = {
  text: string;
  accent: boolean;
  start_frame: number;
};

export type MotionItem = {
  id: string;
  kind: MotionItemKind;
  start_frame: number;
  end_frame: number;
  parts: MotionPart[];
};

export type MotionPlan = {
  cuts: string;
  duration_frames: number;
  captions: CaptionBlock[];
  items: MotionItem[];
};

const MOTION_ITEM_KINDS: readonly string[] = [
  "hook_title",
  "list_card",
  "cta_card",
];

const isFrameRange = (value: Record<string, unknown>): boolean =>
  Number.isInteger(value.start_frame) &&
  Number.isInteger(value.end_frame) &&
  (value.end_frame as number) > (value.start_frame as number);

export const isCaptionWord = (value: unknown): value is CaptionWord =>
  isRecord(value) &&
  typeof value.text === "string" &&
  Number.isInteger(value.start_frame) &&
  typeof value.keyword === "boolean" &&
  (value.emphasis === undefined || typeof value.emphasis === "boolean");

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

const isMotionItem = (value: unknown): value is MotionItem =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.kind === "string" &&
  MOTION_ITEM_KINDS.includes(value.kind) &&
  isFrameRange(value) &&
  Array.isArray(value.parts) &&
  value.parts.every(isMotionPart);

const parseMotionPlan = (value: unknown, source: string): MotionPlan => {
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
  return {
    cuts: value.cuts,
    duration_frames: value.duration_frames as number,
    captions: value.captions as CaptionBlock[],
    items: value.items as MotionItem[],
  };
};

export const loadMotionPlan = async (
  planFile: string,
  signal: AbortSignal | null,
): Promise<MotionPlan> =>
  parseMotionPlan(await fetchStaticJson(planFile, signal), planFile);
