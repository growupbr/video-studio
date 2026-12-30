import { colors, fonts } from "./brand-identity";
import { RevealRow } from "./RevealRow";
import { toneStyle } from "./row-tone";
import { ChatShot } from "./screen-plan";
import { typedLength } from "./stage-layout";

const TYPE_RATE = 1.4;
const PADDING = 48;
const QUESTION_SIZE = 44;
const TAB_SIZE = 38;
const ANSWER_SIZE = 50;
const ACCENT_BAR = 8;

export const ChatWindow: React.FC<{ shot: ChatShot; frame: number }> = ({
  shot,
  frame,
}) => {
  const typed = typedLength(
    shot.question,
    frame,
    shot.question_frame,
    TYPE_RATE,
  );
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: PADDING,
        display: "flex",
        flexDirection: "column",
        gap: 28,
        backgroundColor: colors.surface,
        color: colors.text,
        fontFamily: fonts.caption,
        fontWeight: fonts.captionWeight,
      }}
    >
      {frame >= shot.question_frame && (
        <div
          style={{
            alignSelf: "flex-end",
            maxWidth: "82%",
            padding: "20px 28px",
            borderRadius: 28,
            backgroundColor: colors.line,
            fontSize: QUESTION_SIZE,
            lineHeight: 1.25,
          }}
        >
          {shot.question.slice(0, typed)}
        </div>
      )}
      <div style={{ display: "flex", gap: 16 }}>
        {shot.tabs.map((tab) => (
          <RevealRow
            key={tab.frame}
            frame={frame}
            startFrame={tab.frame}
            style={{
              padding: "8px 24px",
              borderRadius: 999,
              border: `3px solid ${toneStyle(tab.tone).color}`,
              fontFamily: fonts.mono,
              fontWeight: 500,
              fontSize: TAB_SIZE,
              ...toneStyle(tab.tone),
            }}
          >
            {tab.text}
          </RevealRow>
        ))}
      </div>
      {shot.answers.map((answer) => (
        <RevealRow
          key={answer.frame}
          frame={frame}
          startFrame={answer.frame}
          style={{
            padding: "14px 24px",
            borderLeft: `${ACCENT_BAR}px solid ${answer.tone === "accent" ? colors.accent : colors.line}`,
            fontSize: ANSWER_SIZE,
            ...toneStyle(answer.tone),
          }}
        >
          {answer.text}
        </RevealRow>
      ))}
    </div>
  );
};
