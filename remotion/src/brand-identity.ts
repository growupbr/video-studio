import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

export const colors = {
  accent: "#2563EB",
  surface: "#0A0A0A",
  text: "#FAFAFA",
  muted: "#737373",
  panel: "#141414",
  line: "#262626",
};

const CAPTION_WEIGHT = "800";

const inter = loadInter("normal", {
  weights: ["700", CAPTION_WEIGHT],
  subsets: ["latin"],
}).fontFamily;

const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["500"],
  subsets: ["latin"],
}).fontFamily;

export const fonts = {
  title: inter,
  caption: inter,
  captionWeight: Number(CAPTION_WEIGHT),
  mono: jetBrainsMono,
};

export const videoGrade = "none";
