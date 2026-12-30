import { Lottie, LottieAnimationData } from "@remotion/lottie";
import { useEffect, useState } from "react";
import {
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Accent, AccentSymbol } from "./motion-plan";
import { enterSpring, exitProgress } from "./motion/timeline";
import { fetchStaticJson, isRecord } from "./static-json";

export const ACCENT_SIZE = 220;

const ACCENT_FILES: Record<AccentSymbol, string> = {
  cup: "assets/emoji/cup_2615.json",
  plane: "assets/emoji/plane_2708.json",
  books: "assets/emoji/books_1f4da.json",
};

const isLottieAnimationData = (value: unknown): value is LottieAnimationData =>
  isRecord(value) &&
  typeof value.fr === "number" &&
  typeof value.w === "number" &&
  typeof value.h === "number" &&
  typeof value.op === "number";

const useLottieFile = (file: string): LottieAnimationData | null => {
  const [handle] = useState(() => delayRender(`lottie ${file}`));
  const [animationData, setAnimationData] =
    useState<LottieAnimationData | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchStaticJson(file, controller.signal)
      .then((json) => {
        if (!isLottieAnimationData(json)) {
          throw new Error(`${file}: não é uma animação Lottie`);
        }
        setAnimationData(json);
        continueRender(handle);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          cancelRender(error);
        }
      });
    return () => controller.abort();
  }, [file, handle]);
  return animationData;
};

export const AccentEmoji: React.FC<{ icon: AccentSymbol; size: number }> = ({
  icon,
  size,
}) => {
  const animationData = useLottieFile(ACCENT_FILES[icon]);
  return (
    <div style={{ width: size, height: size }}>
      {animationData !== null && <Lottie animationData={animationData} loop />}
    </div>
  );
};

export const AccentIcon: React.FC<{
  accent: Accent;
  totalFrames: number;
  left: number;
  top: number;
}> = ({ accent, totalFrames, left, top }) => {
  const frame = useCurrentFrame() + accent.start_frame;
  const { fps } = useVideoConfig();
  const enter = enterSpring(frame, accent.start_frame, fps, "playful");
  const exit = exitProgress(frame, accent.end_frame, totalFrames);
  const scale =
    interpolate(enter, [0, 1], [0.4, 1]) * interpolate(exit, [0, 1], [1, 0.7]);
  const rotation = interpolate(enter, [0, 1], [-14, 0]);
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        opacity: Math.min(enter, 1) * (1 - exit),
        transform: `scale(${scale}) rotate(${rotation}deg)`,
        filter: "drop-shadow(0 10px 24px rgba(0, 0, 0, 0.45))",
      }}
    >
      <AccentEmoji icon={accent.icon} size={ACCENT_SIZE} />
    </div>
  );
};
