import { useMemo } from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { ACCENT_SIZE, AccentIcon } from "./AccentIcon";
import { PANEL_HEIGHT_RATIO } from "./broll-plan";
import { safeZone } from "./brand-style";
import { Captions } from "./Captions";
import {
  CTA_LEFT,
  CTA_MAX_WIDTH,
  CTA_PREFERRED_TOP,
  CtaCard,
  ctaCardHeight,
} from "./CtaCard";
import {
  HOOK_LEFT,
  HOOK_PREFERRED_TOP,
  HOOK_WIDTH,
  HookTitle,
  hookTitleHeight,
} from "./HookTitle";
import {
  AccentPlace,
  Footprint,
  placeAccents,
  placeItems,
  TimedRect,
} from "./layout/placement";
import { Scene } from "./layout/zones";
import { ListCard } from "./ListCard";
import { ScreenLayer } from "./ScreenLayer";
import { OrgChart } from "./OrgChart";
import { Accent, isFullPanel, MotionItem, MotionPlan } from "./motion-plan";

const SLOT_STEP = 24;
const ACCENT_PREFERRED_TOP = 560;

const footprint = (item: MotionItem): Footprint | null => {
  switch (item.kind) {
    case "hook_title":
      return {
        left: HOOK_LEFT,
        width: HOOK_WIDTH,
        height: hookTitleHeight(item.parts),
        preferredTop: HOOK_PREFERRED_TOP,
      };
    case "cta_card":
      return {
        left: CTA_LEFT,
        width: CTA_MAX_WIDTH,
        height: ctaCardHeight(item.parts),
        preferredTop: CTA_PREFERRED_TOP,
      };
    case "list_card":
    case "org_chart":
      return null;
  }
};

const placedTop = (tops: Map<string, number>, item: MotionItem): number => {
  const top = tops.get(item.id);
  if (top === undefined) {
    throw new Error(`${item.id}: posição não resolvida`);
  }
  return top;
};

const takenRect = (
  item: MotionItem,
  tops: Map<string, number>,
  scene: Scene,
): TimedRect => {
  const box = footprint(item);
  const panelHeight = isFullPanel(item)
    ? scene.height
    : scene.height * PANEL_HEIGHT_RATIO;
  return {
    start_frame: item.start_frame,
    end_frame: item.end_frame,
    rect:
      box === null
        ? {
            left: 0,
            top: scene.height - panelHeight,
            width: scene.width,
            height: panelHeight,
          }
        : {
            left: box.left,
            top: placedTop(tops, item),
            width: box.width,
            height: box.height,
          },
  };
};

const accentPlace = (
  places: Map<string, AccentPlace>,
  accent: Accent,
): AccentPlace => {
  const place = places.get(accent.id);
  if (place === undefined) {
    throw new Error(`${accent.id}: posição não resolvida`);
  }
  return place;
};

const MotionItemView: React.FC<{
  item: MotionItem;
  totalFrames: number;
  tops: Map<string, number>;
}> = ({ item, totalFrames, tops }) => {
  switch (item.kind) {
    case "hook_title":
      return (
        <HookTitle
          item={item}
          totalFrames={totalFrames}
          top={placedTop(tops, item)}
        />
      );
    case "list_card":
      return <ListCard item={item} totalFrames={totalFrames} />;
    case "org_chart":
      return <OrgChart item={item} totalFrames={totalFrames} />;
    case "cta_card":
      return (
        <CtaCard
          item={item}
          totalFrames={totalFrames}
          top={placedTop(tops, item)}
        />
      );
  }
};

export const MotionLayer: React.FC<{ plan: MotionPlan; scene: Scene }> = ({
  plan,
  scene,
}) => {
  const tops = useMemo(
    () =>
      placeItems({
        scene,
        items: plan.items,
        footprint,
        minTop: safeZone.top,
        maxBottom: scene.height - safeZone.bottom,
        step: SLOT_STEP,
      }),
    [plan.items, scene],
  );
  const accentPlaces = useMemo(
    () =>
      placeAccents({
        scene,
        accents: plan.accents,
        taken: plan.items.map((item) => takenRect(item, tops, scene)),
        size: ACCENT_SIZE,
        lefts: [scene.width - safeZone.right - ACCENT_SIZE, safeZone.side],
        preferredTop: ACCENT_PREFERRED_TOP,
        minTop: safeZone.top,
        maxBottom: scene.height - safeZone.bottom,
        step: SLOT_STEP,
      }),
    [plan.accents, plan.items, tops, scene],
  );
  const renderItem = (item: MotionItem) => (
    <Sequence
      key={item.id}
      name={item.id}
      from={item.start_frame}
      durationInFrames={item.end_frame - item.start_frame}
    >
      <MotionItemView
        item={item}
        totalFrames={plan.duration_frames}
        tops={tops}
      />
    </Sequence>
  );
  const charts = plan.items.filter((item) => item.kind === "org_chart");
  const overlays = plan.items.filter((item) => item.kind !== "org_chart");
  return (
    <AbsoluteFill>
      {charts.map(renderItem)}
      <ScreenLayer screens={plan.screens} totalFrames={plan.duration_frames} />
      <Captions
        blocks={plan.captions}
        screens={plan.screens}
        totalFrames={plan.duration_frames}
      />
      {overlays.map(renderItem)}
      {plan.accents.map((accent) => (
        <Sequence
          key={accent.id}
          name={accent.id}
          from={accent.start_frame}
          durationInFrames={accent.end_frame - accent.start_frame}
        >
          <AccentIcon
            accent={accent}
            totalFrames={plan.duration_frames}
            {...accentPlace(accentPlaces, accent)}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
