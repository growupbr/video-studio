import { useMemo } from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Sequence,
  Series,
  useVideoConfig,
} from "remotion";
import { videoGrade } from "./brand-identity";
import { BrollPlan, loadBrollPlan } from "./broll-plan";
import { CameraLayer } from "./CameraLayer";
import { CameraPlan, loadCameraPlan } from "./camera-plan";
import { ClipVideo } from "./ClipVideo";
import { CutPlan, loadCutPlan } from "./cut-plan";
import { FaceTrack, loadFaceTrack } from "./layout/face-track";
import { Scene } from "./layout/zones";
import { listPanels, loadMotionPlan, MotionPlan } from "./motion-plan";
import { MotionLayer } from "./MotionLayer";
import { PresenterStage } from "./PresenterStage";
import { loadSoundPlan, SoundPlan, voiceVolume } from "./sound-plan";
import { SfxLayer } from "./SfxLayer";
import { SplitScreen } from "./SplitScreen";

export type EditProps = {
  cutsFile: string;
  motionFile: string | null;
  cameraFile: string | null;
  soundFile: string | null;
  brollFile: string | null;
  facesFile: string | null;
  cuts: CutPlan | null;
  motion: MotionPlan | null;
  camera: CameraPlan | null;
  sound: SoundPlan | null;
  broll: BrollPlan | null;
  faces: FaceTrack | null;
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

const loadMatchingFaces = async (
  facesFile: string | null,
  cuts: CutPlan,
  signal: AbortSignal | null,
): Promise<FaceTrack | null> => {
  if (facesFile === null) {
    return null;
  }
  const faces = await loadFaceTrack(facesFile, signal);
  if (faces.fps !== cuts.fps) {
    throw new Error(
      `${facesFile} foi medido a ${faces.fps} fps, o corte está a ${cuts.fps} fps`,
    );
  }
  return faces;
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
  const [motion, camera, sound, broll, faces] = await Promise.all([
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
    loadMatchingFaces(props.facesFile, cuts, abortSignal),
  ]);
  return {
    durationInFrames: Math.ceil(cuts.duration_frames / props.speed),
    fps: cuts.fps,
    props: { ...props, cuts, motion, camera, sound, broll, faces },
  };
};

export const Edit: React.FC<EditProps> = ({
  cuts,
  motion,
  camera,
  sound,
  broll,
  faces,
  speed,
}) => {
  const { width, height, fps } = useVideoConfig();
  const panels = useMemo(
    () => (motion === null ? [] : listPanels(motion.items)),
    [motion],
  );
  const scene = useMemo((): Scene | null => {
    if (cuts === null || motion === null) {
      return null;
    }
    return {
      cuts,
      faces,
      camera,
      broll,
      captions: motion.captions,
      panels,
      fps,
      totalFrames: motion.duration_frames,
      width,
      height,
    };
  }, [cuts, motion, faces, camera, broll, panels, fps, width, height]);
  if (cuts === null) {
    throw new Error("plano de cortes não carregado");
  }
  const volume = voiceVolume(sound);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Sequence name="timeline" playbackRate={speed}>
        <PresenterStage
          screens={motion === null ? [] : motion.screens}
          totalFrames={cuts.duration_frames}
        >
          <AbsoluteFill style={{ filter: videoGrade }}>
            <SplitScreen
              plan={broll}
              camera={camera}
              panels={panels}
              totalFrames={cuts.duration_frames}
            >
              <CameraLayer plan={camera}>
                <Series>
                  {cuts.clips.map((clip) => (
                    <Series.Sequence
                      key={clip.id}
                      name={clip.id}
                      durationInFrames={clip.end_frame - clip.start_frame}
                    >
                      <ClipVideo
                        video={cuts.video}
                        clip={clip}
                        volume={volume}
                      />
                    </Series.Sequence>
                  ))}
                </Series>
              </CameraLayer>
            </SplitScreen>
          </AbsoluteFill>
        </PresenterStage>
        {motion !== null && scene !== null && (
          <MotionLayer plan={motion} scene={scene} />
        )}
        {sound !== null && <SfxLayer effects={sound.sfx} />}
      </Sequence>
    </AbsoluteFill>
  );
};
