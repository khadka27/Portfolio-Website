export type ContributionVariant = "porcelain" | "beach" | "zoo";

export interface FocusWeekWindow {
  /** Inclusive 0-based week column index */
  startWeek: number;
  /** Number of consecutive weeks to frame */
  count: number;
}

export interface ContributionWorldsApi {
  zoom: (factor: number) => void;
  turn: (yaw: number, pitch: number) => void;
  reset: () => void;
  focusWeeks: (win: FocusWeekWindow | null) => void;
}

export interface WorldThemeMeta {
  id: ContributionVariant;
  label: string;
  background: string;
  text: string;
  mutedText: string;
  border: string;
  legend: string;
  swatches: string[];
  zooNames?: string[];
}

export const CONTRIBUTION_WORLD_META: Record<ContributionVariant, WorldThemeMeta> = {
  porcelain: {
    id: "porcelain",
    label: "Porcelain",
    background: "#0d1117",
    text: "#f5f7fb",
    mutedText: "rgba(226, 232, 245, 0.78)",
    border: "rgba(255, 255, 255, 0.12)",
    legend: "Taller, deeper blue means busier",
    swatches: ["#bcb8ab", "#9ec2ed", "#6194e6", "#366bd6", "#1c42b3"],
  },
  beach: {
    id: "beach",
    label: "Beach",
    background: "#cfe5e6",
    text: "#123a40",
    mutedText: "rgba(18, 58, 64, 0.78)",
    border: "rgba(18, 58, 64, 0.14)",
    legend: "More stacked stones means busier",
    swatches: ["#c9ae81", "#f7f1e4", "#cdbfa8", "#a8917a", "#83695a"],
  },
  zoo: {
    id: "zoo",
    label: "Zoo",
    background: "#ece3cd",
    text: "#2f2a1d",
    mutedText: "rgba(47, 42, 29, 0.78)",
    border: "rgba(47, 42, 29, 0.14)",
    legend: "Tortoise, penguin, elephant, giraffe: quiet to busiest",
    swatches: ["#93a874", "#5c5a2c", "#2e3846", "#8b8f9c", "#d99a35"],
    zooNames: ["Grass", "Tortoise", "Penguin", "Elephant", "Giraffe"],
  },
};
