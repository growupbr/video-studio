import { colors } from "./brand-identity";
import { wipeInset } from "./motion/timeline";

const WIPE_EDGE_HEIGHT = 14;

export const WipePanel: React.FC<{
  enter: number;
  exit: number;
  top: number;
  height: number;
  children: React.ReactNode;
}> = ({ enter, exit, top, height, children }) => {
  const wipe = wipeInset(enter, exit);
  const edgeTop = exit > 0 ? 100 - wipe.bottom : wipe.top;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top,
        height,
        clipPath: `inset(${wipe.top}% 0 ${wipe.bottom}% 0)`,
      }}
    >
      {children}
      {edgeTop > 0 && edgeTop < 100 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: `${edgeTop}%`,
            height: WIPE_EDGE_HEIGHT,
            marginTop: exit > 0 ? -WIPE_EDGE_HEIGHT : 0,
            backgroundColor: colors.accent,
          }}
        />
      )}
    </div>
  );
};
