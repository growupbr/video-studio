import {
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { AccentEmoji } from "./AccentIcon";
import { colors, fonts } from "./brand-identity";
import { captionStyle } from "./brand-style";
import { CaptionBlock, CaptionWord } from "./motion-plan";
import { enterSpring } from "./motion/timeline";
import { Screen, stagePresenceAt } from "./screen-plan";
import { captionCenterY } from "./stage-layout";

const CAPTION_SHADOW =
  "0 2px 4px rgba(0, 0, 0, 0.85), 0 0 18px rgba(0, 0, 0, 0.55)";
const EMPHASIS_POP_FROM = 1.14;
const KEYWORD_POP_FROM = 1.18;
const BLOCK_POP_FROM = 0.9;
const ICON_SCALE = 1.25;
const ICON_POP_FROM = 0.3;

const settle = (progress: number, from: number, to: number): number =>
  interpolate(progress, [0, 1], [from, to]);

const WordText: React.FC<{ word: CaptionWord; progress: number }> = ({
  word,
  progress,
}) => {
  if (word.keyword) {
    return (
      <span
        style={{
          display: "inline-block",
          padding: "0 14px",
          borderRadius: 14,
          backgroundColor: colors.accent,
          color: colors.surface,
          textShadow: "none",
          transform: `scale(${settle(progress, KEYWORD_POP_FROM, 1)})`,
          transformOrigin: "left center",
        }}
      >
        {word.text}
      </span>
    );
  }
  if (word.emphasis) {
    return (
      <span
        style={{
          display: "inline-block",
          padding: "0 4px",
          color: colors.accent,
          transform: `scale(${settle(progress, EMPHASIS_POP_FROM, 1)})`,
          transformOrigin: "left center",
        }}
      >
        {word.text}
      </span>
    );
  }
  return <span style={{ padding: "0 4px" }}>{word.text}</span>;
};

const Word: React.FC<{ word: CaptionWord; progress: number }> = ({
  word,
  progress,
}) => {
  if (word.icon === undefined) {
    return <WordText word={word} progress={progress} />;
  }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <WordText word={word} progress={progress} />
      <span
        style={{
          display: "inline-block",
          transform: `scale(${settle(progress, ICON_POP_FROM, 1)})`,
          filter: "drop-shadow(0 4px 10px rgba(0, 0, 0, 0.55))",
        }}
      >
        <AccentEmoji
          icon={word.icon}
          size={Math.round(captionStyle.fontSize * ICON_SCALE)}
        />
      </span>
    </span>
  );
};

const CaptionBlockView: React.FC<{
  block: CaptionBlock;
  screens: readonly Screen[];
  totalFrames: number;
}> = ({ block, screens, totalFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const presence = stagePresenceAt(
    screens,
    frame + block.start_frame,
    fps,
    totalFrames,
  );
  const spoken = block.words.filter(
    (word) => word.start_frame - block.start_frame <= frame,
  );
  return (
    <div
      style={{
        position: "absolute",
        top: captionCenterY(presence),
        left: captionStyle.side,
        right: captionStyle.side,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
        color: colors.text,
        fontFamily: fonts.caption,
        fontWeight: fonts.captionWeight,
        fontSize: captionStyle.fontSize,
        lineHeight: captionStyle.lineHeight,
        textShadow: CAPTION_SHADOW,
        transform: `translateY(-50%) scale(${settle(enterSpring(frame, 0, fps, "snappy"), BLOCK_POP_FROM, 1)})`,
      }}
    >
      {spoken.map((word) => (
        <Word
          key={word.start_frame}
          word={word}
          progress={enterSpring(
            frame,
            word.start_frame - block.start_frame,
            fps,
            "snappy",
          )}
        />
      ))}
    </div>
  );
};

export const Captions: React.FC<{
  blocks: CaptionBlock[];
  screens: readonly Screen[];
  totalFrames: number;
}> = ({ blocks, screens, totalFrames }) => (
  <>
    {blocks.map((block) => (
      <Sequence
        key={block.start_frame}
        name={block.words.map((word) => word.text).join(" ")}
        from={block.start_frame}
        durationInFrames={block.end_frame - block.start_frame}
      >
        <CaptionBlockView
          block={block}
          screens={screens}
          totalFrames={totalFrames}
        />
      </Sequence>
    ))}
  </>
);
