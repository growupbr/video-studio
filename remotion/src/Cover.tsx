import { AbsoluteFill, Img, staticFile } from "remotion";
import { colors, fonts } from "./brand-identity";
import {
  COVER_MARGIN,
  coverPlacement,
  CoverLine,
  FRAME_HEIGHT,
  GRID_CROP,
  parseCoverLines,
} from "./cover-plan";

export type CoverProps = {
  imageFile: string;
  lines: CoverLine[];
  faceCenterY: number;
};

const CoverPill: React.FC<{ line: CoverLine }> = ({ line }) => (
  <div
    style={{
      alignSelf: "center",
      padding: line.accent ? "12px 34px" : "14px 30px",
      borderRadius: 22,
      backgroundColor: line.accent ? colors.accent : colors.surface,
      color: line.accent ? colors.surface : colors.text,
      fontFamily: fonts.title,
      fontWeight: 800,
      fontSize: line.accent ? 128 : 84,
      whiteSpace: "nowrap",
      lineHeight: 1.05,
      textAlign: "center",
    }}
  >
    {line.text}
  </div>
);

export const Cover: React.FC<CoverProps> = ({
  imageFile,
  lines,
  faceCenterY,
}) => {
  const placement = coverPlacement(faceCenterY);
  const gridBottom = FRAME_HEIGHT - GRID_CROP.top - GRID_CROP.height;
  const textPosition =
    placement === "top"
      ? { top: GRID_CROP.top + COVER_MARGIN }
      : { bottom: gridBottom + COVER_MARGIN };
  return (
    <AbsoluteFill style={{ backgroundColor: colors.surface }}>
      <Img
        src={staticFile(imageFile)}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
      <div
        style={{
          position: "absolute",
          left: COVER_MARGIN,
          right: COVER_MARGIN,
          display: "flex",
          flexDirection: "column",
          gap: 20,
          ...textPosition,
        }}
      >
        {parseCoverLines(lines).map((line) => (
          <CoverPill key={line.text} line={line} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
