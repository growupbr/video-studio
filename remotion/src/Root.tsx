import { Composition, Still } from "remotion";
import { Cover } from "./Cover";
import { calculateEditMetadata, Edit } from "./Edit";

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
          facesFile: null,
          cuts: null,
          motion: null,
          camera: null,
          sound: null,
          broll: null,
          faces: null,
          speed: 1,
        }}
        calculateMetadata={calculateEditMetadata}
      />
      <Still
        id="Cover"
        component={Cover}
        width={1080}
        height={1920}
        defaultProps={{
          imageFile: "covers/frame_1_v01.png",
          lines: [
            { text: "Duas palavras", accent: false },
            { text: "aqui", accent: true },
          ],
          faceCenterY: 0.5,
        }}
      />
    </>
  );
};
