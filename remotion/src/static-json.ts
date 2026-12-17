import { staticFile } from "remotion";

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const fetchStaticJson = async (
  file: string,
  signal: AbortSignal | null,
): Promise<unknown> => {
  const response = await fetch(staticFile(file), { signal });
  if (!response.ok) {
    throw new Error(`${file}: HTTP ${response.status}`);
  }
  return response.json();
};
