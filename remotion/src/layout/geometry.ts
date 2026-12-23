export type Rect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export const intersects = (first: Rect, second: Rect): boolean =>
  first.left < second.left + second.width &&
  second.left < first.left + first.width &&
  first.top < second.top + second.height &&
  second.top < first.top + first.height;

export const inflate = (rect: Rect, ratio: number): Rect => ({
  left: rect.left - rect.width * ratio,
  top: rect.top - rect.height * ratio,
  width: rect.width * (1 + 2 * ratio),
  height: rect.height * (1 + 2 * ratio),
});
