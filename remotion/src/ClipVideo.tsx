import { Video } from "@remotion/media";
import { staticFile, useCurrentFrame } from "remotion";
import { clipGain, CutClip } from "./cut-plan";

export const ClipVideo: React.FC<{
  video: string;
  clip: CutClip;
  volume: number;
}> = ({ video, clip, volume }) => {
  const frame = useCurrentFrame();
  return (
    <Video
      src={staticFile(video)}
      trimBefore={clip.start_frame}
      objectFit="cover"
      volume={volume * clipGain(frame, clip)}
      preservePitch
    />
  );
};
