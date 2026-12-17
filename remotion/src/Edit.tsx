import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Sequence,
  Series,
  staticFile,
} from "remotion";
import { videoGrade } from "./brand-identity";
import { BrollPlan, loadBrollPlan } from "./broll-plan";
import { CameraLayer } from "./CameraLayer";
import { CameraPlan, loadCameraPlan } from "./camera-plan";
import { CutPlan, loadCutPlan } from "./cut-plan";
import { loadMotionPlan, MotionPlan } from "./motion-plan";
import { MotionLayer } from "./MotionLayer";
import { loadSoundPlan, SoundPlan, voiceVolume } from "./sound-plan";
import { SfxLayer } from "./SfxLayer";
import { SplitScreen } from "./SplitScreen";

export type EditProps = {
  cutsFile: string;
  motionFile: string | null;
  cameraFile: string | null;
  soundFile: string | null;
  brollFile: string | null;
  cuts: CutPlan | null;
  motion: MotionPlan | null;
  camera: CameraPlan | null;
  sound: SoundPlan | null;
  broll: BrollPlan | null;
  speed: number;
};

type CutBoundPlan = {
  cuts: string;
  duration_frames: number;
};

const loadMatchingPlan = async <Plan extends CutBoundPlan>(
  planFile: string | null,
  load: (file: string, signal: AbortSignal | null) => Promise<Plan>,
  cuts: CutPlan,
  cutsFile: string,
  signal: AbortSignal | null,
): Promise<Plan | null> => {
  if (planFile === null) {
    return null;
  }
  const plan = await load(planFile, signal);
  if (plan.cuts !== cutsFile || plan.duration_frames !== cuts.duration_frames) {
    throw new Error(
      `${planFile} foi gerado para ${plan.cuts}, não para ${cutsFile}`,
    );
  }
  return plan;
};

export const calculateEditMetadata: CalculateMetadataFunction<
  EditProps
> = async ({ props, abortSignal }) => {
  if (!Number.isFinite(props.speed) || props.speed <= 0) {
    throw new Error(
      `speed precisa ser um número positivo, veio ${props.speed}`,
    );
  }
  const cuts = await loadCutPlan(props.cutsFile, abortSignal);
  const [motion, camera, sound, broll] = await Promise.all([
    loadMatchingPlan(
      props.motionFile,
      loadMotionPlan,
      cuts,
      props.cutsFile,
      abortSignal,
    ),
    loadMatchingPlan(
      props.cameraFile,
      loadCameraPlan,
      cuts,
      props.cutsFile,
      abortSignal,
    ),
    loadMatchingPlan(
      props.soundFile,
      loadSoundPlan,
      cuts,
      props.cutsFile,
      abortSignal,
    ),
    loadMatchingPlan(
      props.brollFile,
      loadBrollPlan,
      cuts,
      props.cutsFile,
      abortSignal,
    ),
  ]);
  return {
    durationInFrames: Math.ceil(cuts.duration_frames / props.speed),
    fps: cuts.fps,
    props: { ...props, cuts, motion, camera, sound, broll },
  };
};

export const Edit: React.FC<EditProps> = ({
  cuts,
  motion,
  camera,
  sound,
  broll,
  speed,
}) => {
  if (cuts === null) {
    throw new Error("plano de cortes não carregado");
  }
  const volume = voiceVolume(sound);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Sequence name="timeline" playbackRate={speed}>
        <AbsoluteFill style={{ filter: videoGrade }}>
          <SplitScreen plan={broll} camera={camera}>
            <CameraLayer plan={camera}>
              <Series>
                {cuts.clips.map((clip) => (
                  <Series.Sequence
                    key={clip.id}
                    name={clip.id}
                    durationInFrames={clip.end_frame - clip.start_frame}
                  >
                    <Video
                      src={staticFile(cuts.video)}
                      trimBefore={clip.start_frame}
                      objectFit="cover"
                      volume={volume}
                      preservePitch
                    />
                  </Series.Sequence>
                ))}
              </Series>
            </CameraLayer>
          </SplitScreen>
        </AbsoluteFill>
        {motion !== null && <MotionLayer plan={motion} />}
        {sound !== null && <SfxLayer effects={sound.sfx} />}
      </Sequence>
    </AbsoluteFill>
  );
};
