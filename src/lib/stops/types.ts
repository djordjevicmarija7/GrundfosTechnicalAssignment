export const LINES = ["Line 1", "Line 2", "Line 3"] as const;
export type Line = (typeof LINES)[number];

export const STOP_CAUSES = [
  "Mechanical failure",
  "Material shortage",
  "Changeover",
  "Quality issue",
  "Planned maintenance",
  "Other",
] as const;
export type StopCause = (typeof STOP_CAUSES)[number];

export type UtcDateTime = string;

export type Stop = {
  id: string;
  line: Line;
  startTime: UtcDateTime;
  endTime: UtcDateTime | null;
  cause: StopCause;
  comment: string | null;
};
