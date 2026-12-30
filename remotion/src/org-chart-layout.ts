export type NodeBox = {
  top: number;
  height: number;
};

export type OrgChartLayout = {
  root: NodeBox;
  children: NodeBox[];
  trunk: { top: number; bottom: number };
};

const ROOT_TOP = 540;
const ROOT_HEIGHT = 120;
const FIRST_CHILD_GAP = 50;
const CHILD_HEIGHT = 84;
const CHILD_STEP = 104;

export const orgChartLayout = (childCount: number): OrgChartLayout => {
  const root = { top: ROOT_TOP, height: ROOT_HEIGHT };
  const firstChildTop = ROOT_TOP + ROOT_HEIGHT + FIRST_CHILD_GAP;
  const children = [...Array(childCount).keys()].map((index) => ({
    top: firstChildTop + index * CHILD_STEP,
    height: CHILD_HEIGHT,
  }));
  const last = children.at(-1);
  return {
    root,
    children,
    trunk: {
      top: root.top + root.height,
      bottom:
        last === undefined
          ? root.top + root.height
          : last.top + last.height / 2,
    },
  };
};
