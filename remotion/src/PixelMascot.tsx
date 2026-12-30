import { interpolate } from "remotion";
import { colors } from "./brand-identity";
import { LeadingLeg, mascotPose } from "./mascot-pose";

const GRID_WIDTH = 14;
const GRID_HEIGHT = 10;
const BODY = { left: 1, top: 0, width: 12, height: 5 };
const ARM_TOP = 2;
const ARM_HEIGHT = 2;
const EYE_COLUMNS = [3, 9];
const EYE_TOP = 1;
const LEG_TOP = BODY.top + BODY.height;
const LEG_HEIGHT = 3;
const LEGS: readonly { column: number; group: LeadingLeg }[] = [
  { column: 2, group: "outer" },
  { column: 4, group: "inner" },
  { column: 9, group: "inner" },
  { column: 11, group: "outer" },
];

export const PixelMascot: React.FC<{
  frame: number;
  arrival: number;
  cell: number;
}> = ({ frame, arrival, cell }) => {
  const pose = mascotPose(frame);
  const width = GRID_WIDTH * cell;
  const height = GRID_HEIGHT * cell;
  const groundTop = LEG_TOP + LEG_HEIGHT;
  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        opacity: Math.min(1, arrival * 1.5),
        transform: `scale(${interpolate(arrival, [0, 1], [0.3, 1])})`,
        transformOrigin: "center center",
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${GRID_WIDTH} ${GRID_HEIGHT}`}
        shapeRendering="crispEdges"
        style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
      >
        <ellipse
          cx={GRID_WIDTH / 2}
          cy={groundTop + 0.9}
          rx={5.5 * pose.shadowScale}
          ry={0.7 * pose.shadowScale}
          fill="#000000"
          opacity={0.55}
          shapeRendering="geometricPrecision"
        />
        <g transform={`translate(0 ${-pose.lift})`}>
          <rect
            x={BODY.left}
            y={BODY.top}
            width={BODY.width}
            height={BODY.height}
            fill={colors.accent}
          />
          <rect
            x={0}
            y={ARM_TOP}
            width={GRID_WIDTH}
            height={ARM_HEIGHT}
            fill={colors.accent}
          />
          {LEGS.map(({ column, group }) => (
            <rect
              key={column}
              x={column}
              y={LEG_TOP}
              width={1}
              height={group === pose.leadingLeg ? LEG_HEIGHT - 1 : LEG_HEIGHT}
              fill={colors.accent}
            />
          ))}
          {EYE_COLUMNS.map((column) => (
            <rect
              key={column}
              x={column}
              y={pose.eyesClosed ? EYE_TOP + 0.6 : EYE_TOP}
              width={1}
              height={pose.eyesClosed ? 0.35 : 1}
              fill={colors.surface}
            />
          ))}
        </g>
      </svg>
    </div>
  );
};
