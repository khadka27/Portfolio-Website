"use client";

import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  CloudUpload,
  Copy,
  CreditCard,
  Globe,
  LayoutGrid,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Server,
  ShoppingCart,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import {
  DEFAULT_PAGES,
  DEFAULT_TIMELINE,
  FEATURES,
  MAX_PAGES,
  MIN_PAGES,
  PROJECT_TYPES,
  TIMELINES,
  type FeatureId,
  type ProjectTypeId,
  type TimelineId,
  buildProjectBrief,
  calculateBudget,
  clampPages,
  formatUSD,
  formatUSDRange,
  getProjectType,
  getSelectedFeatures,
  getTimeline,
} from "@/lib/budget-calculator";
import BudgetReceiptArt from "@/components/sections/budget-receipt-art";
import BudgetPriceTicker from "@/components/sections/budget-price-ticker";
import { savePendingProjectBrief } from "@/lib/project-brief-handoff";

const STEP_LABELS = ["Project type", "Scope", "Features", "Estimate"] as const;
const STEP_QUESTIONS = [
  "What are you building?",
  "How big is your project?",
  "What else do you need?",
  "Review your estimate",
] as const;

const PROJECT_ICONS: Record<ProjectTypeId, React.ComponentType<{ className?: string }>> = {
  landing: Globe,
  saas: LayoutGrid,
  ecom: ShoppingCart,
  api: Server,
  custom: Sparkles,
};

const TIMELINE_ICONS: Record<TimelineId, React.ComponentType<{ className?: string }>> = {
  rush: Zap,
  normal: Clock,
  relaxed: Calendar,
};

const FEATURE_ICONS: Record<FeatureId, React.ComponentType<{ className?: string }>> = {
  auth: Lock,
  realtime: Activity,
  payments: CreditCard,
  ai: Sparkles,
  mobile: Smartphone,
  deploy: CloudUpload,
};

/**
 * Scoped CSS matching Project-Budget-Preview.html while mapping directly to site theme tokens.
 * Keeps dark (#101113 / #191B1E / #FF8744) and light (warm ivory / white / burnt orange #AC4008).
 */
const CALCULATOR_STYLES = `
  #calculator {
    --calc-bg: var(--bg, #FAF8F4);
    --calc-panel: var(--card, #FFFFFF);
    --calc-tile: #FCFBF9;
    --calc-text: var(--fg, #1A1B1E);
    --calc-sub: var(--muted-fg, #5D6069);
    --calc-line: rgba(34, 37, 42, 0.11);
    --calc-edge: rgba(34, 37, 42, 0.24);
    --calc-a: var(--primary, #FF8744);
    --calc-a-hover: var(--primary-hover, #FF9C65);
    --calc-ink: var(--accent-text, #AC4008);
    --calc-soft: var(--pg-accent-soft, rgba(255, 122, 33, 0.08));
    --calc-on-a: var(--primary-fg, #211508);
    font-variant-numeric: tabular-nums;
  }
  .dark #calculator {
    --calc-bg: #101113;
    --calc-panel: #191B1E;
    --calc-tile: #202226;
    --calc-text: #F8F7F3;
    --calc-sub: #B5B8C0;
    --calc-line: rgba(255, 255, 255, 0.13);
    --calc-edge: rgba(255, 255, 255, 0.22);
    --calc-a: var(--primary, #FF8744);
    --calc-a-hover: var(--primary-hover, #FF9C65);
    --calc-ink: var(--accent-text, #FF9A63);
    --calc-soft: var(--pg-accent-soft, rgba(255, 131, 59, 0.085));
    --calc-on-a: var(--primary-fg, #211508);
  }

  #calculator .calc-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.78fr) minmax(335px, 1fr);
    gap: 22px;
    align-items: stretch;
  }

  #calculator .calc-panel {
    border: 1px solid var(--calc-line);
    border-radius: 22px;
    background: var(--calc-panel);
    min-width: 0;
  }

  #calculator .calc-receipt {
    background: linear-gradient(145deg, var(--calc-soft), transparent 48%), var(--calc-panel);
    padding: 30px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  #calculator .calc-form {
    padding: 30px 32px 24px;
    display: flex;
    flex-direction: column;
  }

  #calculator .calc-art {
    display: grid;
    margin: 0 -15px 12px;
    min-height: 170px;
    place-items: center;
    flex: 1;
    position: relative;
  }

  #calculator .calc-choice {
    position: relative;
    padding: 18px;
    background: var(--calc-tile);
    border: 1px solid var(--calc-line);
    border-radius: 16px;
    display: block;
    cursor: pointer;
    transition: border-color 0.16s ease, background-color 0.18s ease, transform 0.2s ease, box-shadow 0.16s ease;
  }
  #calculator .calc-choice:hover {
    border-color: var(--calc-edge);
    transform: translateY(-2px);
  }
  #calculator .calc-choice[data-checked="true"] {
    border-color: var(--calc-a);
    background: var(--calc-soft);
    box-shadow: inset 0 0 0 0.5px var(--calc-a);
  }
  #calculator .calc-choice:has(input:focus-visible) {
    outline: 2px solid var(--calc-ink);
    outline-offset: 3px;
  }
  #calculator .calc-choice input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    margin: 0;
    cursor: pointer;
  }
  #calculator .calc-choice-mark {
    position: absolute;
    right: 16px;
    top: 17px;
    border: 1.5px solid var(--calc-edge);
    width: 19px;
    height: 19px;
    display: grid;
    place-items: center;
    border-radius: 9999px;
    transition: background-color 0.16s ease, border-color 0.16s ease;
    pointer-events: none;
  }
  #calculator .calc-choice[data-addon="true"] .calc-choice-mark {
    border-radius: 5px;
    top: 16px;
  }
  #calculator .calc-choice[data-checked="true"] .calc-choice-mark {
    background: var(--calc-a);
    border-color: var(--calc-a);
    color: var(--calc-on-a);
  }
  #calculator .calc-choice[data-wide="true"] {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 46px 16px 18px;
    grid-column: 1 / -1;
  }
  #calculator .calc-choice[data-wide="true"] .calc-choice-mark {
    top: calc(50% - 9.5px);
  }

  #calculator .calc-slider {
    appearance: none;
    width: 100%;
    height: 7px;
    border-radius: 9999px;
    background: linear-gradient(to right, var(--calc-a) var(--pos, 14%), var(--calc-line) var(--pos, 14%));
    cursor: pointer;
  }
  #calculator .calc-slider:focus-visible {
    outline: 3px solid var(--calc-ink);
    outline-offset: 6px;
  }
  #calculator .calc-slider::-webkit-slider-thumb {
    appearance: none;
    background: var(--calc-a);
    width: 22px;
    height: 22px;
    border: 3px solid var(--calc-panel);
    box-shadow: 0 0 0 1px var(--calc-a);
    border-radius: 50%;
  }
  #calculator .calc-slider::-moz-range-thumb {
    background: var(--calc-a);
    width: 20px;
    height: 20px;
    border: 3px solid var(--calc-panel);
    box-shadow: 0 0 0 1px var(--calc-a);
    border-radius: 50%;
  }

  #calculator .calc-mobile-cost {
    display: none;
  }

  @media (max-width: 1100px) {
    #calculator .calc-form,
    #calculator .calc-receipt {
      padding: 24px;
    }
    #calculator .calc-grid {
      gap: 16px;
      grid-template-columns: minmax(0, 1.68fr) minmax(310px, 1fr);
    }
    #calculator .calc-choice {
      padding: 15px;
    }
  }

  @media (max-width: 920px) {
    #calculator .calc-grid {
      grid-template-columns: 1fr;
    }
    #calculator .calc-receipt {
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: 26px;
      align-items: center;
    }
    #calculator .calc-art,
    #calculator .calc-dash {
      display: none !important;
    }
    #calculator .calc-summary {
      grid-area: 1 / 2 / 4 / 3;
    }
    #calculator .calc-disclaimer {
      margin-top: 8px;
      padding-top: 10px;
    }
    #calculator .calc-mobile-cost {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    #calculator .calc-helper-desktop {
      display: none;
    }
  }

  @media (max-width: 620px) {
    #calculator .calc-form,
    #calculator .calc-receipt {
      padding: 18px;
      border-radius: 18px;
    }
    #calculator .calc-options {
      grid-template-columns: 1fr !important;
      gap: 9px !important;
    }
    #calculator .calc-choice,
    #calculator .calc-choice[data-wide="true"],
    #calculator .calc-choice[data-addon="true"] {
      display: flex;
      align-items: center;
      gap: 13px;
      padding: 13px 40px 13px 14px;
      min-height: 64px;
      border-radius: 14px;
    }
    #calculator .calc-choice-mark,
    #calculator .calc-choice[data-wide="true"] .calc-choice-mark,
    #calculator .calc-choice[data-addon="true"] .calc-choice-mark {
      top: calc(50% - 9.5px);
      right: 13px;
    }
    #calculator .calc-choice-symbol {
      margin-bottom: 0 !important;
    }
    #calculator .calc-receipt {
      display: block;
    }
    #calculator .calc-summary {
      margin: 12px 0 16px;
    }
    #calculator .calc-actions {
      flex-wrap: wrap;
    }
    #calculator .calc-mobile-cost {
      order: -1;
      width: 100%;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid var(--calc-line);
      padding-top: 12px;
    }
    #calculator .calc-actions[data-first="true"] .calc-mobile-cost {
      width: auto;
      flex-direction: column;
      align-items: flex-start;
      border-top: 0;
      padding-top: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #calculator .calc-choice:hover {
      transform: none;
    }
    #calculator * {
      transition-duration: 0.001ms !important;
      animation-duration: 0.001ms !important;
    }
  }
`;

export default function HireMeCalculator() {
  const reduce = !!useReducedMotion();

  const [step, setStep] = React.useState(0);
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const [seen, setSeen] = React.useState(0);
  const [projectType, setProjectType] = React.useState<ProjectTypeId | null>(null);
  const [pages, setPages] = React.useState(DEFAULT_PAGES);
  const [timeline, setTimeline] = React.useState<TimelineId>(DEFAULT_TIMELINE);
  const [features, setFeatures] = React.useState<FeatureId[]>([]);

  const [entered, setEntered] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState("");
  const [copyStatus, setCopyStatus] = React.useState<"idle" | "copied" | "fallback">("idle");
  const [briefOpen, setBriefOpen] = React.useState(false);

  const formRef = React.useRef<HTMLDivElement>(null);
  const questionRef = React.useRef<HTMLHeadingElement | null>(null);
  const briefTextareaRef = React.useRef<HTMLTextAreaElement>(null);
  const pendingFocusRef = React.useRef(false);

  const attachQuestionRef = React.useCallback((node: HTMLHeadingElement | null) => {
    questionRef.current = node;
    if (node && pendingFocusRef.current) {
      pendingFocusRef.current = false;
      requestAnimationFrame(() => {
        node.focus({ preventScroll: true });
        if (formRef.current && formRef.current.getBoundingClientRect().top < 0) {
          formRef.current.scrollIntoView({
            block: "start",
            behavior: reduce ? "instant" : "smooth",
          });
        }
      });
    }
  }, [reduce]);

  const selectedType = getProjectType(projectType);
  const selectedTimeline = getTimeline(timeline);
  const selectedFeatures = getSelectedFeatures(features);
  const estimate = React.useMemo(
    () => calculateBudget(projectType, pages, timeline, features),
    [projectType, pages, timeline, features]
  );

  const briefText = React.useMemo(() => {
    if (!projectType) return "";
    return buildProjectBrief(projectType, pages, timeline, features);
  }, [projectType, pages, timeline, features]);

  // Debounced polite screen-reader announcement of settled totals.
  React.useEffect(() => {
    const tid = setTimeout(() => {
      if (!estimate) {
        setAnnouncement("Choose a project type to see an estimated budget.");
      } else {
        setAnnouncement(`Estimated budget ${formatUSDRange(estimate.low, estimate.high)} USD`);
      }
    }, 300);
    return () => clearTimeout(tid);
  }, [estimate]);

  // Clear "Copied" status when estimate parameters change.
  React.useEffect(() => {
    if (copyStatus !== "idle") setCopyStatus("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectType, pages, timeline, features]);

  const goToStep = (next: number) => {
    if (next > 0 && !projectType) return;
    if (next < 0 || next > 3) return;
    pendingFocusRef.current = true;
    setDirection(next < step ? -1 : 1);
    setStep(next);
    setSeen((prev) => Math.max(prev, next));
  };

  const handleStartOver = () => {
    pendingFocusRef.current = true;
    setProjectType(null);
    setPages(DEFAULT_PAGES);
    setTimeline(DEFAULT_TIMELINE);
    setFeatures([]);
    setSeen(0);
    setDirection(-1);
    setStep(0);
    setCopyStatus("idle");
    setBriefOpen(false);
    // If already on step 0, AnimatePresence won't remount the heading — focus directly.
    if (step === 0) {
      pendingFocusRef.current = false;
      questionRef.current?.focus({ preventScroll: true });
    }
  };

  const toggleFeature = (id: FeatureId) => {
    setFeatures((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const copyBriefText = async (fromDialog = false) => {
    if (!briefText) return;
    try {
      await navigator.clipboard.writeText(briefText);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("fallback");
      if (!fromDialog) {
        setBriefOpen(true);
      } else {
        briefTextareaRef.current?.focus();
        briefTextareaRef.current?.select();
      }
    }
  };

  const handleContactClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (selectedType && estimate && briefText) {
      savePendingProjectBrief({
        id: `${selectedType.id}-${estimate.pages}-${selectedTimeline.id}-${features.slice().sort().join(",")}`,
        summary: `${selectedType.label} · ${estimate.pages} ${estimate.pages === 1 ? "page" : "pages"} · ${selectedTimeline.label} · ${formatUSDRange(estimate.low, estimate.high)} USD`,
        text: briefText,
      });
    }
    document.getElementById("contact")?.scrollIntoView({
      behavior: reduce ? "instant" : "smooth",
    });
  };

  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.08 as const },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const sliderPos = `${((pages - MIN_PAGES) / (MAX_PAGES - MIN_PAGES)) * 100}%`;

  return (
    <section
      id="calculator"
      className="section-shell relative overflow-x-clip"
      style={{ backgroundColor: "var(--calc-bg)", color: "var(--calc-text)" }}
    >
      <style>{CALCULATOR_STYLES}</style>

      <div className="mx-auto w-full max-w-[1170px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.header
          {...reveal(0)}
          onViewportEnter={() => setEntered(true)}
          className="mb-8 flex flex-wrap items-start justify-between gap-4"
        >
          <div>
            <div className="mb-3 flex items-center gap-3">
              <span
                className="h-[2px] w-[30px] shrink-0"
                style={{ backgroundColor: "var(--calc-a)" }}
                aria-hidden="true"
              />
              <span
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.13em]"
                style={{ color: "var(--calc-ink)" }}
              >
                Hire me
              </span>
            </div>
            <h2
              className="font-semibold tracking-[-0.055em]"
              style={{
                fontSize: "clamp(34px, 4.9vw, 68px)",
                lineHeight: 1.06,
                color: "var(--calc-text)",
              }}
            >
              Project budget<span style={{ color: "var(--calc-a)" }}>.</span>
            </h2>
            <p
              className="mt-3 max-w-[540px] text-[16px] leading-[1.55] sm:text-[17px]"
              style={{ color: "var(--calc-sub)" }}
            >
              Choose what you need and see your estimated cost as you go.
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartOver}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors hover:text-[var(--calc-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)] sm:mt-6"
            style={{ color: "var(--calc-sub)" }}
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Start over</span>
          </button>
        </motion.header>

        {/* Main 64/36 split */}
        <div className="calc-grid">
          {/* Left: 4-step form */}
          <motion.div
            ref={formRef}
            {...reveal(0.07)}
            className="calc-panel calc-form scroll-mt-24"
            aria-label="Project budget calculator"
          >
            {/* Connected progress stepper */}
            <nav
              aria-label="Calculator steps"
              className="mb-6 flex items-center gap-1.5 border-b pb-5 sm:gap-2.5"
              style={{ borderColor: "var(--calc-line)" }}
            >
              {STEP_LABELS.map((label, i) => {
                const isCurrent = step === i;
                const isPassed = step > i;
                const isDisabled = i > seen;
                return (
                  <React.Fragment key={label}>
                    {i > 0 && (
                      <span
                        className="relative mb-5 h-[2px] flex-1 overflow-hidden rounded-full sm:mb-0"
                        style={{ backgroundColor: "var(--calc-line)" }}
                        aria-hidden="true"
                      >
                        <motion.span
                          className="block h-full w-full origin-left"
                          style={{ backgroundColor: "var(--calc-a)" }}
                          initial={false}
                          animate={{ scaleX: i <= step ? 1 : 0 }}
                          transition={
                            reduce ? { duration: 0 } : { duration: 0.38, ease: "easeOut" }
                          }
                        />
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isDisabled}
                      aria-current={isCurrent ? "step" : undefined}
                      onClick={() => goToStep(i)}
                      className="group inline-flex min-h-[44px] flex-col items-center gap-1.5 whitespace-nowrap rounded-lg px-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)] disabled:cursor-default sm:flex-row sm:gap-2 sm:text-[13px] lg:text-[14px]"
                      style={{
                        color: isCurrent
                          ? "var(--calc-text)"
                          : isPassed
                            ? "var(--calc-sub)"
                            : "var(--calc-sub)",
                        opacity: isDisabled ? 0.65 : 1,
                      }}
                    >
                      <span
                        className="flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border font-mono text-[12px] font-semibold transition-all duration-200 sm:h-[30px] sm:w-[30px]"
                        style={
                          isCurrent
                            ? {
                                backgroundColor: "var(--calc-a)",
                                borderColor: "transparent",
                                color: "var(--calc-on-a)",
                                boxShadow: "0 0 0 4px var(--calc-soft)",
                              }
                            : isPassed
                              ? {
                                  backgroundColor: "var(--calc-soft)",
                                  borderColor: "var(--calc-ink)",
                                  color: "var(--calc-ink)",
                                }
                              : {
                                  borderColor: "var(--calc-edge)",
                                  color: "var(--calc-sub)",
                                }
                        }
                      >
                        {isPassed ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-3.5 w-3.5 fill-none stroke-current"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <motion.path
                              d="M4 12l5 5L20 6"
                              initial={reduce ? false : { pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: reduce ? 0 : 0.28, ease: "easeOut" }}
                            />
                          </svg>
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span className="tracking-[-0.01em]">{label}</span>
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>

            {/* Step stage with directional slide & crossfade */}
            <div className="flex-1 min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={reduce ? false : { opacity: 0, x: direction * 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: direction * -10 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { duration: 0.22, ease: [0.2, 0.72, 0.3, 1] }
                  }
                >
                  <h3
                    ref={attachQuestionRef}
                    id="calculator-question"
                    tabIndex={-1}
                    className="mb-[18px] font-semibold leading-[1.2] tracking-[-0.04em] outline-none"
                    style={{ fontSize: "clamp(22px, 2.2vw, 30px)" }}
                  >
                    {STEP_QUESTIONS[step]}
                  </h3>

                  {/* Step 0: Project type */}
                  {step === 0 && (
                    <fieldset>
                      <legend className="sr-only">Project type</legend>
                      <div className="calc-options grid grid-cols-2 gap-3">
                        {PROJECT_TYPES.map((type) => {
                          const Icon = PROJECT_ICONS[type.id];
                          const checked = projectType === type.id;
                          return (
                            <label
                              key={type.id}
                              className="calc-choice"
                              data-checked={checked ? "true" : "false"}
                              data-wide={type.wide ? "true" : "false"}
                            >
                              <input
                                type="radio"
                                name="project-type"
                                value={type.id}
                                checked={checked}
                                onChange={() => setProjectType(type.id)}
                              />
                              <span
                                className="calc-choice-symbol block shrink-0"
                                style={{
                                  color: "var(--calc-ink)",
                                  marginBottom: type.wide ? 0 : 12,
                                }}
                                aria-hidden="true"
                              >
                                <Icon className="h-[25px] w-[25px] stroke-[1.55]" />
                              </span>
                              <span className="min-w-0 pr-5">
                                <strong className="block text-[15px] font-semibold tracking-[-0.02em] sm:text-[16px]">
                                  {type.label}
                                </strong>
                                <span
                                  className="mt-0.5 block text-[12.5px] leading-[1.45] sm:text-[13px]"
                                  style={{ color: "var(--calc-sub)" }}
                                >
                                  {type.desc}
                                </span>
                              </span>
                              <span className="calc-choice-mark" aria-hidden="true">
                                <motion.span
                                  initial={false}
                                  animate={{
                                    scale: checked ? 1 : 0.4,
                                    opacity: checked ? 1 : 0,
                                  }}
                                  transition={reduce ? { duration: 0 } : { duration: 0.16 }}
                                >
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </motion.span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}

                  {/* Step 1: Scope */}
                  {step === 1 && (
                    <div>
                      <div
                        className="mb-6 rounded-[16px] border p-5"
                        style={{
                          backgroundColor: "var(--calc-tile)",
                          borderColor: "var(--calc-line)",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label htmlFor="calc-pages-slider" className="text-[15px] font-semibold">
                            Pages or screens
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Remove a page"
                              disabled={pages <= MIN_PAGES}
                              onClick={() => setPages((p) => clampPages(p - 1))}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors hover:border-[var(--calc-edge)] hover:text-[var(--calc-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)] disabled:opacity-40"
                              style={{
                                backgroundColor: "var(--calc-panel)",
                                borderColor: "var(--calc-line)",
                              }}
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <output
                              htmlFor="calc-pages-slider"
                              className="min-w-[30px] text-center text-[20px] font-semibold tabular-nums"
                            >
                              {pages}
                            </output>
                            <button
                              type="button"
                              aria-label="Add a page"
                              disabled={pages >= MAX_PAGES}
                              onClick={() => setPages((p) => clampPages(p + 1))}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors hover:border-[var(--calc-edge)] hover:text-[var(--calc-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)] disabled:opacity-40"
                              style={{
                                backgroundColor: "var(--calc-panel)",
                                borderColor: "var(--calc-line)",
                              }}
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <input
                          id="calc-pages-slider"
                          type="range"
                          min={MIN_PAGES}
                          max={MAX_PAGES}
                          step={1}
                          value={pages}
                          onChange={(e) => setPages(clampPages(Number(e.target.value)))}
                          style={{ "--pos": sliderPos } as React.CSSProperties}
                          className="calc-slider my-5"
                        />
                        <div
                          className="flex justify-between text-[13px]"
                          style={{ color: "var(--calc-sub)" }}
                        >
                          <span>1 page</span>
                          <span>30 pages</span>
                        </div>
                      </div>

                      <fieldset>
                        <legend className="mb-3 text-[15px] font-semibold">
                          Preferred timeline
                        </legend>
                        <div className="grid gap-2.5">
                          {TIMELINES.map((t) => {
                            const Icon = TIMELINE_ICONS[t.id];
                            const checked = timeline === t.id;
                            return (
                              <label
                                key={t.id}
                                className="calc-choice"
                                data-checked={checked ? "true" : "false"}
                                data-wide="true"
                                style={{ paddingBlock: 13 }}
                              >
                                <input
                                  type="radio"
                                  name="project-timeline"
                                  value={t.id}
                                  checked={checked}
                                  onChange={() => setTimeline(t.id)}
                                />
                                <span
                                  className="calc-choice-symbol shrink-0"
                                  style={{ color: "var(--calc-ink)" }}
                                  aria-hidden="true"
                                >
                                  <Icon className="h-5 w-5 stroke-[1.6]" />
                                </span>
                                <span className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-0.5 pr-4">
                                  <strong className="text-[15px] font-semibold tracking-[-0.015em]">
                                    {t.label}
                                  </strong>
                                  <span
                                    className="font-mono text-[12.5px]"
                                    style={{ color: "var(--calc-sub)" }}
                                  >
                                    {t.window} ·{" "}
                                    <span
                                      style={{
                                        color: checked ? "var(--calc-ink)" : "var(--calc-sub)",
                                        fontWeight: 600,
                                      }}
                                    >
                                      {t.adjustmentLabel}
                                    </span>
                                  </span>
                                </span>
                                <span className="calc-choice-mark" aria-hidden="true">
                                  <motion.span
                                    initial={false}
                                    animate={{
                                      scale: checked ? 1 : 0.4,
                                      opacity: checked ? 1 : 0,
                                    }}
                                    transition={reduce ? { duration: 0 } : { duration: 0.16 }}
                                  >
                                    <Check className="h-3 w-3 stroke-[3]" />
                                  </motion.span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {/* Step 2: Features */}
                  {step === 2 && (
                    <div>
                      <p
                        className="mb-4 text-[14.5px] leading-[1.5]"
                        style={{ color: "var(--calc-sub)" }}
                      >
                        Optional add-ons, shown before the timeline adjustment.
                      </p>
                      <fieldset>
                        <legend className="sr-only">Optional features</legend>
                        <div className="calc-options grid grid-cols-2 gap-3">
                          {FEATURES.map((f) => {
                            const Icon = FEATURE_ICONS[f.id];
                            const checked = features.includes(f.id);
                            return (
                              <label
                                key={f.id}
                                className="calc-choice"
                                data-checked={checked ? "true" : "false"}
                                data-addon="true"
                                style={{ padding: 15 }}
                              >
                                <input
                                  type="checkbox"
                                  name="project-features"
                                  value={f.id}
                                  checked={checked}
                                  onChange={() => toggleFeature(f.id)}
                                />
                                <span
                                  className="calc-choice-symbol mb-2.5 block shrink-0"
                                  style={{ color: "var(--calc-ink)" }}
                                  aria-hidden="true"
                                >
                                  <Icon className="h-[22px] w-[22px] stroke-[1.6]" />
                                </span>
                                <span className="min-w-0 pr-5">
                                  <strong className="block text-[15px] font-semibold tracking-[-0.015em]">
                                    {f.label}
                                  </strong>
                                  <span
                                    className="mt-1.5 block font-mono text-[13px] font-medium"
                                    style={{ color: "var(--calc-ink)" }}
                                  >
                                    + {formatUSD(f.cost)}
                                  </span>
                                </span>
                                <span className="calc-choice-mark" aria-hidden="true">
                                  <motion.span
                                    initial={false}
                                    animate={{
                                      scale: checked ? 1 : 0.4,
                                      opacity: checked ? 1 : 0,
                                    }}
                                    transition={reduce ? { duration: 0 } : { duration: 0.16 }}
                                  >
                                    <Check className="h-3 w-3 stroke-[3]" />
                                  </motion.span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {/* Step 3: Estimate Review */}
                  {step === 3 && selectedType && estimate && (
                    <div>
                      <div className="divide-y" style={{ borderColor: "var(--calc-line)" }}>
                        {[
                          {
                            title: "Project type",
                            stepIdx: 0,
                            detail: `${selectedType.label} · ${formatUSD(selectedType.base)} base`,
                          },
                          {
                            title: "Scope",
                            stepIdx: 1,
                            detail: `${estimate.pages} ${estimate.pages === 1 ? "screen" : "screens"} × ${formatUSD(estimate.perPage)} (${formatUSD(estimate.pagesCost)}) · ${selectedTimeline.label} (${selectedTimeline.window}, ${selectedTimeline.adjustmentLabel})`,
                          },
                          {
                            title: "Features",
                            stepIdx: 2,
                            detail:
                              selectedFeatures.length > 0
                                ? `${selectedFeatures.map((f) => f.label).join(", ")} · +${formatUSD(estimate.featureCost)}`
                                : "No optional add-ons selected",
                          },
                        ].map((row) => (
                          <div
                            key={row.title}
                            className="flex items-center justify-between gap-4 py-3.5"
                            style={{ borderColor: "var(--calc-line)" }}
                          >
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold">{row.title}</p>
                              <p
                                className="mt-0.5 text-[13.5px] leading-[1.5]"
                                style={{ color: "var(--calc-sub)" }}
                              >
                                {row.detail}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => goToStep(row.stepIdx)}
                              aria-label={`Edit ${row.title}`}
                              className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-2 text-sm font-medium transition-colors hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)]"
                              style={{ color: "var(--calc-ink)" }}
                            >
                              Edit
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Final USD range + actions */}
                      <div
                        className="mt-4 border-t pt-5"
                        style={{ borderColor: "var(--calc-line)" }}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-[22px] font-semibold tracking-[-0.04em] tabular-nums sm:text-[26px]">
                            {formatUSDRange(estimate.low, estimate.high)}{" "}
                            <span
                              className="font-mono text-xs font-medium tracking-normal"
                              style={{ color: "var(--calc-sub)" }}
                            >
                              USD
                            </span>
                          </span>
                          {estimate.multiplier !== 1 && (
                            <span
                              className="font-mono text-xs"
                              style={{ color: "var(--calc-ink)" }}
                            >
                              {estimate.timelineAdjustment >= 0 ? "+" : "−"}
                              {formatUSD(Math.abs(estimate.timelineAdjustment))} timeline adj.
                            </span>
                          )}
                        </div>
                        <p
                          className="mt-1.5 text-[13.5px] leading-[1.55]"
                          style={{ color: "var(--calc-sub)" }}
                        >
                          Includes your {selectedTimeline.label.toLowerCase()} timeline adjustment.
                          A planning estimate — nothing is sent until you reach out.
                        </p>

                        <div className="mt-5 flex flex-wrap items-center gap-3">
                          <a
                            href="#contact"
                            onClick={handleContactClick}
                            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-[12px] px-5 text-[15px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)]"
                            style={{
                              backgroundColor: "var(--calc-a)",
                              color: "var(--calc-on-a)",
                              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
                            }}
                          >
                            <span>Discuss project</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </a>

                          <button
                            type="button"
                            onClick={() => copyBriefText(false)}
                            className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border px-4 text-[14px] font-medium transition-colors hover:border-[var(--calc-edge)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)]"
                            style={{
                              backgroundColor: "var(--calc-tile)",
                              borderColor: "var(--calc-line)",
                              color: "var(--calc-text)",
                            }}
                          >
                            {copyStatus === "copied" ? (
                              <>
                                <Check
                                  className="h-4 w-4"
                                  style={{ color: "var(--calc-ink)" }}
                                  aria-hidden="true"
                                />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" aria-hidden="true" />
                                <span>Copy brief</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setBriefOpen(true)}
                            className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)]"
                            style={{ color: "var(--calc-sub)" }}
                          >
                            View brief
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom step navigation (hidden primary CTA on Step 3 where Discuss/Copy live) */}
            {step < 3 ? (
              <div
                className="calc-actions mt-6 flex items-center justify-between gap-3"
                data-first={step === 0 ? "true" : "false"}
              >
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={() => goToStep(step - 1)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors hover:text-[var(--calc-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)]"
                    style={{ color: "var(--calc-sub)" }}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span
                    className="calc-helper-desktop text-[13px]"
                    style={{ color: "var(--calc-sub)" }}
                  >
                    Select one project type
                  </span>
                )}

                {/* Compact estimate visible on tablet/mobile (<= 920px) */}
                {estimate && (
                  <div className="calc-mobile-cost" aria-hidden="true">
                    <span className="text-[12px]" style={{ color: "var(--calc-sub)" }}>
                      Estimated USD
                    </span>
                    <b
                      className="text-[15px] font-semibold tracking-[-0.03em] tabular-nums"
                      style={{ color: "var(--calc-text)" }}
                    >
                      {formatUSDRange(estimate.low, estimate.high)}
                    </b>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!projectType}
                  onClick={() => goToStep(step + 1)}
                  className="group ml-auto inline-flex min-h-[48px] items-center gap-2.5 rounded-[12px] px-5 text-[15px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)] disabled:cursor-not-allowed sm:ml-0"
                  style={
                    projectType
                      ? {
                          backgroundColor: "var(--calc-a)",
                          color: "var(--calc-on-a)",
                          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
                        }
                      : {
                          backgroundColor: "var(--calc-tile)",
                          color: "var(--calc-sub)",
                          border: "1px solid var(--calc-line)",
                        }
                  }
                >
                  <span>{step === 2 ? "See estimate" : "Continue"}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-enabled:group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            ) : (
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors hover:text-[var(--calc-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ink)]"
                  style={{ color: "var(--calc-sub)" }}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
              </div>
            )}
          </motion.div>

          {/* Right: Live receipt panel (always mounted) */}
          <motion.aside
            {...reveal(0.14)}
            className="calc-panel calc-receipt"
            aria-label="Live estimate"
          >
            <div className="flex min-h-[32px] items-center justify-between gap-3">
              <span
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.13em]"
                style={{ color: "var(--calc-ink)" }}
              >
                Estimated budget
              </span>
              <span
                className="font-mono text-[13px]"
                style={{ color: "var(--calc-sub)" }}
              >
                USD
              </span>
            </div>

            <BudgetPriceTicker
              low={estimate?.low ?? 0}
              high={estimate?.high ?? 0}
              hasSelection={Boolean(estimate)}
              className={
                estimate
                  ? "flex min-h-[60px] items-center whitespace-nowrap font-semibold tracking-[-0.055em] leading-[1.15] tabular-nums text-[clamp(27px,2.6vw,38px)]"
                  : "flex min-h-[60px] items-center font-semibold tracking-[-0.04em] leading-[1.2] text-[26px] sm:text-[29px]"
              }
            />

            <BudgetReceiptArt
              projectType={projectType}
              featureCount={features.length}
              step={step}
              entered={entered}
            />

            <div
              className="calc-dash mb-[18px] border-t border-dashed"
              style={{ borderColor: "var(--calc-edge)" }}
              aria-hidden="true"
            />

            <dl className="calc-summary grid gap-3.5">
              {[
                { label: "Project", value: selectedType?.label ?? "—" },
                { label: "Pages / screens", value: String(pages) },
                {
                  label: "Timeline",
                  value: `${selectedTimeline.label} · ${selectedTimeline.window}`,
                },
                {
                  label: "Add-ons",
                  value:
                    selectedFeatures.length > 0 && estimate
                      ? `${selectedFeatures.length} · +${formatUSD(estimate.featureCost)}`
                      : "None",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 text-[14px]"
                >
                  <dt style={{ color: "var(--calc-sub)" }}>{row.label}</dt>
                  <dd
                    className="text-right font-medium"
                    style={{ color: "var(--calc-text)" }}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p
              className="calc-disclaimer mt-[22px] border-t pt-[17px] text-[13px] leading-[1.5]"
              style={{ borderColor: "var(--calc-line)", color: "var(--calc-sub)" }}
            >
              A planning estimate in USD. Final pricing depends on the agreed scope.
            </p>
          </motion.aside>
        </div>

        {/* Polite status announcement for settled budget changes */}
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>
      </div>

      {/* Accessible Project Brief dialog (fallback for clipboard restrictions + inspectable brief) */}
      <Dialog.Root open={briefOpen} onOpenChange={setBriefOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
          <Dialog.Content
            style={{
              backgroundColor: "var(--card)",
              color: "var(--fg)",
              borderColor: "var(--border)",
            }}
            className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,470px)] -translate-x-1/2 -translate-y-1/2 rounded-[20px] border p-6 shadow-2xl outline-none"
          >
            <div className="flex items-center justify-between gap-3">
              <Dialog.Title className="text-[22px] font-semibold tracking-[-0.04em]">
                Project brief
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close project brief"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="mt-1 text-sm text-muted-foreground">
              This brief stays on your device. Nothing has been sent.
            </Dialog.Description>
            <textarea
              ref={briefTextareaRef}
              readOnly
              rows={8}
              value={briefText}
              aria-label="Your project brief"
              className="mt-4 w-full resize-y rounded-xl border border-border bg-muted/50 p-4 font-mono text-[13px] leading-[1.6] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-accent-text" role="status">
                {copyStatus === "copied"
                  ? "Copied"
                  : copyStatus === "fallback"
                    ? "Text selected for copying"
                    : ""}
              </span>
              <button
                type="button"
                onClick={() => copyBriefText(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy brief</span>
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
