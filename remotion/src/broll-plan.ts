import { cameraFrameAt, CameraPlan } from "./camera-plan";
import { fetchStaticJson, isRecord } from "./static-json";

export const PANEL_HEIGHT_RATIO = 0.5;

export type BrollLayout = "split" | "full";

export type BrollItem = {
  id: string;
  src: string;
  start_frame: number;
  end_frame: number;
  trim_before_frames: number;
  layout: BrollLayout;
};

export type BrollPlan = {
  cuts: string;
  duration_frames: number;
  person_face_y: number;
  items: BrollItem[];
};

const isBrollLayout = (value: unknown): value is BrollLayout =>
  value === "split" || value === "full";

const isBrollItem = (value: unknown): value is Omit<BrollItem, "layout"> =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.src === "string" &&
  Number.isInteger(value.start_frame) &&
  Number.isInteger(value.end_frame) &&
  (value.end_frame as number) > (value.start_frame as number) &&
  Number.isInteger(value.trim_before_frames) &&
  (value.trim_before_frames as number) >= 0 &&
  (value.layout === undefined || isBrollLayout(value.layout));

const isOrderedWithoutOverlap = (items: BrollItem[]): boolean =>
  items.every(
    (item, index) =>
      index === 0 || item.start_frame >= items[index - 1].end_frame,
  );

export const parseBrollPlan = (value: unknown, source: string): BrollPlan => {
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
    typeof value.person_face_y !== "number" ||
    value.person_face_y <= 0 ||
    value.person_face_y >= 1
  ) {
    throw new Error(`${source}: person_face_y precisa estar entre 0 e 1`);
  }
  if (!Array.isArray(value.items)) {
    throw new Error(`${source}: faltam items`);
  }
  const invalidItem = value.items.find((item) => !isBrollItem(item));
  if (invalidItem !== undefined) {
    throw new Error(`${source}: item inválido ${JSON.stringify(invalidItem)}`);
  }
  const items = value.items.map(
    (item: Omit<BrollItem, "layout"> & { layout?: BrollLayout }) => ({
      ...item,
      layout: item.layout ?? "split",
    }),
  );
  if (!isOrderedWithoutOverlap(items)) {
    throw new Error(
      `${source}: os itens precisam estar em ordem e sem sobreposição`,
    );
  }
  return {
    cuts: value.cuts,
    duration_frames: value.duration_frames as number,
    person_face_y: value.person_face_y,
    items,
  };
};

export const activeBrollItem = (
  plan: BrollPlan,
  frame: number,
): BrollItem | null =>
  plan.items.find(
    (item) => frame >= item.start_frame && frame < item.end_frame,
  ) ?? null;

export const loadBrollPlan = async (
  planFile: string,
  signal: AbortSignal | null,
): Promise<BrollPlan> =>
  parseBrollPlan(await fetchStaticJson(planFile, signal), planFile);

const faceCenterY = (
  plan: BrollPlan,
  camera: CameraPlan | null,
  frame: number,
  height: number,
): number => {
  const faceY = plan.person_face_y * height;
  if (camera === null) {
    return faceY;
  }
  const cameraFrame = cameraFrameAt(camera, frame);
  return (
    (faceY - height / 2) * cameraFrame.scale +
    height / 2 +
    cameraFrame.y * height
  );
};

export const personShiftAt = (
  plan: BrollPlan,
  camera: CameraPlan | null,
  frame: number,
  height: number,
  panelPresence: number,
): number => {
  const weight =
    activeBrollItem(plan, frame)?.layout === "split" ? 1 : panelPresence;
  if (weight === 0) {
    return 0;
  }
  return (
    weight *
    ((height * PANEL_HEIGHT_RATIO) / 2 -
      faceCenterY(plan, camera, frame, height))
  );
};
