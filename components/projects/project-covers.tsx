"use client";

import { motion } from "framer-motion";
import { getInitials, getLanguageDotColor } from "./project-meta";

interface ProjectCoverProps {
  repoName: string;
  language?: string | null;
  reducedMotion?: boolean;
  /** Play subtle trace animations once when visible */
  animateTrace?: boolean;
  className?: string;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/**
 * Original SVG artwork covers adapted directly from Projects-GitHub-Preview.html.
 * Keyed strictly by stable repository name so reordering never changes artwork.
 */
export function ProjectCover({
  repoName,
  language,
  reducedMotion = false,
  animateTrace = true,
  className = "",
}: ProjectCoverProps) {
  const renderArtwork = () => {
    switch (repoName) {
      case "fullstack-deployment-guide":
        return (
          <>
            <rect width="420" height="226" fill="#b3d6ba" />
            <g stroke="#416052" fill="none">
              {range(8).map((i) => (
                <path key={i} d={`M-10 ${110 + i * 14}l100-54h199l170 ${90 + i * 5}`} />
              ))}
            </g>
            <g transform="rotate(-5 210 110)">
              <rect x="76" y="50" width="280" height="148" rx="13" fill="#071a14" opacity="0.3" />
              <g className="proj-float">
                <rect x="68" y="37" width="282" height="150" rx="13" fill="#13231f" stroke="#648474" />
                <path stroke="#3b504a" d="M69 66h280" />
                <circle cx="85" cy="52" r="3.4" fill="#fb906b" />
                <circle cx="97" cy="52" r="3.4" fill="#ffc963" />
                <circle cx="109" cy="52" r="3.4" fill="#8ed4a7" />
                <g fontFamily="monospace" fontSize="13" fill="#f3fff6">
                  <text x="174" y="56" fontSize="10" fill="#a7bfb3">
                    ubuntu · vps
                  </text>
                  <text x="89" y="94">
                    <tspan fill="#eaa96e">$</tspan> pnpm build
                  </text>
                  <text x="89" y="119" fill="#8ce8b3">
                    ✓ Compiled successfully
                  </text>
                  <text x="89" y="152">
                    <tspan fill="#eaa96e">$</tspan> pm2 start app
                  </text>
                  <path d="M212 141v14" stroke="#93e6b3" strokeWidth="7" />
                </g>
              </g>
            </g>
            <g transform="translate(321 153)" fill="#b9f8cb">
              <circle r="30" />
              <motion.path
                d="M-12 0l8 8 17-17"
                pathLength={1}
                fill="none"
                stroke="#153d2e"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reducedMotion || !animateTrace ? { pathLength: 1 } : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: reducedMotion ? 0 : 1.05, delay: 0.12 }}
              />
            </g>
          </>
        );

      case "vouchly":
        return (
          <>
            <rect width="420" height="226" fill="#d8c9ff" />
            <circle cx="205" cy="104" r="149" fill="none" stroke="#eee5ff" />
            <circle cx="204" cy="108" r="111" fill="#b3a1eb" />
            <g transform="rotate(-13 180 100)">
              <rect x="64" y="32" width="202" height="124" rx="15" fill="#6650aa" />
              <text x="80" y="101" fontSize="69" fontWeight="700" fill="#fff">
                “
              </text>
            </g>
            <g transform="rotate(7 220 120)">
              <g className="proj-float">
                <rect x="114" y="59" width="230" height="133" rx="16" fill="#7560c1" opacity="0.28" />
                <rect x="110" y="53" width="230" height="133" rx="16" fill="#fffdf9" />
                {range(5).map((i) => (
                  <path
                    key={i}
                    fill="#f8a836"
                    transform={`translate(${140 + 23 * i} 83)`}
                    d="M0-9l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"
                  />
                ))}
                <path
                  d="M136 111h173m-173 13h139"
                  stroke="#dbd6e8"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <circle cx="146" cy="156" r="12" fill="#ccbafa" />
                <path d="M168 156h63" stroke="#8976c7" strokeWidth="7" strokeLinecap="round" />
              </g>
            </g>
            <path d="M319 12q0 27 25 27-25 0-25 27 0-27-25-27 25 0 25-27" fill="#fff" />
          </>
        );

      case "site-nest":
        return (
          <>
            <rect width="420" height="226" fill="#f2b585" />
            <circle cx="214" cy="113" r="96" fill="#ffe8c7" />
            <g stroke="#ce763e" fill="none" opacity="0.62">
              {range(7).map((i) => (
                <ellipse
                  key={i}
                  cx="212"
                  cy="119"
                  rx={118 + i * 11}
                  ry={81 + i * 10}
                  transform="rotate(-20 212 119)"
                />
              ))}
            </g>
            <g fill="#345838">
              <path d="M183 174Q86 175 78 71q76 4 105 103M233 154Q245 54 331 41q1 83-98 113" />
              <path d="M245 174q69-64 105-37-51 55-105 37" fill="#72894e" />
              <path d="M111 105l74 71m57-31 61-70" stroke="#d5cf8c" fill="none" />
            </g>
            <g transform="rotate(-9 213 114)">
              <g className="proj-float">
                <rect x="148" y="46" width="129" height="145" rx="29" fill="#9b482c" />
                <rect x="154" y="25" width="117" height="37" rx="8" fill="#4b261f" />
                {range(22).map((i) => (
                  <path key={i} stroke="#764637" d={`M${161 + i * 5} 30v26`} />
                ))}
                <path fill="#fff1cf" d="M148 82h129v80H148z" />
                <text
                  x="212"
                  y="125"
                  fontFamily="Georgia,serif"
                  fontSize="26"
                  textAnchor="middle"
                  fill="#672e1d"
                >
                  Site Nest
                </text>
                <path d="M187 137h50" stroke="#bd7341" />
              </g>
            </g>
          </>
        );

      case "Himalayan-Ama":
        return (
          <>
            <rect width="420" height="226" fill="#f2a278" />
            <g transform="rotate(-9 210 110)">
              <rect x="70" y="56" width="288" height="138" rx="11" fill="#73341e" opacity="0.26" />
              <g className="proj-float">
                <rect x="65" y="45" width="290" height="138" rx="11" fill="#fff2cc" />
                <circle cx="201" cy="108" r="31" fill="#f89455" />
                <path
                  fill="#235059"
                  d="M65 165l61-62 14 7 26-37 34 47 15-10 53 55Z"
                />
                <path
                  d="M126 103l14 7 26-37 21 29-18-10-7 18-5-9-15 20Z"
                  fill="#fff8ef"
                />
                <path fill="#386c6f" d="M65 165l56-29 16 5 65-22 66 46Z" />
                <text
                  x="82"
                  y="73"
                  fontWeight="700"
                  fontSize="14"
                  letterSpacing="2"
                  fill="#24414a"
                >
                  HIMALAYAN
                </text>
                <path d="M278 45v138" stroke="#a48056" strokeDasharray="4 4" />
                {range(20).map((i) => (
                  <path
                    key={i}
                    stroke="#303732"
                    strokeWidth={(i % 3) + 1}
                    d={`M296 ${63 + i * 5}h42`}
                  />
                ))}
                <g fill="#f2a278">
                  <circle cx="278" cy="45" r="9" />
                  <circle cx="278" cy="183" r="9" />
                </g>
              </g>
            </g>
          </>
        );

      case "SupplementScience":
        return (
          <>
            <rect width="420" height="226" fill="#202c5d" />
            <g transform="translate(210 113)">
              <g opacity="0.32" fill="none" stroke="#9eaefa">
                {range(5).map((i) => (
                  <circle key={i} r={63 + i * 23} strokeDasharray="2 7" />
                ))}
              </g>
              <g className="proj-float-orbit">
                <g fill="none" stroke="#a0e1fc" opacity="0.85">
                  {range(3).map((i) => (
                    <ellipse
                      key={i}
                      rx="126"
                      ry="41"
                      transform={`rotate(${i * 60 - 14})`}
                      strokeWidth="1.6"
                    />
                  ))}
                </g>
                <circle r="28" fill="#658af0" />
                <circle cy="-5" cx="-5" r="20" fill="#a8c3ff" />
                <circle cx="-10" cy="-11" r="9" fill="#e4edff" />
                <g fill="#b9f4e9">
                  <circle cx="-122" cy="30" r="10" />
                  <circle cx="89" cy="90" r="8" />
                  <circle cx="32" cy="-96" r="7" />
                </g>
                <circle cx="118" cy="-35" r="12" fill="#ffac70" />
              </g>
            </g>
          </>
        );

      case "image-meta-data":
        return (
          <>
            <rect width="420" height="226" fill="#b6dbdd" />
            <g transform="rotate(-6 200 113)">
              <rect x="70" y="35" width="245" height="169" rx="9" fill="#34565f" opacity="0.23" />
              <rect x="64" y="26" width="245" height="169" rx="9" fill="#fffaf2" />
              <path d="M75 37h223v137H75z" fill="#8ac1cf" />
              <circle cx="227" cy="82" r="32" fill="#ffe4ad" />
              <path
                d="M75 130l62-74 38 46 21-12 61 50 41-43v77H75z"
                fill="#315d6d"
              />
              <path d="M75 136l57-25 47 28 64-13 55 23v25H75z" fill="#5a8c84" />
              <path d="M75 148l68-13 73 26 82-4v17H75z" fill="#163e46" />
              <path d="M109 89l28-33 23 29-20-9-6 12-6-8z" fill="#fff" />
            </g>
            <g className="proj-float-exif">
              <rect x="223" y="93" width="140" height="95" rx="11" fill="#112d32" />
              <g fontFamily="monospace" fontSize="12" fill="#c5e8e6">
                <text x="240" y="117" fontWeight="bold" fill="#f1c986">
                  EXIF
                </text>
                <text x="240" y="143">
                  ƒ/2.8   35mm
                </text>
                <text x="240" y="164">
                  ISO     100
                </text>
              </g>
            </g>
          </>
        );

      default: {
        // Fallback original cover for any newly added repository
        const dotColor = getLanguageDotColor(language);
        const initials = getInitials(repoName);
        return (
          <>
            <rect width="420" height="226" fill="#23262e" />
            <circle cx="340" cy="40" r="140" fill={dotColor} opacity="0.2" />
            <g stroke="#ffffff" strokeOpacity="0.08" fill="none">
              <circle cx="210" cy="113" r="88" strokeDasharray="3 6" />
              <circle cx="210" cy="113" r="126" strokeDasharray="3 6" />
            </g>
            <g className="proj-float">
              <rect
                x="130"
                y="56"
                width="160"
                height="114"
                rx="18"
                fill="#171a20"
                stroke={dotColor}
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
              <text
                x="210"
                y="124"
                textAnchor="middle"
                fontFamily="var(--font-geist-sans), sans-serif"
                fontWeight="700"
                fontSize="42"
                fill="#f8f7f3"
                letterSpacing="-2"
              >
                {initials}
              </text>
            </g>
          </>
        );
      }
    }
  };

  return (
    <div
      aria-hidden="true"
      className={`proj-art relative w-full overflow-hidden rounded-[15px] aspect-[1.86] bg-[#e9e6dd] dark:bg-[#22252b] isolate ${className}`}
    >
      <svg
        viewBox="0 0 420 226"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block transition-transform duration-[620ms] ease-[cubic-bezier(0.22,0.72,0.25,1)]"
      >
        {renderArtwork()}
      </svg>
    </div>
  );
}
