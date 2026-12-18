import { interpolate, Sequence, useCurrentFrame } from "remotion";
import { colors, fonts } from "./brand-identity";
import { safeZone, timing } from "./brand-style";
import { CaptionBlock, CaptionWord } from "./motion-plan";

const CAPTION_CENTER_Y = 1344;
const POP_FRAMES = 4;
const EMPHASIS_POP_FROM = 1.25;

const popScale = (frame: number, from: number): number =>
  interpolate(frame, [0, POP_FRAMES], [from, 1], {
    easing: timing.enterEasing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

const Word: React.FC<{ word: CaptionWord; localFrame: number }> = ({
  word,
  localFrame,
}) => {
  if (!word.keyword && word.emphasis) {
    return (
      <span
        style={{
          display: "inline-block",
          padding: "0 4px",
          color: colors.accent,
          transform: `scale(${popScale(localFrame, EMPHASIS_POP_FROM)})`,
        }}
      >
        {word.text}
      </span>
    );
  }
  if (!word.keyword) {
    return <span style={{ padding: "0 4px" }}>{word.text}</span>;
  }
  return (
    <span
      style={{
        display: "inline-block",
        padding: "0 14px",
        borderRadius: 14,
        backgroundColor: colors.accent,
        color: colors.surface,
        transform: `scale(${popScale(localFrame, 1.18)})`,
      }}
    >
      {word.text}
    </span>
  );
};

const CaptionBlockView: React.FC<{ block: CaptionBlock }> = ({ block }) => {
  const frame = useCurrentFrame();
  const spoken = block.words.filter(
    (word) => word.start_frame - block.start_frame <= frame,
  );
  return (
    <div
      style={{
        position: "absolute",
        top: CAPTION_CENTER_Y,
        left: safeZone.right,
        right: safeZone.right,
        display: "flex",
        justifyContent: "center",
        transform: "translateY(-50%)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: 10,
          padding: "16px 26px",
          borderRadius: 22,
          backgroundColor: colors.surface,
          color: colors.text,
          fontFamily: fonts.caption,
          fontWeight: 800,
          fontSize: 66,
          lineHeight: 1.15,
          transform: `scale(${popScale(frame, 0.9)})`,
        }}
      >
        {spoken.map((word) => (
          <Word
            key={word.start_frame}
            word={word}
            localFrame={frame - (word.start_frame - block.start_frame)}
          />
        ))}
      </div>
    </div>
  );
};

export const Captions: React.FC<{ blocks: CaptionBlock[] }> = ({ blocks }) => (
  <>
    {blocks.map((block) => (
      <Sequence
        key={block.start_frame}
        name={block.words.map((word) => word.text).join(" ")}
        from={block.start_frame}
        durationInFrames={block.end_frame - block.start_frame}
      >
        <CaptionBlockView block={block} />
      </Sequence>
    ))}
  </>
);
