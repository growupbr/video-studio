export const FRAME_HEIGHT = 1920;

export const GRID_CROP = { width: 1080, height: 1440, top: 240 };

export const COVER_MARGIN = 72;

const LOW_FACE_OFFSET = GRID_CROP.height * 0.1;

const MIN_WORDS = 2;
const MAX_WORDS = 3;

export type CoverLine = {
  text: string;
  accent: boolean;
};

export type CoverPlacement = "top" | "bottom";

export const coverPlacement = (faceCenterY: number): CoverPlacement => {
  if (!(faceCenterY >= 0 && faceCenterY <= 1)) {
    throw new Error(
      `faceCenterY precisa estar entre 0 e 1, veio ${faceCenterY}`,
    );
  }
  const windowCenter = GRID_CROP.top + GRID_CROP.height / 2;
  const facePixel = faceCenterY * FRAME_HEIGHT;
  return facePixel > windowCenter + LOW_FACE_OFFSET ? "top" : "bottom";
};

const wordCount = (text: string): number =>
  text.split(/\s+/).filter((word) => word.length > 0).length;

export const parseCoverLines = (lines: CoverLine[]): CoverLine[] => {
  if (lines.some((line) => wordCount(line.text) === 0)) {
    throw new Error("a capa tem uma linha vazia");
  }
  const total = lines.reduce((sum, line) => sum + wordCount(line.text), 0);
  if (total < MIN_WORDS || total > MAX_WORDS) {
    throw new Error(`a capa leva 2 ou 3 palavras, veio ${total}`);
  }
  return lines;
};
