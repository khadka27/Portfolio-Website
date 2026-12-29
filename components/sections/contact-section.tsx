"use client";

import * as React from "react";
import { Playfair_Display } from "next/font/google";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useTheme } from "next-themes";
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  FilePlus2,
  Github,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Send,
  User,
  X,
} from "lucide-react";
import { siteConfig } from "@/lib/site";
import {
  BRIEF_UPDATED_EVENT,
  type PendingProjectBrief,
  clearPendingProjectBrief,
  readPendingProjectBrief,
} from "@/lib/project-brief-handoff";
import PokharaDuskArt from "@/components/sections/pokhara-dusk-art";
import ContactPaperPlane from "@/components/sections/contact-paper-plane";

const playfairItalic = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["italic"],
  display: "swap",
});

const MAX_MESSAGE_LENGTH = 2000;
const MAX_NAME_LENGTH = 120;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GITHUB_URL = "https://github.com/khadka27";
const LINKEDIN_URL = "https://linkedin.com/in/khadka27";

const NEPAL_TIME_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kathmandu",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

interface FormValues {
  name: string;
  email: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

function validateValues(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const message = values.message.trim();

  if (!name) {
    errors.name = "Please enter your name.";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_RE.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!message) {
    errors.message = "Please add a short message about your project.";
  } else if (message.length > MAX_MESSAGE_LENGTH) {
    errors.message = `Message exceeds ${MAX_MESSAGE_LENGTH.toLocaleString("en-US")} characters (${message.length.toLocaleString("en-US")} / ${MAX_MESSAGE_LENGTH.toLocaleString("en-US")}). Please shorten it before sending.`;
  }

  return errors;
}

function getFirstName(fullName: string): string | null {
  const trimmed = fullName.trim();
  if (!trimmed) return null;
  const first = trimmed.split(/\s+/)[0];
  return first ? first.slice(0, 40) : null;
}

const CONTACT_SCOPED_CSS = `
  #contact {
    --ct-bg: #FAF7F2;
    --ct-surface: #FFFFFF;
    --ct-input: #F4F1EB;
    --ct-fg: #191817;
    --ct-muted: #585552;
    --ct-accent: var(--primary, #FF8744);
    --ct-accent-hover: var(--primary-hover, #FF995E);
    --ct-accent-text: var(--accent-text, #A9410E);
    --ct-on-accent: var(--primary-fg, #140E09);
    --ct-border: rgba(25, 24, 23, 0.11);
    --ct-field-border: rgba(25, 24, 23, 0.18);
    --ct-shadow: 0 24px 60px rgba(20, 16, 12, 0.10), 0 2px 10px rgba(20, 16, 12, 0.04);
    --ct-halo: var(--pg-accent-selection, rgba(255, 135, 68, 0.24));
    --ct-green: #16a34a;
    --ct-green-halo: rgba(22, 163, 74, 0.2);
    --ct-error: #B91C1C;
    --ct-art-fg: #FAF8F4;
  }
  .dark #contact {
    --ct-bg: #07080A;
    --ct-surface: #121417;
    --ct-input: #090B0E;
    --ct-fg: #FAF8F4;
    --ct-muted: #B6B9C2;
    --ct-accent: var(--primary, #FF8744);
    --ct-accent-hover: var(--primary-hover, #FF995E);
    --ct-accent-text: var(--accent-text, #FF8744);
    --ct-on-accent: var(--primary-fg, #140E09);
    --ct-border: rgba(255, 255, 255, 0.10);
    --ct-field-border: rgba(255, 255, 255, 0.13);
    --ct-shadow: 0 32px 80px rgba(0, 0, 0, 0.65), 0 2px 12px rgba(0, 0, 0, 0.35);
    --ct-halo: var(--pg-accent-selection, rgba(255, 135, 68, 0.24));
    --ct-green: #22c55e;
    --ct-green-halo: rgba(34, 197, 94, 0.26);
    --ct-error: #F87171;
    --ct-art-fg: #FAF8F4;
  }

  #contact .ct-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 540px);
    gap: 56px;
    align-items: start;
  }

  #contact .ct-left {
    padding-top: 0;
    max-width: 450px;
  }

  #contact .ct-panel {
    background: var(--ct-surface);
    border: 1px solid var(--ct-border);
    border-radius: 26px;
    padding: 36px 38px 34px;
    box-shadow: var(--ct-shadow);
    position: relative;
  }

  #contact .ct-field-wrap {
    position: relative;
  }
  #contact .ct-field-icon {
    color: var(--ct-muted);
    transition: color 0.16s ease;
    pointer-events: none;
  }
  #contact .ct-field-wrap:focus-within .ct-field-icon {
    color: var(--ct-accent-text);
  }

  #contact .ct-input,
  #contact .ct-textarea {
    width: 100%;
    background: var(--ct-input);
    border: 1px solid var(--ct-field-border);
    border-radius: 13px;
    color: var(--ct-fg);
    font-size: 16px;
    line-height: 1.5;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
    outline: none;
  }
  #contact .ct-input {
    height: 55px;
    padding: 0 16px 0 46px;
  }
  #contact .ct-textarea {
    min-height: 158px;
    padding: 15px 18px 34px 18px;
    resize: vertical;
  }
  #contact .ct-input::placeholder,
  #contact .ct-textarea::placeholder {
    color: var(--ct-muted);
    opacity: 0.72;
  }
  #contact .ct-input:focus,
  #contact .ct-textarea:focus {
    border-color: var(--ct-accent-text);
    box-shadow: 0 0 0 3px var(--ct-halo);
  }
  #contact .ct-input[aria-invalid="true"],
  #contact .ct-textarea[aria-invalid="true"] {
    border-color: var(--ct-error);
  }

  #contact .ct-social-link:hover .ct-arrow,
  #contact .ct-social-link:focus-visible .ct-arrow {
    transform: translate(2.5px, -2.5px);
  }
  #contact .ct-arrow {
    transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
  }

  #contact .ct-desktop-art {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: clamp(390px, 34vw, 490px);
    pointer-events: none;
    overflow: hidden;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 100%);
  }
  #contact .ct-mobile-band {
    display: none;
  }

  @media (min-width: 1440px) {
    #contact .ct-desktop-art {
      height: 410px;
    }
  }
  @media (min-width: 1800px) {
    #contact .ct-desktop-art {
      height: 435px;
    }
  }

  @media (max-width: 1120px) {
    #contact .ct-grid {
      gap: 36px;
      grid-template-columns: minmax(0, 1fr) minmax(0, 480px);
    }
    #contact .ct-panel {
      padding: 28px;
    }
  }

  @media (max-width: 920px) {
    #contact .ct-grid {
      grid-template-columns: 1fr;
      gap: 0;
    }
    #contact .ct-left {
      padding-top: 0;
      max-width: 100%;
    }
    #contact .ct-desktop-art,
    #contact .ct-desktop-clock {
      display: none !important;
    }
    #contact .ct-mobile-band {
      display: block;
      position: relative;
      height: clamp(190px, 44vw, 250px);
      margin: 20px -16px -14px;
      overflow: hidden;
      -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 16%, black 100%);
      mask-image: linear-gradient(to bottom, transparent 0%, black 16%, black 100%);
    }
    #contact .ct-panel {
      padding: 22px 20px;
      border-radius: 20px;
      margin-top: 0;
    }
  }

  @media (max-width: 360px) {
    #contact .ct-plane-wrap {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #contact .ct-arrow,
    #contact .ct-input,
    #contact .ct-textarea {
      transition: none !important;
    }
  }
`;

export default function ContactSection() {
  const reduce = !!useReducedMotion();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const sectionRef = React.useRef<HTMLElement>(null);
  const nameRef = React.useRef<HTMLInputElement | null>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const messageRef = React.useRef<HTMLTextAreaElement>(null);
  const mailLinkRef = React.useRef<HTMLAnchorElement>(null);
  const copyBtnRef = React.useRef<HTMLButtonElement>(null);
  const pendingFocusRef = React.useRef<"success" | "name" | null>(null);

  const attachNameRef = React.useCallback((node: HTMLInputElement | null) => {
    nameRef.current = node;
    if (node && pendingFocusRef.current === "name") {
      pendingFocusRef.current = null;
      requestAnimationFrame(() => node.focus({ preventScroll: true }));
    }
  }, []);

  const attachSuccessRef = React.useCallback((node: HTMLHeadingElement | null) => {
    if (node && pendingFocusRef.current === "success") {
      pendingFocusRef.current = null;
      requestAnimationFrame(() => node.focus({ preventScroll: true }));
    }
  }, []);

  const [revealed, setRevealed] = React.useState(false);
  const [nepalTime, setNepalTime] = React.useState<string>("");

  const [form, setForm] = React.useState<FormValues>({ name: "", email: "", message: "" });
  const [touched, setTouched] = React.useState<Record<keyof FormValues, boolean>>({
    name: false,
    email: false,
    message: false,
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [planeLaunching, setPlaneLaunching] = React.useState(false);
  const [submitState, setSubmitState] = React.useState<
    | { kind: "idle" }
    | { kind: "success"; firstName: string | null; previewUrl: string | null }
    | { kind: "error"; message: string; unconfigured: boolean }
  >({ kind: "idle" });

  const [copyState, setCopyState] = React.useState<"idle" | "copied" | "failed">("idle");
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pendingBrief, setPendingBrief] = React.useState<PendingProjectBrief | null>(null);

  React.useEffect(() => {
    setMounted(true);

    const updateClock = () => {
      try {
        setNepalTime(NEPAL_TIME_FMT.format(new Date()));
      } catch {
        setNepalTime("");
      }
    };
    updateClock();
    const interval = setInterval(updateClock, 60_000);

    // Load any saved project estimate brief from the calculator without overwriting drafts.
    setPendingBrief(readPendingProjectBrief());
    const onBriefUpdated = (e: Event) => {
      const detail = (e as CustomEvent<PendingProjectBrief | null>).detail;
      setPendingBrief(detail ?? readPendingProjectBrief());
    };
    window.addEventListener(BRIEF_UPDATED_EVENT, onBriefUpdated);

    // Reveal immediately if loaded directly at #contact.
    if (window.location.hash === "#contact") {
      setRevealed(true);
    }

    return () => {
      clearInterval(interval);
      window.removeEventListener(BRIEF_UPDATED_EVENT, onBriefUpdated);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  React.useEffect(() => {
    if (revealed) return;
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          obs.disconnect();
        }
      },
      { threshold: 0.16 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [revealed]);

  const isLight = mounted && resolvedTheme === "light";

  const handleRevealImmediately = () => {
    if (!revealed) setRevealed(true);
  };

  const handleCopyEmail = async () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    try {
      await navigator.clipboard.writeText(siteConfig.email);
      setCopyState("copied");
      copyTimerRef.current = setTimeout(() => setCopyState("idle"), 1600);
    } catch {
      setCopyState("failed");
      // Select the mailto link text as a polite non-destructive fallback, keeping focus on Copy button.
      const linkEl = mailLinkRef.current;
      if (linkEl && window.getSelection) {
        const range = document.createRange();
        range.selectNodeContents(linkEl);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      requestAnimationFrame(() => copyBtnRef.current?.focus({ preventScroll: true }));
    }
  };

  const updateField = (field: keyof FormValues, value: string) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (touched[field]) {
      setErrors(validateValues(next));
    }
    if (submitState.kind === "error") {
      setSubmitState({ kind: "idle" });
    }
  };

  const handleBlur = (field: keyof FormValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateValues(form));
  };

  const briefAlreadyInserted = Boolean(
    pendingBrief && form.message.includes(pendingBrief.text.trim())
  );

  const handleInsertBrief = () => {
    if (!pendingBrief || briefAlreadyInserted) return;
    const current = form.message;
    // Never overwrite existing draft; never silently truncate if exceeding limit.
    const nextMessage = current.trim().length > 0
      ? `${current.trimEnd()}\n\n${pendingBrief.text}`
      : pendingBrief.text;
    const nextForm = { ...form, message: nextMessage };
    setForm(nextForm);
    setTouched((prev) => ({ ...prev, message: true }));
    setErrors(validateValues(nextForm));
    messageRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setRevealed(true);
    setTouched({ name: true, email: true, message: true });
    const nextErrors = validateValues(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.message) messageRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitState({ kind: "idle" });
    if (!reduce) {
      setPlaneLaunching(true);
      setTimeout(() => setPlaneLaunching(false), 360);
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success) {
        const msg =
          typeof data?.error === "string" && data.error.trim()
            ? data.error
            : "Something went wrong while sending your message. Please try again.";
        const unconfigured = /smtp settings (not configured|missing)/i.test(msg);
        setSubmitState({ kind: "error", message: msg, unconfigured });
        return;
      }

      const firstName = getFirstName(form.name);
      pendingFocusRef.current = "success";
      setSubmitState({
        kind: "success",
        firstName,
        previewUrl: typeof data.previewUrl === "string" ? data.previewUrl : null,
      });
      setForm({ name: "", email: "", message: "" });
      setTouched({ name: false, email: false, message: false });
      setErrors({});
      clearPendingProjectBrief();
    } catch {
      setSubmitState({
        kind: "error",
        message: "Could not reach the server. Your draft is safe — please try again or email me directly.",
        unconfigured: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSuccess = () => {
    pendingFocusRef.current = "name";
    setSubmitState({ kind: "idle" });
  };

  const messageLen = form.message.length;
  const overLimit = messageLen > MAX_MESSAGE_LENGTH;

  // Motion helpers (keep content readable even before reveal triggers).
  const revealLine = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0.01, y: 22 },
          animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0.01, y: 22 },
          transition: { duration: 0.66, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="relative overflow-x-clip scroll-mt-24 border-t border-border/50"
      style={{ backgroundColor: "var(--ct-bg)", color: "var(--ct-fg)" }}
    >
      <style>{CONTACT_SCOPED_CSS}</style>

      {/* Desktop full-bleed Pokhara Dusk landscape behind copy & lower form */}
      <div className="ct-desktop-art" aria-hidden="true">
        <PokharaDuskArt
          revealed={revealed}
          variant="desktop"
          isLight={isLight}
          className="h-full w-full object-cover object-bottom"
        />
      </div>

      {/* Main content container aligned with Projects & Calculator */}
      <div className="relative z-10 mx-auto w-full max-w-[1170px] px-4 pb-16 pt-[56px] sm:px-6 lg:px-8 lg:pb-[165px] lg:pt-[68px]">
        <div className="ct-grid">
          {/* Left column — invitation, email, socials */}
          <div className="ct-left">
            {/* Availability line */}
            <motion.div
              {...revealLine(0)}
              className="mb-6 flex items-center gap-2.5"
            >
              <span
                className="relative inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: "var(--ct-green)",
                  boxShadow: "0 0 0 4px var(--ct-green-halo)",
                }}
                aria-hidden="true"
              />
              <span
                className="font-mono text-[12px] font-medium uppercase tracking-[0.14em]"
                style={{ color: "var(--ct-muted)" }}
              >
                Available for freelance work
              </span>
            </motion.div>

            {/* Semantic two-line H2: bold sans + expressive italic serif */}
            <h2
              className="tracking-[-0.055em]"
              style={{
                fontSize: "clamp(48px, 6.6vw, 94px)",
                lineHeight: 0.96,
              }}
            >
              <span className="block overflow-hidden pb-1">
                <motion.span
                  {...revealLine(0.06)}
                  className="block font-bold"
                  style={{ color: "var(--ct-fg)" }}
                >
                  Let&rsquo;s work{" "}
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-4 pr-3">
                <motion.span
                  {...revealLine(0.15)}
                  className={`${playfairItalic.className} ct-together block italic font-semibold tracking-[-0.02em]`}
                  style={{
                    color: "var(--ct-accent-text)",
                    fontSize: "1.06em",
                    lineHeight: 1.04,
                  }}
                >
                  together<span style={{ color: "var(--ct-accent)" }}>.</span>
                </motion.span>
              </span>
            </h2>

            {/* Supporting copy */}
            <motion.p
              {...revealLine(0.24)}
              className="mt-4 max-w-[430px] text-[17px] leading-[1.58] sm:text-[18px]"
              style={{ color: "var(--ct-muted)" }}
            >
              Have a project in mind? Tell me what you&apos;re building and where
              you could use a hand.
            </motion.p>

            {/* Direct email + independent Copy button */}
            <motion.div
              {...revealLine(0.31)}
              className="mt-7 flex flex-wrap items-center gap-2"
            >
              <Mail
                className="h-[18px] w-[18px] shrink-0"
                style={{ color: "var(--ct-accent)" }}
                aria-hidden="true"
              />
              <a
                ref={mailLinkRef}
                href={`mailto:${siteConfig.email}`}
                className="break-all text-[15.5px] font-medium underline-offset-4 transition-colors hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ct-accent-text)] sm:text-[16px]"
                style={{ color: "var(--ct-fg)" }}
              >
                {siteConfig.email}
              </a>

              <button
                ref={copyBtnRef}
                type="button"
                onClick={handleCopyEmail}
                aria-label={copyState === "copied" ? "Email copied" : copyState === "failed" ? "Select email" : "Copy email address"}
                title={copyState === "failed" ? "Select email" : "Copy email"}
                className="group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ct-accent-text)]"
                style={{ color: copyState === "copied" ? "var(--ct-accent-text)" : "var(--ct-muted)" }}
              >
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors group-hover:border-[var(--ct-accent-text)] group-hover:text-[var(--ct-fg)]"
                  style={{
                    borderColor: copyState === "copied" ? "var(--ct-accent)" : "var(--ct-field-border)",
                    backgroundColor: "var(--ct-surface)",
                  }}
                >
                  {copyState === "copied" ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
              </button>

              {copyState === "failed" && (
                <span className="text-xs font-medium" style={{ color: "var(--ct-muted)" }}>
                  Select email above to copy
                </span>
              )}

              <span className="sr-only" role="status" aria-live="polite">
                {copyState === "copied"
                  ? "Email copied"
                  : copyState === "failed"
                    ? "Could not copy automatically. Email address selected."
                    : ""}
              </span>
            </motion.div>

            {/* Social row */}
            <motion.div
              {...revealLine(0.38)}
              className="mt-4 flex flex-wrap items-center gap-5"
            >
              {[
                { label: "GitHub", href: GITHUB_URL, Icon: Github },
                { label: "LinkedIn", href: LINKEDIN_URL, Icon: Linkedin },
              ].map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ct-social-link inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-1 text-[14.5px] font-medium transition-colors hover:text-[var(--ct-fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ct-accent-text)]"
                  style={{ color: "var(--ct-muted)" }}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                  <ArrowUpRight className="ct-arrow h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ))}
            </motion.div>
          </div>

          {/* Mobile cropped scenic band with location & Nepal clock */}
          <div className="ct-mobile-band" aria-hidden="true">
            <PokharaDuskArt
              revealed={revealed}
              variant="mobile"
              isLight={isLight}
              className="h-full w-full object-cover object-bottom sm:hidden"
            />
            <PokharaDuskArt
              revealed={revealed}
              variant="desktop"
              isLight={isLight}
              className="hidden h-full w-full object-cover object-bottom sm:block"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-center gap-2 px-4 font-mono text-[11.5px] text-[#FAF8F4]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--ct-accent)]" aria-hidden="true" />
              <span>
                Pokhara, Nepal
                {nepalTime ? ` / ${nepalTime} NPT` : ""}
              </span>
            </div>
          </div>

          {/* Right column — message form panel with integrated flying paper plane */}
          <div className="relative">
            <motion.div
              initial={reduce ? false : { opacity: 0.01, y: 20 }}
              animate={revealed || reduce ? { opacity: 1, y: 0 } : { opacity: 0.01, y: 20 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: 0.62, delay: 0.17, ease: [0.22, 1, 0.36, 1] }
              }
              className="ct-panel min-h-[540px]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {submitState.kind === "success" ? (
                  <motion.div
                    key="success"
                    initial={reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className="flex min-h-[464px] flex-col items-start justify-center py-8"
                  >
                    <div
                      className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border"
                      style={{
                        borderColor: "var(--ct-accent)",
                        backgroundColor: "var(--ct-halo)",
                        color: "var(--ct-accent-text)",
                      }}
                      aria-hidden="true"
                    >
                      <Check className="h-7 w-7 stroke-[2.2]" />
                    </div>
                    <h3
                      ref={attachSuccessRef}
                      tabIndex={-1}
                      className="text-[28px] font-semibold tracking-[-0.04em] outline-none"
                      style={{ color: "var(--ct-fg)" }}
                    >
                      Message sent<span style={{ color: "var(--ct-accent)" }}>.</span>
                    </h3>
                    <p
                      className="mt-2.5 max-w-[380px] text-[16px] leading-[1.6]"
                      style={{ color: "var(--ct-muted)" }}
                    >
                      {submitState.firstName
                        ? `Thanks, ${submitState.firstName}. I’ll get back to you within 24 hours.`
                        : "Thanks for reaching out. I’ll get back to you within 24 hours."}
                    </p>

                    {submitState.previewUrl && (
                      <a
                        href={submitState.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4"
                        style={{ color: "var(--ct-accent-text)" }}
                      >
                        View test email preview
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleResetSuccess}
                      className="mt-7 inline-flex min-h-[48px] items-center gap-2 rounded-[13px] border px-5 text-[15px] font-medium transition-colors hover:border-[var(--ct-accent-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ct-accent-text)]"
                      style={{
                        backgroundColor: "var(--ct-input)",
                        borderColor: "var(--ct-field-border)",
                        color: "var(--ct-fg)",
                      }}
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="form"
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.2 }}
                  >
                    <div className="mb-5 flex items-center justify-between gap-4">
                      <h3
                        className="text-[24px] font-bold tracking-[-0.035em] sm:text-[26px]"
                        style={{ color: "var(--ct-fg)" }}
                      >
                        Send a message
                      </h3>
                      <div className="ct-plane-wrap pointer-events-none -my-3 -mr-2 hidden w-[124px] shrink-0 sm:w-[138px] min-[361px]:block">
                        <ContactPaperPlane revealed={revealed} className="h-auto w-full overflow-visible" />
                      </div>
                    </div>

                    {/* Optional project brief handoff from #calculator */}
                    {pendingBrief && (
                      <div
                        className="mb-5 rounded-xl border p-3.5"
                        style={{
                          backgroundColor: "var(--ct-input)",
                          borderColor: "var(--ct-field-border)",
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em]"
                              style={{ color: "var(--ct-accent-text)" }}
                            >
                              Estimate ready
                            </p>
                            <p
                              className="mt-0.5 text-[13px] leading-[1.45]"
                              style={{ color: "var(--ct-muted)" }}
                            >
                              {pendingBrief.summary}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => clearPendingProjectBrief()}
                            aria-label="Dismiss project brief"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ct-accent-text)] dark:hover:bg-white/10"
                            style={{ color: "var(--ct-muted)" }}
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleInsertBrief}
                          disabled={briefAlreadyInserted}
                          className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors hover:border-[var(--ct-accent-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ct-accent-text)] disabled:opacity-60"
                          style={{
                            borderColor: "var(--ct-field-border)",
                            color: "var(--ct-fg)",
                          }}
                        >
                          {briefAlreadyInserted ? (
                            <>
                              <Check className="h-3.5 w-3.5" style={{ color: "var(--ct-accent-text)" }} aria-hidden="true" />
                              <span>Brief inserted</span>
                            </>
                          ) : (
                            <>
                              <FilePlus2 className="h-3.5 w-3.5" style={{ color: "var(--ct-accent-text)" }} aria-hidden="true" />
                              <span>Insert project brief</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} noValidate className="space-y-[22px]">
                      {/* Your name */}
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="mb-2 block text-[13.5px] font-medium"
                          style={{ color: "var(--ct-fg)" }}
                        >
                          Your name
                        </label>
                        <div className="ct-field-wrap">
                          <User
                            className="ct-field-icon absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2"
                            aria-hidden="true"
                          />
                          <input
                            ref={attachNameRef}
                            id="contact-name"
                            name="name"
                            type="text"
                            autoComplete="name"
                            placeholder="Your full name"
                            value={form.name}
                            onFocus={handleRevealImmediately}
                            onChange={(e) => updateField("name", e.target.value)}
                            onBlur={() => handleBlur("name")}
                            aria-invalid={Boolean(errors.name)}
                            aria-describedby={errors.name ? "contact-name-error" : undefined}
                            className="ct-input"
                          />
                        </div>
                        {errors.name && (
                          <p
                            id="contact-name-error"
                            role="alert"
                            className="mt-1.5 text-[13px] leading-[1.4]"
                            style={{ color: "var(--ct-error)" }}
                          >
                            {errors.name}
                          </p>
                        )}
                      </div>

                      {/* Email address */}
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="mb-2 block text-[13.5px] font-medium"
                          style={{ color: "var(--ct-fg)" }}
                        >
                          Email address
                        </label>
                        <div className="ct-field-wrap">
                          <Mail
                            className="ct-field-icon absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2"
                            aria-hidden="true"
                          />
                          <input
                            ref={emailRef}
                            id="contact-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onFocus={handleRevealImmediately}
                            onChange={(e) => updateField("email", e.target.value)}
                            onBlur={() => handleBlur("email")}
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? "contact-email-error" : undefined}
                            className="ct-input"
                          />
                        </div>
                        {errors.email && (
                          <p
                            id="contact-email-error"
                            role="alert"
                            className="mt-1.5 text-[13px] leading-[1.4]"
                            style={{ color: "var(--ct-error)" }}
                          >
                            {errors.email}
                          </p>
                        )}
                      </div>

                      {/* Message */}
                      <div>
                        <label
                          htmlFor="contact-message"
                          className="mb-2 block text-[13.5px] font-medium"
                          style={{ color: "var(--ct-fg)" }}
                        >
                          Message
                        </label>
                        <div className="ct-field-wrap">
                          <textarea
                            ref={messageRef}
                            id="contact-message"
                            name="message"
                            rows={5}
                            placeholder="What would you like to build?"
                            value={form.message}
                            onFocus={handleRevealImmediately}
                            onChange={(e) => updateField("message", e.target.value)}
                            onBlur={() => handleBlur("message")}
                            aria-invalid={Boolean(errors.message)}
                            aria-describedby={
                              errors.message
                                ? "contact-message-error contact-message-count"
                                : "contact-message-count"
                            }
                            className="ct-textarea"
                          />
                          <span
                            id="contact-message-count"
                            className="pointer-events-none absolute bottom-2.5 right-3.5 rounded px-1 font-mono text-[11px] tabular-nums"
                            style={{
                              color: overLimit ? "var(--ct-error)" : "var(--ct-muted)",
                              backgroundColor: "var(--ct-input)",
                            }}
                          >
                            {messageLen.toLocaleString("en-US")} /{" "}
                            {MAX_MESSAGE_LENGTH.toLocaleString("en-US")}
                          </span>
                        </div>
                        {errors.message && (
                          <p
                            id="contact-message-error"
                            role="alert"
                            className="mt-1.5 text-[13px] leading-[1.4]"
                            style={{ color: "var(--ct-error)" }}
                          >
                            {errors.message}
                          </p>
                        )}
                      </div>

                      {/* Server error banner preserving all fields */}
                      {submitState.kind === "error" && (
                        <div
                          role="alert"
                          className="rounded-xl border p-3.5 text-[13.5px] leading-[1.5]"
                          style={{
                            borderColor: "var(--ct-error)",
                            backgroundColor: "var(--ct-input)",
                            color: "var(--ct-fg)",
                          }}
                        >
                          <p>{submitState.message}</p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-3">
                            <button
                              type="submit"
                              className="inline-flex min-h-[36px] items-center rounded-md border border-current/25 px-3 text-xs font-semibold hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ct-accent-text)] dark:hover:bg-white/10"
                            >
                              Try again
                            </button>
                            <a
                              href={`mailto:${siteConfig.email}`}
                              className="text-xs font-medium underline underline-offset-4"
                              style={{ color: "var(--ct-accent-text)" }}
                            >
                              {submitState.unconfigured ? "Email directly instead" : siteConfig.email}
                            </a>
                          </div>
                        </div>
                      )}

                      {/* Full-width submit button */}
                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileTap={reduce || submitting ? undefined : { scale: 0.985 }}
                        transition={{ duration: 0.1 }}
                        className="inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[13px] px-5 text-[15.5px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ct-accent-text)] disabled:cursor-not-allowed disabled:opacity-75"
                        style={{
                          backgroundColor: "var(--ct-accent)",
                          color: "var(--ct-on-accent)",
                          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
                        }}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                            <span>Sending…</span>
                          </>
                        ) : (
                          <>
                            <span>Send message</span>
                            <motion.span
                              animate={
                                planeLaunching
                                  ? { x: 10, y: -10, opacity: 0 }
                                  : { x: 0, y: 0, opacity: 1 }
                              }
                              transition={{ duration: reduce ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
                              aria-hidden="true"
                            >
                              <Send className="h-[17px] w-[17px]" />
                            </motion.span>
                          </>
                        )}
                      </motion.button>

                      {/* Single quiet reply expectation */}
                      <p
                        className="flex items-center justify-center gap-1.5 text-[13px]"
                        style={{ color: "var(--ct-muted)" }}
                      >
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>I usually reply within 24 hours.</span>
                      </p>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Desktop location pin + Nepal time anchored in the dark foreground ridge aligned with left column */}
      <div className="ct-desktop-clock pointer-events-none absolute inset-x-0 bottom-7 z-10">
        <div className="mx-auto w-full max-w-[1170px] px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 font-mono text-[12px] tracking-[0.06em] text-[#FAF8F4]/90">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--ct-accent)]" aria-hidden="true" />
            <span>
              Pokhara, Nepal
              <span className="sr-only"> (available remotely)</span>
              <span className="mx-2 text-[#FAF8F4]/40" aria-hidden="true">/</span>
              <span className="inline-block min-w-[11ch] tabular-nums">
                {nepalTime ? `${nepalTime} NPT` : "NPT (UTC+5:45)"}
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
