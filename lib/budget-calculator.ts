export type ProjectTypeId = "landing" | "saas" | "ecom" | "api" | "custom";
export type TimelineId = "rush" | "normal" | "relaxed";
export type FeatureId = "auth" | "realtime" | "payments" | "ai" | "mobile" | "deploy";

export interface ProjectTypeOption {
  id: ProjectTypeId;
  label: string;
  base: number;
  perPage: number;
  desc: string;
  wide?: boolean;
}

export interface TimelineOption {
  id: TimelineId;
  label: string;
  window: string;
  adjustmentLabel: string;
  multiplier: number;
}

export interface FeatureOption {
  id: FeatureId;
  label: string;
  cost: number;
}

export interface BudgetEstimate {
  base: number;
  pages: number;
  perPage: number;
  pagesCost: number;
  featureCost: number;
  multiplier: number;
  subtotalBeforeTimeline: number;
  timelineAdjustment: number;
  cost: number;
  low: number;
  high: number;
}

export const MIN_PAGES = 1;
export const MAX_PAGES = 30;
export const DEFAULT_PAGES = 5;
export const DEFAULT_TIMELINE: TimelineId = "normal";

export const PROJECT_TYPES: readonly ProjectTypeOption[] = [
  {
    id: "landing",
    label: "Landing page",
    base: 300,
    perPage: 60,
    desc: "A portfolio, launch or marketing site",
  },
  {
    id: "saas",
    label: "SaaS platform",
    base: 1500,
    perPage: 120,
    desc: "A subscription app for teams",
  },
  {
    id: "ecom",
    label: "E-commerce",
    base: 1200,
    perPage: 100,
    desc: "An online store with a product catalog",
  },
  {
    id: "api",
    label: "API / Backend",
    base: 800,
    perPage: 80,
    desc: "REST, GraphQL or microservices",
  },
  {
    id: "custom",
    label: "Custom build",
    base: 2000,
    perPage: 150,
    desc: "A project with a unique workflow or requirements",
    wide: true,
  },
];

export const TIMELINES: readonly TimelineOption[] = [
  {
    id: "rush",
    label: "Rush",
    window: "1–2 weeks",
    adjustmentLabel: "+50%",
    multiplier: 1.5,
  },
  {
    id: "normal",
    label: "Standard",
    window: "3–4 weeks",
    adjustmentLabel: "Base rate",
    multiplier: 1.0,
  },
  {
    id: "relaxed",
    label: "Relaxed",
    window: "1–2 months",
    adjustmentLabel: "−15%",
    multiplier: 0.85,
  },
];

export const FEATURES: readonly FeatureOption[] = [
  { id: "auth", label: "Auth & user roles", cost: 200 },
  { id: "realtime", label: "Real-time / WebSocket", cost: 300 },
  { id: "payments", label: "Payment integration", cost: 350 },
  { id: "ai", label: "AI / LLM integration", cost: 400 },
  { id: "mobile", label: "Mobile-first UI", cost: 150 },
  { id: "deploy", label: "CI/CD & cloud deploy", cost: 200 },
];

export function formatUSD(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatUSDRange(low: number, high: number): string {
  return `${formatUSD(low)} – ${formatUSD(high)}`;
}

export function getProjectType(id: ProjectTypeId | null): ProjectTypeOption | undefined {
  if (!id) return undefined;
  return PROJECT_TYPES.find((p) => p.id === id);
}

export function getTimeline(id: TimelineId): TimelineOption {
  return TIMELINES.find((t) => t.id === id) ?? TIMELINES[1];
}

export function getSelectedFeatures(ids: readonly FeatureId[]): FeatureOption[] {
  const idSet = new Set(ids);
  return FEATURES.filter((f) => idSet.has(f.id));
}

export function clampPages(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PAGES;
  return Math.min(MAX_PAGES, Math.max(MIN_PAGES, Math.round(value)));
}

/**
 * Single shared calculation for the live summary, final review, and copied brief.
 * Preserves the exact formula:
 *   cost = (base + pages * perPage + featureCost) * multiplier
 *   low  = Math.round(cost * 0.85 / 50) * 50
 *   high = Math.round(cost * 1.15 / 50) * 50
 */
export function calculateBudget(
  projectTypeId: ProjectTypeId | null,
  pages: number,
  timelineId: TimelineId,
  featureIds: readonly FeatureId[]
): BudgetEstimate | null {
  const selectedType = getProjectType(projectTypeId);
  if (!selectedType) return null;

  const safePages = clampPages(pages);
  const selectedTimeline = getTimeline(timelineId);
  const featureCost = getSelectedFeatures(featureIds).reduce((sum, f) => sum + f.cost, 0);
  const pagesCost = safePages * selectedType.perPage;
  const subtotalBeforeTimeline = selectedType.base + pagesCost + featureCost;
  const cost = subtotalBeforeTimeline * selectedTimeline.multiplier;
  const timelineAdjustment = cost - subtotalBeforeTimeline;
  const low = Math.round((cost * 0.85) / 50) * 50;
  const high = Math.round((cost * 1.15) / 50) * 50;

  return {
    base: selectedType.base,
    pages: safePages,
    perPage: selectedType.perPage,
    pagesCost,
    featureCost,
    multiplier: selectedTimeline.multiplier,
    subtotalBeforeTimeline,
    timelineAdjustment,
    cost,
    low,
    high,
  };
}

export function buildProjectBrief(
  projectTypeId: ProjectTypeId,
  pages: number,
  timelineId: TimelineId,
  featureIds: readonly FeatureId[]
): string {
  const project = getProjectType(projectTypeId);
  const timeline = getTimeline(timelineId);
  const selectedFeatures = getSelectedFeatures(featureIds);
  const estimate = calculateBudget(projectTypeId, pages, timelineId, featureIds);
  if (!project || !estimate) return "";

  const featureLine =
    selectedFeatures.length > 0
      ? `${selectedFeatures.map((f) => f.label).join(", ")} (+${formatUSD(estimate.featureCost)})`
      : "None";

  return [
    `Project: ${project.label} (${formatUSD(project.base)} base)`,
    `Scope: ${estimate.pages} ${estimate.pages === 1 ? "page" : "pages"} × ${formatUSD(estimate.perPage)}`,
    `Timeline: ${timeline.label} · ${timeline.window} (${timeline.adjustmentLabel})`,
    `Add-ons: ${featureLine}`,
    `Estimated budget: ${formatUSDRange(estimate.low, estimate.high)} USD`,
    "",
    "A planning estimate in USD. Final pricing depends on the agreed scope.",
  ].join("\n");
}
