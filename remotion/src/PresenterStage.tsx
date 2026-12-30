import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { colors } from "./brand-identity";
import { Screen, stagePresenceAt } from "./screen-plan";
import { presenterFrame, stageLayout } from "./stage-layout";

const DOT_SIZE = 3;
const DOT_SPACING = 40;
const RING_WIDTH = 4;

export const PresenterStage: React.FC<{
  screens: readonly Screen[];
  totalFrames: number;
  children: React.ReactNode;
}> = ({ screens, totalFrames, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const presence = stagePresenceAt(screens, frame, fps, totalFrames);
  const { scale, translateX, translateY, inset, radius } =
    presenterFrame(presence);
  const { width, height } = stageLayout;
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          opacity: presence,
          backgroundColor: colors.surface,
          backgroundImage: `radial-gradient(${colors.line} ${DOT_SIZE}px, transparent ${DOT_SIZE}px)`,
          backgroundSize: `${DOT_SPACING}px ${DOT_SPACING}px`,
        }}
      />
      <AbsoluteFill
        style={{
          clipPath: `inset(${inset.top}px ${inset.right}px ${inset.bottom}px ${inset.left}px round ${radius}px)`,
        }}
      >
        <AbsoluteFill
          style={{
            transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
            transformOrigin: "0 0",
          }}
        >
          {children}
        </AbsoluteFill>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: inset.left - RING_WIDTH,
          top: inset.top - RING_WIDTH,
          width: width - inset.left - inset.right + RING_WIDTH * 2,
          height: height - inset.top - inset.bottom + RING_WIDTH * 2,
          borderRadius: radius + RING_WIDTH,
          border: `${RING_WIDTH}px solid ${colors.accent}`,
          opacity: presence,
        }}
      />
    </AbsoluteFill>
  );
};
