import {
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BrowserWindow } from "./BrowserWindow";
import { colors, fonts } from "./brand-identity";
import { CardWindow } from "./CardWindow";
import { ChatWindow } from "./ChatWindow";
import { enterSpring } from "./motion/timeline";
import {
  Screen,
  screenEdges,
  Shot,
  ShotWindow,
  shotWindow,
} from "./screen-plan";
import { stageLayout } from "./stage-layout";
import { TerminalWindow } from "./TerminalWindow";

const TAB_SIZE = 60;
const TAB_GAP = 10;
const LABEL_SIZE = 38;
const ROLE_SIZE = 30;
const BAR_DOT = 14;
const URL_SIZE = 24;
const CORNER_ARM = 44;
const CORNER_WIDTH = 6;
const CORNER_OFFSET = 14;
const WINDOW_RISE = 90;
const WINDOW_SCALE_FROM = 0.9;
const SHOT_RISE = 40;
const SHOT_SCALE_FROM = 0.94;
const TRACKER_SLIDE = 48;

const stepLabel = (step: number): string => String(step).padStart(2, "0");

const barText = (screen: Screen, shot: Shot): string => {
  switch (shot.kind) {
    case "browser":
      return shot.url;
    case "terminal":
      return "terminal";
    case "chat":
      return "chat";
    case "card":
      return screen.label;
  }
};

const Tracker: React.FC<{ screen: Screen; visibility: number }> = ({
  screen,
  visibility,
}) => {
  const { tracker } = stageLayout;
  const steps = Array.from(Array(screen.steps).keys(), (index) => index + 1);
  return (
    <div
      style={{
        position: "absolute",
        left: tracker.left,
        top: tracker.top,
        width: tracker.width,
        height: tracker.height,
        display: "flex",
        alignItems: "center",
        gap: 24,
        opacity: visibility,
        transform: `translateX(${interpolate(visibility, [0, 1], [-TRACKER_SLIDE, 0])}px)`,
      }}
    >
      <div style={{ display: "flex", gap: TAB_GAP, flex: "none" }}>
        {steps.map((step) => (
          <div
            key={step}
            style={{
              width: TAB_SIZE,
              height: TAB_SIZE,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 14,
              fontFamily: fonts.mono,
              fontWeight: 500,
              fontSize: 26,
              backgroundColor:
                step === screen.step ? colors.accent : colors.panel,
              border: `2px solid ${step === screen.step ? colors.accent : colors.line}`,
              color: step < screen.step ? colors.muted : colors.text,
            }}
          >
            {stepLabel(step)}
          </div>
        ))}
      </div>
      <div
        style={{
          minWidth: 0,
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
          color: colors.text,
        }}
      >
        <span
          style={{
            fontFamily: fonts.title,
            fontWeight: 700,
            fontSize: LABEL_SIZE,
          }}
        >
          {screen.label}
        </span>
        <span
          style={{
            marginLeft: 14,
            fontFamily: fonts.mono,
            fontWeight: 500,
            fontSize: ROLE_SIZE,
            color: colors.accent,
          }}
        >
          {screen.role}
        </span>
      </div>
    </div>
  );
};

const Corner: React.FC<{
  horizontal: "left" | "right";
  vertical: "top" | "bottom";
  reach: number;
}> = ({ horizontal, vertical, reach }) => {
  const edge = `${CORNER_WIDTH}px solid ${colors.accent}`;
  const onLeft = horizontal === "left";
  const onTop = vertical === "top";
  return (
    <div
      style={{
        position: "absolute",
        left: onLeft ? -CORNER_OFFSET : undefined,
        right: onLeft ? undefined : -CORNER_OFFSET,
        top: onTop ? -CORNER_OFFSET : undefined,
        bottom: onTop ? undefined : -CORNER_OFFSET,
        width: CORNER_ARM * reach,
        height: CORNER_ARM * reach,
        borderLeft: onLeft ? edge : undefined,
        borderRight: onLeft ? undefined : edge,
        borderTop: onTop ? edge : undefined,
        borderBottom: onTop ? undefined : edge,
      }}
    />
  );
};

const ShotView: React.FC<{
  shotSpan: ShotWindow;
  frame: number;
  width: number;
  height: number;
}> = ({ shotSpan, frame, width, height }) => {
  const { shot } = shotSpan;
  switch (shot.kind) {
    case "browser":
      return (
        <BrowserWindow
          shot={shot}
          shotSpan={shotSpan}
          frame={frame}
          width={width}
          height={height}
        />
      );
    case "terminal":
      return <TerminalWindow shot={shot} frame={frame} />;
    case "chat":
      return <ChatWindow shot={shot} frame={frame} />;
    case "card":
      return <CardWindow shot={shot} frame={frame} />;
  }
};

const ScreenView: React.FC<{ screen: Screen; totalFrames: number }> = ({
  screen,
  totalFrames,
}) => {
  const frame = useCurrentFrame() + screen.start_frame;
  const { fps } = useVideoConfig();
  const { enter, exit, visibility } = screenEdges(
    screen,
    frame,
    fps,
    totalFrames,
  );
  const current = shotWindow(screen, frame);
  if (current === null) {
    return null;
  }
  const box = stageLayout.window;
  const contentHeight = box.height - box.bar;
  const shotProgress = enterSpring(frame, current.start_frame, fps, "snappy");
  const reach = enterSpring(frame, screen.start_frame + 4, fps, "snappy");
  return (
    <>
      <Tracker screen={screen} visibility={visibility} />
      <div
        style={{
          position: "absolute",
          left: box.left,
          top: box.top,
          width: box.width,
          height: box.height,
          opacity: Math.min(1, enter * 1.6) * (1 - exit),
          transform: `translateY(${interpolate(enter, [0, 1], [WINDOW_RISE, 0])}px) scale(${interpolate(visibility, [0, 1], [WINDOW_SCALE_FROM, 1])})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 24,
            overflow: "hidden",
            backgroundColor: colors.panel,
            border: `2px solid ${colors.line}`,
            boxShadow: "0 30px 80px rgba(0, 0, 0, 0.6)",
          }}
        >
          <div
            style={{
              height: box.bar,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "0 22px",
              borderBottom: `2px solid ${colors.line}`,
            }}
          >
            {[0, 1, 2].map((dot) => (
              <div
                key={dot}
                style={{
                  width: BAR_DOT,
                  height: BAR_DOT,
                  borderRadius: BAR_DOT / 2,
                  backgroundColor: colors.line,
                }}
              />
            ))}
            <div
              style={{
                flex: 1,
                marginLeft: 18,
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
                fontFamily: fonts.mono,
                fontWeight: 500,
                fontSize: URL_SIZE,
                color: colors.muted,
              }}
            >
              {barText(screen, current.shot)}
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: box.bar,
              width: box.width,
              height: contentHeight,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                opacity: Math.min(1, shotProgress * 1.6),
                transform: `translateY(${interpolate(shotProgress, [0, 1], [SHOT_RISE, 0])}px) scale(${interpolate(shotProgress, [0, 1], [SHOT_SCALE_FROM, 1])})`,
              }}
            >
              <ShotView
                shotSpan={current}
                frame={frame}
                width={box.width}
                height={contentHeight}
              />
            </div>
          </div>
        </div>
        <Corner horizontal="left" vertical="top" reach={reach} />
        <Corner horizontal="right" vertical="top" reach={reach} />
        <Corner horizontal="left" vertical="bottom" reach={reach} />
        <Corner horizontal="right" vertical="bottom" reach={reach} />
      </div>
    </>
  );
};

export const ScreenLayer: React.FC<{
  screens: readonly Screen[];
  totalFrames: number;
}> = ({ screens, totalFrames }) => (
  <>
    {screens.map((screen) => (
      <Sequence
        key={screen.id}
        name={screen.id}
        from={screen.start_frame}
        durationInFrames={screen.end_frame - screen.start_frame}
      >
        <ScreenView screen={screen} totalFrames={totalFrames} />
      </Sequence>
    ))}
  </>
);
