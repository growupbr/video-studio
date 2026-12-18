import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { cameraFrameAt, CameraPlan } from "./camera-plan";

type CameraLayerProps = {
  plan: CameraPlan | null;
  children: React.ReactNode;
};

export const CameraLayer: React.FC<CameraLayerProps> = ({ plan, children }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  if (plan === null) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  const camera = cameraFrameAt(plan, frame);
  return (
    <AbsoluteFill
      style={{
        transformOrigin: "50% 50%",
        transform: `translate(${camera.x * width}px, ${camera.y * height}px) scale(${camera.scale})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
