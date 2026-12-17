import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";
import { decibelsToGain, SoundEffect } from "./sound-plan";

export const SfxLayer: React.FC<{ effects: SoundEffect[] }> = ({ effects }) => (
  <>
    {effects.map((effect) => (
      <Sequence
        key={effect.id}
        name={effect.id}
        from={effect.start_frame}
        layout="none"
      >
        <Audio
          src={staticFile(effect.src)}
          volume={decibelsToGain(effect.gain_db)}
        />
      </Sequence>
    ))}
  </>
);
