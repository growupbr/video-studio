import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

export const colors = {
  accent: "#2563EB",
  surface: "#0A0A0A",
  text: "#FAFAFA",
  muted: "#737373",
};

const CAPTION_WEIGHT = "800";

const inter = loadInter("normal", {
  weights: ["700", CAPTION_WEIGHT],
  subsets: ["latin"],
}).fontFamily;

export const fonts = {
  title: inter,
  caption: inter,
  captionWeight: Number(CAPTION_WEIGHT),
};

export const videoGrade = "none";
