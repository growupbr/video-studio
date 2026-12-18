import { AbsoluteFill, Sequence } from "remotion";
import { Captions } from "./Captions";
import { CtaCard } from "./CtaCard";
import { HookTitle } from "./HookTitle";
import { ListCard } from "./ListCard";
import { MotionItem, MotionPlan } from "./motion-plan";

const MotionItemView: React.FC<{ item: MotionItem; totalFrames: number }> = ({
  item,
  totalFrames,
}) => {
  switch (item.kind) {
    case "hook_title":
      return <HookTitle item={item} totalFrames={totalFrames} />;
    case "list_card":
      return <ListCard item={item} totalFrames={totalFrames} />;
    case "cta_card":
      return <CtaCard item={item} totalFrames={totalFrames} />;
  }
};

export const MotionLayer: React.FC<{ plan: MotionPlan }> = ({ plan }) => (
  <AbsoluteFill>
    <Captions blocks={plan.captions} />
    {plan.items.map((item) => (
      <Sequence
        key={item.id}
        name={item.id}
        from={item.start_frame}
        durationInFrames={item.end_frame - item.start_frame}
      >
        <MotionItemView item={item} totalFrames={plan.duration_frames} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
