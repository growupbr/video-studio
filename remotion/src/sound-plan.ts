import { fetchStaticJson, isRecord } from "./static-json";

export type SoundEffect = {
  id: string;
  src: string;
  start_frame: number;
  gain_db: number;
};

export type SoundPlan = {
  cuts: string;
  duration_frames: number;
  voice_gain_db: number;
  sfx: SoundEffect[];
};

const MAX_VOICE_GAIN_DB = 20;
const MIN_SFX_GAIN_DB = -60;
const MAX_SFX_GAIN_DB = 6;

const parseSoundEffect = (
  value: unknown,
  durationFrames: number,
  source: string,
): SoundEffect => {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.src !== "string"
  ) {
    throw new Error(`${source}: sfx sem id ou src`);
  }
  if (
    !Number.isInteger(value.start_frame) ||
    (value.start_frame as number) < 0 ||
    (value.start_frame as number) >= durationFrames
  ) {
    throw new Error(`${source}: ${value.id} com start_frame fora do vídeo`);
  }
  if (
    typeof value.gain_db !== "number" ||
    value.gain_db < MIN_SFX_GAIN_DB ||
    value.gain_db > MAX_SFX_GAIN_DB
  ) {
    throw new Error(
      `${source}: ${value.id} com gain_db fora de ${MIN_SFX_GAIN_DB} a ${MAX_SFX_GAIN_DB} dB`,
    );
  }
  return {
    id: value.id,
    src: value.src,
    start_frame: value.start_frame as number,
    gain_db: value.gain_db,
  };
};

const parseSoundPlan = (value: unknown, source: string): SoundPlan => {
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
    !isRecord(value.voice) ||
    typeof value.voice.gain_db !== "number" ||
    !Number.isFinite(value.voice.gain_db)
  ) {
    throw new Error(`${source}: falta voice.gain_db`);
  }
  if (Math.abs(value.voice.gain_db) > MAX_VOICE_GAIN_DB) {
    throw new Error(
      `${source}: voice.gain_db fora de ±${MAX_VOICE_GAIN_DB} dB`,
    );
  }
  if (!Array.isArray(value.sfx)) {
    throw new Error(`${source}: falta a lista sfx`);
  }
  const durationFrames = value.duration_frames as number;
  return {
    cuts: value.cuts,
    duration_frames: durationFrames,
    voice_gain_db: value.voice.gain_db,
    sfx: value.sfx.map((effect) =>
      parseSoundEffect(effect, durationFrames, source),
    ),
  };
};

export const loadSoundPlan = async (
  planFile: string,
  signal: AbortSignal | null,
): Promise<SoundPlan> =>
  parseSoundPlan(await fetchStaticJson(planFile, signal), planFile);

export const decibelsToGain = (decibels: number): number =>
  10 ** (decibels / 20);

export const voiceVolume = (plan: SoundPlan | null): number =>
  plan === null ? 1 : decibelsToGain(plan.voice_gain_db);
