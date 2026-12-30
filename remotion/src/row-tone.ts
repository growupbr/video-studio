import { colors } from "./brand-identity";
import { RowTone } from "./screen-plan";

export type ToneStyle = {
  color: string;
  textDecoration: "none" | "line-through";
};

export const toneStyle = (tone: RowTone): ToneStyle => {
  switch (tone) {
    case "normal":
      return { color: colors.text, textDecoration: "none" };
    case "accent":
      return { color: colors.accent, textDecoration: "none" };
    case "muted":
      return { color: colors.muted, textDecoration: "none" };
    case "strike":
      return { color: colors.muted, textDecoration: "line-through" };
  }
};
