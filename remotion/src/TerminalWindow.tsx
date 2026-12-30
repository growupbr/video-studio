import { interpolate, useVideoConfig } from "remotion";
import { colors, fonts } from "./brand-identity";
import { enterSpring } from "./motion/timeline";
import { RevealRow } from "./RevealRow";
import { toneStyle } from "./row-tone";
import { TerminalRow, TerminalShot } from "./screen-plan";
import { typedLength } from "./stage-layout";

const TYPE_RATE = 1.1;
const CARET_BLINK_FRAMES = 12;
const FONT_SIZE = 46;
const PADDING = 48;
const ROW_GAP = 30;
const RESULT_POP_FROM = 1.25;
const PENDING_MARK = "…";

const Caret: React.FC<{ visible: boolean }> = ({ visible }) => (
  <span
    style={{
      display: "inline-block",
      width: FONT_SIZE * 0.55,
      height: FONT_SIZE * 1.1,
      marginLeft: 4,
      verticalAlign: "middle",
      backgroundColor: colors.accent,
      opacity: visible ? 1 : 0,
    }}
  />
);

const ResultText: React.FC<{ row: TerminalRow; frame: number }> = ({
  row,
  frame,
}) => {
  const { fps } = useVideoConfig();
  if (frame < row.result_frame) {
    return <span style={{ color: colors.muted }}>{PENDING_MARK}</span>;
  }
  const progress = enterSpring(frame, row.result_frame, fps, "snappy");
  return (
    <span
      style={{
        ...toneStyle(row.tone),
        display: "inline-block",
        transform: `scale(${interpolate(progress, [0, 1], [RESULT_POP_FROM, 1])})`,
        transformOrigin: "right center",
      }}
    >
      {row.result}
    </span>
  );
};

export const TerminalWindow: React.FC<{
  shot: TerminalShot;
  frame: number;
}> = ({ shot, frame }) => {
  const typed = typedLength(shot.command, frame, shot.command_frame, TYPE_RATE);
  const typing = typed < shot.command.length;
  const waiting = shot.rows.every((row) => frame < row.frame);
  const caretVisible =
    typing || Math.floor(frame / CARET_BLINK_FRAMES) % 2 === 0;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: PADDING,
        display: "flex",
        flexDirection: "column",
        gap: ROW_GAP,
        backgroundColor: colors.surface,
        color: colors.text,
        fontFamily: fonts.mono,
        fontWeight: 500,
        fontSize: FONT_SIZE,
        lineHeight: 1.3,
      }}
    >
      <div>
        <span style={{ color: colors.accent }}>{"> "}</span>
        {shot.command.slice(0, typed)}
        {frame >= shot.command_frame && (typing || waiting) && (
          <Caret visible={caretVisible} />
        )}
      </div>
      {shot.rows.map((row) => (
        <RevealRow
          key={row.frame}
          frame={frame}
          startFrame={row.frame}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: ROW_GAP,
            borderBottom: `2px solid ${colors.line}`,
          }}
        >
          <span>{row.label}</span>
          <ResultText row={row} frame={frame} />
        </RevealRow>
      ))}
    </div>
  );
};
