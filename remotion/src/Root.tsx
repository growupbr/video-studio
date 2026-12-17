import { Composition } from "remotion";
import { calculateEditMetadata, Edit } from "./Edit";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Edit"
      component={Edit}
      durationInFrames={1}
      fps={24}
      width={1080}
      height={1920}
      defaultProps={{
        cutsFile: "cuts_v03.json",
        motionFile: null,
        cameraFile: null,
        soundFile: null,
        brollFile: null,
        cuts: null,
        motion: null,
        camera: null,
        sound: null,
        broll: null,
        speed: 1,
      }}
      calculateMetadata={calculateEditMetadata}
    />
  );
};
