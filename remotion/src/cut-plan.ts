import { decibelsToGain } from "./sound-plan";
import { fetchStaticJson, isRecord } from "./static-json";

export const BREATH_GAIN_DB = -24;
const FADE_FRAMES = 1;

type FrameSpan = [number, number];

export type CutClip = {
  id: string;
  segment: number;
  start_frame: number;
  end_frame: number;
  text: string;
  breaths: FrameSpan[];
};

export type CutPlan = {
  video: string;
  fps: number;
  duration_frames: number;
  clips: CutClip[];
};

const isFrameSpan = (value: unknown, length: number): value is FrameSpan =>
  Array.isArray(value) &&
  value.length === 2 &&
  Number.isInteger(value[0]) &&
  Number.isInteger(value[1]) &&
  value[0] >= 0 &&
  value[0] < value[1] &&
  value[1] <= length;

const hasValidBreaths = (value: Record<string, unknown>): boolean => {
  if (value.breaths === undefined) {
    return true;
  }
  const length = (value.end_frame as number) - (value.start_frame as number);
  return (
    Array.isArray(value.breaths) &&
    value.breaths.every((span) => isFrameSpan(span, length))
  );
};

const isCutClip = (value: unknown): value is CutClip =>
  isRecord(value) &&
  typeof value.id === "string" &&
  Number.isInteger(value.start_frame) &&
  Number.isInteger(value.end_frame) &&
  (value.end_frame as number) > (value.start_frame as number) &&
  hasValidBreaths(value);

const parseCutPlan = (value: unknown, source: string): CutPlan => {
  if (!isRecord(value)) {
    throw new Error(`${source}: o plano não é um objeto`);
  }
  if (
    typeof value.video !== "string" ||
    typeof value.fps !== "number" ||
    !Array.isArray(value.clips)
  ) {
    throw new Error(`${source}: faltam video, fps ou clips`);
  }
  const invalid = value.clips.find((clip) => !isCutClip(clip));
  if (invalid !== undefined) {
    throw new Error(`${source}: trecho inválido ${JSON.stringify(invalid)}`);
  }
  const clips = (value.clips as CutClip[]).map((clip) => ({
    ...clip,
    breaths: clip.breaths ?? [],
  }));
  return {
    video: value.video,
    fps: value.fps,
    clips,
    duration_frames: clips.reduce(
      (total, clip) => total + clip.end_frame - clip.start_frame,
      0,
    ),
  };
};

export const loadCutPlan = async (
  planFile: string,
  signal: AbortSignal | null,
): Promise<CutPlan> =>
  parseCutPlan(await fetchStaticJson(planFile, signal), planFile);

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

const insideBreath = (frame: number, clip: CutClip): boolean => {
  const whole = Math.floor(frame);
  return clip.breaths.some(([start, end]) => whole >= start && whole < end);
};

export const clipGain = (frame: number, clip: CutClip): number => {
  const length = clip.end_frame - clip.start_frame;
  const edges =
    clamp(frame / FADE_FRAMES) * clamp((length - 1 - frame) / FADE_FRAMES);
  return insideBreath(frame, clip)
    ? edges * decibelsToGain(BREATH_GAIN_DB)
    : edges;
};

export const sourceFrameAt = (
  plan: CutPlan,
  planFrame: number,
): number | null => {
  let remaining = Math.floor(planFrame);
  for (const clip of plan.clips) {
    const length = clip.end_frame - clip.start_frame;
    if (remaining < length) {
      return clip.start_frame + remaining;
    }
    remaining -= length;
  }
  return null;
};
