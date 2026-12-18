import { fetchStaticJson, isRecord } from "./static-json";

export type CameraFrame = {
  scale: number;
  x: number;
  y: number;
};

export type CameraPlan = {
  cuts: string;
  duration_frames: number;
  frames: CameraFrame[];
};

const isCameraFrame = (value: unknown): value is CameraFrame =>
  isRecord(value) &&
  typeof value.scale === "number" &&
  value.scale >= 1 &&
  typeof value.x === "number" &&
  typeof value.y === "number";

const parseCameraPlan = (value: unknown, source: string): CameraPlan => {
  if (!isRecord(value)) {
    throw new Error(`${source}: o plano não é um objeto`);
  }
  if (
    typeof value.cuts !== "string" ||
    !Number.isInteger(value.duration_frames)
  ) {
    throw new Error(`${source}: faltam cuts ou duration_frames`);
  }
  if (
    !Array.isArray(value.frames) ||
    value.frames.length !== value.duration_frames
  ) {
    throw new Error(`${source}: frames não cobre duration_frames`);
  }
  const invalidFrame = value.frames.find((frame) => !isCameraFrame(frame));
  if (invalidFrame !== undefined) {
    throw new Error(
      `${source}: quadro de câmera inválido ${JSON.stringify(invalidFrame)}`,
    );
  }
  return {
    cuts: value.cuts,
    duration_frames: value.duration_frames as number,
    frames: value.frames as CameraFrame[],
  };
};

export const loadCameraPlan = async (
  planFile: string,
  signal: AbortSignal | null,
): Promise<CameraPlan> =>
  parseCameraPlan(await fetchStaticJson(planFile, signal), planFile);

export const cameraFrameAt = (plan: CameraPlan, frame: number): CameraFrame =>
  plan.frames[Math.min(Math.floor(frame), plan.frames.length - 1)];
