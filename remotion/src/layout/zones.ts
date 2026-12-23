import { activeBrollItem, BrollPlan, personShiftAt } from "../broll-plan";
import { captionStyle } from "../brand-style";
import { cameraFrameAt, CameraPlan } from "../camera-plan";
import { CutPlan, sourceFrameAt } from "../cut-plan";
import { CaptionBlock, MotionItem, panelPresenceAt } from "../motion-plan";
import { FaceBox, faceAt, FaceTrack } from "./face-track";
import { inflate, Rect } from "./geometry";

export const FACE_MARGIN = 0.15;

export type ZoneKind = "face" | "caption" | "item";

export type Zone = {
  kind: ZoneKind;
  rect: Rect;
};

export type Scene = {
  cuts: CutPlan;
  faces: FaceTrack | null;
  camera: CameraPlan | null;
  broll: BrollPlan | null;
  captions: CaptionBlock[];
  panels: readonly MotionItem[];
  fps: number;
  totalFrames: number;
  width: number;
  height: number;
};

const sourceRect = (face: FaceBox, scene: Scene): Rect => ({
  left: (face.center_x - face.width / 2) * scene.width,
  top: (face.center_y - face.height / 2) * scene.height,
  width: face.width * scene.width,
  height: face.height * scene.height,
});

const throughCamera = (rect: Rect, scene: Scene, frame: number): Rect => {
  if (scene.camera === null) {
    return rect;
  }
  const camera = cameraFrameAt(scene.camera, frame);
  const centerX = scene.width / 2;
  const centerY = scene.height / 2;
  return {
    left:
      centerX + camera.x * scene.width + camera.scale * (rect.left - centerX),
    top:
      centerY + camera.y * scene.height + camera.scale * (rect.top - centerY),
    width: rect.width * camera.scale,
    height: rect.height * camera.scale,
  };
};

const faceZoneAt = (scene: Scene, frame: number): Zone | null => {
  if (scene.faces === null) {
    return null;
  }
  if (
    scene.broll !== null &&
    activeBrollItem(scene.broll, frame)?.layout === "full"
  ) {
    return null;
  }
  const sourceFrame = sourceFrameAt(scene.cuts, frame);
  if (sourceFrame === null) {
    return null;
  }
  const face = faceAt(scene.faces, sourceFrame);
  if (face === null) {
    return null;
  }
  const projected = throughCamera(sourceRect(face, scene), scene, frame);
  const shift =
    scene.broll === null
      ? 0
      : personShiftAt(
          scene.broll,
          scene.camera,
          frame,
          scene.height,
          panelPresenceAt(scene.panels, frame, scene.fps, scene.totalFrames),
        );
  return {
    kind: "face",
    rect: inflate({ ...projected, top: projected.top + shift }, FACE_MARGIN),
  };
};

const captionBand = (scene: Scene): Rect => {
  const height =
    captionStyle.fontSize * captionStyle.lineHeight * captionStyle.maxLines;
  return {
    left: captionStyle.side,
    top: captionStyle.centerY - height / 2,
    width: scene.width - 2 * captionStyle.side,
    height,
  };
};

const captionOnScreen = (
  captions: CaptionBlock[],
  startFrame: number,
  endFrame: number,
): boolean =>
  captions.some(
    (block) => block.start_frame < endFrame && startFrame < block.end_frame,
  );

export const occupiedZones = (
  scene: Scene,
  startFrame: number,
  endFrame: number,
): Zone[] => {
  const zones: Zone[] = [];
  for (let frame = startFrame; frame < endFrame; frame += 1) {
    const face = faceZoneAt(scene, frame);
    if (face !== null) {
      zones.push(face);
    }
  }
  if (captionOnScreen(scene.captions, startFrame, endFrame)) {
    zones.push({ kind: "caption", rect: captionBand(scene) });
  }
  return zones;
};
