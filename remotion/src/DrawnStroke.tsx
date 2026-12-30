import { evolvePath } from "@remotion/paths";

export const DrawnStroke: React.FC<{
  path: string;
  progress: number;
  color: string;
  strokeWidth: number;
}> = ({ path, progress, color, strokeWidth }) => {
  const evolution = evolvePath(progress, path);
  return (
    <path
      d={path}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={evolution.strokeDasharray}
      strokeDashoffset={evolution.strokeDashoffset}
    />
  );
};
