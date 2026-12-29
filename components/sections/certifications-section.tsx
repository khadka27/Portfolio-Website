"use client";

import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  ChevronDown,
  Cloud,
  Code2,
  Database,
  Globe,
  Maximize2,
  Server,
  X,
} from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import CredentialArtwork, {
  type CredentialArtworkKey,
} from "@/components/certifications/credential-artwork";

export interface CredentialRecord {
  id: string;
  name: string;
  issuer: string;
  date?: string;
  artworkKey?: CredentialArtworkKey;
  brandColor?: string;
  brandBg?: string;
  /** Record-specific public credential URL (renders solid orange "View credential") */
  credentialUrl?: string;
  /** Issuer or program homepage URL (renders secondary "Visit issuer") */
  issuerUrl?: string;
  /** Approved certificate image thumbnail (optional) */
  imageUrl?: string;
  /** Approved PDF certificate URL (optional) */
  pdfUrl?: string;
  /** True only when backed by actual verification data */
  verified?: boolean;
  skills?: string[];
}

const DEFAULT_CREDENTIALS: CredentialRecord[] = [
  {
    id: "aws-cloud-practitioner",
    name: "AWS Cloud Practitioner",
    issuer: "Amazon Web Services",
    date: "2024",
    artworkKey: "aws-cloud-practitioner",
    brandColor: "text-amber-500",
    brandBg: "bg-amber-500/12 border-amber-500/25",
    issuerUrl: "https://aws.amazon.com/certification/",
    skills: ["EC2", "S3", "Lambda", "RDS"],
  },
  {
    id: "meta-frontend-developer",
    name: "Meta Front-End Developer",
    issuer: "Meta / Coursera",
    date: "2023",
    artworkKey: "meta-frontend-developer",
    brandColor: "text-blue-400",
    brandBg: "bg-blue-500/12 border-blue-500/25",
    issuerUrl:
      "https://www.coursera.org/professional-certificates/meta-front-end-developer",
    skills: ["React", "CSS", "UI/UX", "Accessibility"],
  },
  {
    id: "javascript-algorithms-ds",
    name: "JavaScript Algorithms & DS",
    issuer: "freeCodeCamp",
    date: "2023",
    artworkKey: "javascript-algorithms-ds",
    brandColor: "text-yellow-400",
    brandBg: "bg-yellow-500/12 border-yellow-500/25",
    issuerUrl: "https://www.freecodecamp.org/certification/",
    skills: ["Algorithms", "Data Structures", "ES6+"],
  },
  {
    id: "nodejs-application-development",
    name: "Node.js Application Development",
    issuer: "OpenJS Foundation",
    date: "2024",
    artworkKey: "nodejs-application-development",
    brandColor: "text-emerald-400",
    brandBg: "bg-emerald-500/12 border-emerald-500/25",
    skills: ["Node.js", "Express", "REST APIs", "Streams"],
  },
  {
    id: "mongodb-developer-path",
    name: "MongoDB Developer Path",
    issuer: "MongoDB University",
    date: "2024",
    artworkKey: "mongodb-developer-path",
    brandColor: "text-green-400",
    brandBg: "bg-green-500/12 border-green-500/25",
    issuerUrl: "https://learn.mongodb.com/",
    skills: ["Aggregation", "Indexing", "Atlas", "CRUD"],
  },
  {
    id: "docker-certified-associate",
    name: "Docker Certified Associate",
    issuer: "Docker Inc.",
    date: "2024",
    artworkKey: "docker-certified-associate",
    brandColor: "text-sky-400",
    brandBg: "bg-sky-500/12 border-sky-500/25",
    skills: ["Containers", "Compose", "Networking", "Volumes"],
  },
];

function getSubjectIcon(key: CredentialArtworkKey) {
  switch (key) {
    case "aws-cloud-practitioner":
      return Cloud;
    case "meta-frontend-developer":
      return Globe;
    case "javascript-algorithms-ds":
      return Code2;
    case "nodejs-application-development":
      return Server;
    case "mongodb-developer-path":
      return Database;
    case "docker-certified-associate":
      return Box;
    default:
      return Cloud;
  }
}

interface CertificationsSectionProps {
  records?: CredentialRecord[];
}

export default function CertificationsSection({
  records = DEFAULT_CREDENTIALS,
}: CertificationsSectionProps = {}) {
  const uid = useId().replace(/:/g, "");
  const tabId = (id: string) => `${uid}-tab-${id}`;
  const panelId = (id: string) => `${uid}-panel-${id}`;
  const accBtnId = (id: string) => `${uid}-acc-${id}`;
  const accPanelId = (id: string) => `${uid}-accpanel-${id}`;

  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(
    records[0]?.id ?? null
  );
  const [isDesktop, setIsDesktop] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [lightboxCert, setLightboxCert] = useState<CredentialRecord | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const enlargeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement | null>(null);
  const wasLightboxOpenRef = useRef(false);

  // Smooth scroll-linked choreography (reverses naturally on scroll back)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const previewY = useTransform(scrollYProgress, [0, 0.4, 1], [32, 0, -16]);
  const previewScale = useTransform(scrollYProgress, [0, 0.38], [0.965, 1]);
  const topoY = useTransform(scrollYProgress, [0, 1], [-18, 18]);
  const heroY = useTransform(scrollYProgress, [0, 1], [12, -12]);

  // Switch between desktop tabs (>= 900px) and mobile accordion (< 900px)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const update = () => {
      setIsDesktop(mq.matches);
      if (mq.matches && !selectedId && records[0]) {
        setSelectedId(records[0].id);
      }
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [records, selectedId]);

  // Accessible Escape & focus return for certificate image enlarge dialog
  useEffect(() => {
    if (lightboxCert) {
      wasLightboxOpenRef.current = true;
      const t = setTimeout(() => lightboxCloseRef.current?.focus(), 40);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setLightboxCert(null);
      };
      window.addEventListener("keydown", onKey);
      return () => {
        clearTimeout(t);
        window.removeEventListener("keydown", onKey);
      };
    } else if (wasLightboxOpenRef.current) {
      wasLightboxOpenRef.current = false;
      enlargeBtnRef.current?.focus();
    }
  }, [lightboxCert]);

  if (!records || records.length === 0) {
    return null;
  }

  const activeIndex = selectedId
    ? records.findIndex((r) => r.id === selectedId)
    : -1;
  const activeCert =
    activeIndex >= 0 ? records[activeIndex] : isDesktop ? records[0] : null;
  const displayIndex = activeIndex >= 0 ? activeIndex : isDesktop ? 0 : -1;

  const formatNum = (n: number) => String(n).padStart(2, "0");

  // Desktop vertical tab keyboard navigation (Up, Down, Home, End, manual Enter/Space)
  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const last = records.length - 1;
    let nextIdx: number | null = null;
    if (e.key === "ArrowDown") nextIdx = idx === last ? 0 : idx + 1;
    else if (e.key === "ArrowUp") nextIdx = idx === 0 ? last : idx - 1;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = last;

    if (nextIdx !== null) {
      e.preventDefault();
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const renderPreviewBody = (cert: CredentialRecord, compact = false) => {
    const artKey: CredentialArtworkKey = cert.artworkKey || "default";
    const hasImage = cert.imageUrl && !failedImages[cert.id];

    return (
      <div className="space-y-6">
        {/* Visual stage */}
        <div
          className={`relative w-full overflow-hidden rounded-2xl border border-border bg-background/70 ${
            compact ? "h-[180px] sm:h-[210px]" : "h-[248px] xl:h-[282px]"
          }`}
        >
          {hasImage ? (
            <>
              <img
                src={cert.imageUrl}
                alt={`${cert.name} certificate`}
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [cert.id]: true }))
                }
                className="w-full h-full object-contain p-3"
              />
              <button
                ref={enlargeBtnRef}
                type="button"
                onClick={() => setLightboxCert(cert)}
                className="absolute bottom-3 right-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-card/92 px-3 py-1.5 font-mono text-[11px] font-medium text-foreground hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Enlarge</span>
              </button>
            </>
          ) : (
            <CredentialArtwork
              artworkKey={artKey}
              reducedMotion={reducedMotion}
              topoY={topoY}
              heroY={heroY}
            />
          )}
        </div>

        {/* Details & actions */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <h3
              className={`font-bold tracking-[-0.03em] leading-[1.15] text-foreground ${
                compact ? "text-[22px]" : "text-[26px] xl:text-[30px]"
              }`}
            >
              {cert.name}
            </h3>

            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[14.5px] text-muted-foreground">
              <span>{cert.issuer}</span>
              {cert.date && (
                <>
                  <span aria-hidden="true" className="text-border">·</span>
                  <span className="font-mono text-[13px] tabular-nums">
                    Issued {cert.date}
                  </span>
                </>
              )}
              {cert.verified && (
                <>
                  <span aria-hidden="true" className="text-border">·</span>
                  <span className="font-mono text-[12px] text-[var(--accent-text)]">
                    Verified
                  </span>
                </>
              )}
            </p>
          </div>

          {cert.skills && cert.skills.length > 0 && (
            <p className="text-[14px] leading-[1.6] text-muted-foreground">
              {cert.skills.join(" · ")}
            </p>
          )}

          {/* Contextual action links — strictly matching stored URL type */}
          {(cert.credentialUrl || cert.pdfUrl || cert.issuerUrl) && (
            <div className="flex flex-wrap items-center gap-4 pt-2">
              {cert.credentialUrl && (
                <a
                  href={cert.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[14px] font-semibold text-[var(--primary-fg)] hover:bg-[var(--primary-hover)] transition-colors duration-200"
                >
                  <span>View credential</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                    aria-hidden="true"
                  />
                  <span className="sr-only">(opens in new tab)</span>
                </a>
              )}

              {!cert.credentialUrl && cert.pdfUrl && (
                <a
                  href={cert.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[14px] font-semibold text-[var(--primary-fg)] hover:bg-[var(--primary-hover)] transition-colors duration-200"
                >
                  <span>Open certificate</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                    aria-hidden="true"
                  />
                  <span className="sr-only">(opens in new tab)</span>
                </a>
              )}

              {cert.issuerUrl && (
                <a
                  href={cert.issuerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-medium text-[var(--accent-text)] hover:underline underline-offset-4"
                >
                  <span>Visit issuer</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                    aria-hidden="true"
                  />
                  <span className="sr-only">(opens in new tab)</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="certifications"
      className="relative w-full border-t border-border overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-[1300px] px-4 sm:px-8 lg:px-14 py-14 sm:py-20 lg:py-24">
        {/* ━━ Left-aligned Header ━━ */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 lg:mb-9">
          <div className="space-y-3">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0.01, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground"
            >
              <span
                className="inline-block h-[2px] w-6 rounded-full bg-primary"
                aria-hidden="true"
              />
              <span>Continuing Education</span>
            </motion.p>

            <motion.h2
              initial={reducedMotion ? false : { opacity: 0.01, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.38, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
              className="font-bold tracking-[-0.045em] leading-[1.04] text-foreground text-[clamp(2.1rem,9vw,2.5rem)] sm:text-[clamp(2.85rem,4.4vw,3.9rem)]"
            >
              Badges <br className="sm:hidden" />
              <span className="text-[var(--accent-text)]">&amp;</span> Credentials
            </motion.h2>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0.01, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.38, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[54ch] text-[15.5px] sm:text-[16.5px] leading-[1.58] text-muted-foreground"
            >
              Explore my work in cloud computing, web development and databases.
            </motion.p>
          </div>

          {/* Right-aligned dynamic tabular counter (omitted for single record or closed mobile accordion) */}
          {records.length > 1 && displayIndex >= 0 && (
            <p
              aria-live="polite"
              className="font-mono text-[13px] tabular-nums tracking-[0.06em] text-muted-foreground sm:pb-1 shrink-0"
            >
              <span className="text-foreground font-medium">
                {formatNum(displayIndex + 1)}
              </span>
              <span> / {formatNum(records.length)}</span>
            </p>
          )}
        </div>

        {/* ━━ Desktop Two-Column Vertical Tab Gallery (≥ 900px) ━━ */}
        {isDesktop && (
          <div className="grid grid-cols-[minmax(320px,48%)_1fr] gap-8 xl:gap-12 items-start">
            {/* Left — Credential Index */}
            <div
              role="tablist"
              aria-orientation="vertical"
              aria-label="Credentials list"
              className="border-y border-border divide-y divide-border"
            >
              {records.map((cert, idx) => {
                const isSelected = activeCert?.id === cert.id;
                const Icon = getSubjectIcon(cert.artworkKey || "default");
                return (
                  <motion.button
                    key={cert.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    id={tabId(cert.id)}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={panelId(cert.id)}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setSelectedId(cert.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    initial={reducedMotion ? false : { opacity: 0.01, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.36,
                      delay: reducedMotion ? 0 : idx * 0.04,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`group relative flex min-h-[82px] w-full items-center gap-4 px-4 py-3.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring ${
                      isSelected
                        ? "bg-primary/[0.06] dark:bg-primary/[0.08]"
                        : "bg-transparent hover:bg-muted/50"
                    }`}
                  >
                    {/* Gliding 3px orange active bar */}
                    {isSelected && (
                      <motion.span
                        layoutId="cert-active-bar"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                        }
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-[3px] bg-primary"
                      />
                    )}

                    {/* 40px issuer subject mark (brand color stays inside mark) */}
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        cert.brandBg || "bg-muted border-border"
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] ${
                          cert.brandColor || "text-foreground"
                        }`}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </span>

                    {/* Title & Issuer */}
                    <span className="flex-1 min-w-0">
                      <span
                        className={`block text-[17.5px] leading-[1.25] tracking-[-0.02em] ${
                          isSelected
                            ? "font-semibold text-foreground"
                            : "font-medium text-foreground/90"
                        }`}
                      >
                        {cert.name}
                      </span>
                      <span className="block mt-0.5 text-[14px] text-muted-foreground">
                        {cert.issuer}
                      </span>
                    </span>

                    {/* Year + selection arrow */}
                    <span className="flex items-center gap-2.5 shrink-0">
                      {cert.date && (
                        <span className="font-mono text-[13px] tabular-nums text-muted-foreground">
                          {cert.date}
                        </span>
                      )}
                      <ArrowRight
                        className={`h-4 w-4 transition-all duration-200 ${
                          isSelected
                            ? "text-[var(--accent-text)] opacity-100 group-hover:translate-x-[3px] group-focus-visible:translate-x-[3px]"
                            : "text-muted-foreground opacity-0 -translate-x-1"
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Right — Selected Credential Preview Panel (scroll-linked settle) */}
            {activeCert && (
              <motion.div
                id={panelId(activeCert.id)}
                role="tabpanel"
                aria-labelledby={tabId(activeCert.id)}
                tabIndex={0}
                style={
                  reducedMotion
                    ? undefined
                    : { y: previewY, scale: previewScale, transformOrigin: "50% 0%" }
                }
                className="rounded-[24px] border border-border bg-card p-6 xl:p-8 min-h-[490px] xl:min-h-[526px] flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCert.id}
                    initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                    }
                  >
                    {renderPreviewBody(activeCert, false)}
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        )}

        {/* ━━ Mobile / Narrow Single-Column Accordion (< 900px) ━━ */}
        {!isDesktop && (
          <div className="border-y border-border divide-y divide-border">
            {records.map((cert) => {
              const isOpen = selectedId === cert.id;
              const Icon = getSubjectIcon(cert.artworkKey || "default");
              return (
                <div key={cert.id} className="relative">
                  <button
                    id={accBtnId(cert.id)}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={accPanelId(cert.id)}
                    onClick={() => setSelectedId(isOpen ? null : cert.id)}
                    className={`relative flex min-h-[76px] w-full items-center gap-3.5 px-3 py-3.5 text-left transition-colors cursor-pointer ${
                      isOpen
                        ? "bg-primary/[0.06] dark:bg-primary/[0.08]"
                        : "bg-transparent hover:bg-muted/50"
                    }`}
                  >
                    {isOpen && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-[3px] bg-primary"
                      />
                    )}

                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        cert.brandBg || "bg-muted border-border"
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] ${
                          cert.brandColor || "text-foreground"
                        }`}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </span>

                    <span className="flex-1 min-w-0">
                      <span className="block text-[16.5px] font-semibold leading-[1.25] tracking-[-0.015em] text-foreground">
                        {cert.name}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 mt-0.5 text-[13.5px] text-muted-foreground">
                        <span>{cert.issuer}</span>
                        {cert.date && (
                          <span className="font-mono text-[12px] tabular-nums">
                            · {cert.date}
                          </span>
                        )}
                      </span>
                    </span>

                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[var(--accent-text)]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div
                      id={accPanelId(cert.id)}
                      role="region"
                      aria-labelledby={accBtnId(cert.id)}
                      className="px-3 pt-2 pb-6 bg-card/60"
                    >
                      {renderPreviewBody(cert, true)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Accessible certificate image enlarge dialog */}
        <AnimatePresence>
          {lightboxCert && lightboxCert.imageUrl && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${lightboxCert.name} certificate preview`}
              className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxCert(null)}
                className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: reducedMotion ? 0 : 0.2 }}
                className="relative z-10 w-full max-w-3xl rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-border">
                  <p className="text-base font-semibold text-foreground">
                    {lightboxCert.name}
                  </p>
                  <button
                    ref={lightboxCloseRef}
                    type="button"
                    onClick={() => setLightboxCert(null)}
                    aria-label="Close certificate preview"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground hover:bg-muted cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <img
                  src={lightboxCert.imageUrl}
                  alt={`${lightboxCert.name} enlarged certificate`}
                  className="w-full max-h-[70vh] object-contain rounded-lg"
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Simple reachable fallback when JS is unavailable */}
        <noscript>
          <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
            {records.map((c) => {
              const href = c.credentialUrl || c.pdfUrl || c.issuerUrl;
              return (
                <li key={c.id}>
                  {c.name} — {c.issuer}
                  {c.date ? ` (${c.date})` : ""}
                  {href ? (
                    <>
                      {" · "}
                      <a href={href} className="underline">
                        Open link
                      </a>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </noscript>
      </div>
    </section>
  );
}
