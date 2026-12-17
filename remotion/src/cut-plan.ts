import { fetchStaticJson, isRecord } from "./static-json";

export type CutClip = {
  id: string;
  segment: number;
  start_frame: number;
  end_frame: number;
  text: string;
};

export type CutPlan = {
  video: string;
  fps: number;
  duration_frames: number;
  clips: CutClip[];
};

const isCutClip = (value: unknown): value is CutClip =>
  isRecord(value) &&
  typeof value.id === "string" &&
  Number.isInteger(value.start_frame) &&
  Number.isInteger(value.end_frame) &&
  (value.end_frame as number) > (value.start_frame as number);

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
  const clips = value.clips as CutClip[];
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
