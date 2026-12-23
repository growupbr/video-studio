import { fetchStaticJson, isRecord } from "../static-json";

export type FaceBox = {
  center_x: number;
  center_y: number;
  width: number;
  height: number;
};

type FaceSample = {
  frame: number;
  face: FaceBox | null;
};

export type FaceTrack = {
  fps: number;
  every: number;
  samples: FaceSample[];
};

const isUnit = (value: unknown): value is number =>
  typeof value === "number" && value >= 0 && value <= 1;

const isFaceBox = (value: unknown): value is FaceBox =>
  isRecord(value) &&
  isUnit(value.center_x) &&
  isUnit(value.center_y) &&
  isUnit(value.width) &&
  isUnit(value.height);

const isFaceSample = (
  value: unknown,
  index: number,
  every: number,
): value is FaceSample =>
  isRecord(value) &&
  value.frame === index * every &&
  (value.face === null || isFaceBox(value.face));

export const parseFaceTrack = (value: unknown, source: string): FaceTrack => {
  if (!isRecord(value)) {
    throw new Error(`${source}: o rastro de rosto não é um objeto`);
  }
  if (typeof value.fps !== "number" || value.fps <= 0) {
    throw new Error(`${source}: fps precisa ser positivo`);
  }
  if (!Number.isInteger(value.every) || (value.every as number) <= 0) {
    throw new Error(`${source}: every precisa ser um inteiro positivo`);
  }
  const every = value.every as number;
  if (!Array.isArray(value.samples)) {
    throw new Error(`${source}: faltam samples`);
  }
  const invalidIndex = value.samples.findIndex(
    (sample, index) => !isFaceSample(sample, index, every),
  );
  if (invalidIndex !== -1) {
    throw new Error(
      `${source}: amostra inválida ${JSON.stringify(value.samples[invalidIndex])}`,
    );
  }
  const samples = (value.samples as FaceSample[]).map((sample) => ({
    frame: sample.frame,
    face:
      sample.face === null
        ? null
        : {
            center_x: sample.face.center_x,
            center_y: sample.face.center_y,
            width: sample.face.width,
            height: sample.face.height,
          },
  }));
  return { fps: value.fps, every, samples };
};

export const loadFaceTrack = async (
  file: string,
  signal: AbortSignal | null,
): Promise<FaceTrack> =>
  parseFaceTrack(await fetchStaticJson(file, signal), file);

const faceOfSample = (track: FaceTrack, index: number): FaceBox | null =>
  index >= 0 && index < track.samples.length ? track.samples[index].face : null;

export const faceAt = (
  track: FaceTrack,
  sourceFrame: number,
): FaceBox | null => {
  const nearest = Math.min(
    Math.max(Math.round(sourceFrame / track.every), 0),
    track.samples.length - 1,
  );
  return (
    faceOfSample(track, nearest) ??
    faceOfSample(track, nearest - 1) ??
    faceOfSample(track, nearest + 1)
  );
};
