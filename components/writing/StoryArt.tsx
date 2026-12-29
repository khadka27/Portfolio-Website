import { useId } from "react";

export type Cover =
  | "toolkit"
  | "framework"
  | "ai"
  | "reviews"
  | "pokhara"
  | "api"
  | "code";

const mountain =
  "M-25 300 16 259 43 261 96 208 104 218 126 209 169 252 214 222 247 257 302 243 383 263 456 194 480 219 523 161 544 187 564 171 600 231 624 204 648 224 700 166V400H-25Z";

function Toolkit({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="#f85920" />
          <stop offset="1" stopColor="#ffb94d" />
        </linearGradient>
        <pattern
          id={id + "dots"}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".8" fill="#4a1a06" opacity=".4" />
        </pattern>
        <pattern
          id={id + "stripes"}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(27)"
        >
          <path d="M0 0V7" stroke="#ff8840" strokeWidth="2" />
        </pattern>
      </defs>
      <path fill={`url(#${id}sky)`} d="M0 0H640V360H0Z" />
      <path fill={`url(#${id}dots)`} d="M0 0H640V160L0 283Z" />
      <g className="ak-story-sun">
        <circle cx="386" cy="183" r="156" fill="#ffedc3" />
        <circle
          cx="386"
          cy="183"
          r="168"
          fill="none"
          stroke="#ffe2a5"
          strokeWidth="1.5"
        />
      </g>
      <path
        d="M-10 125H161 M41 136H172 M512 81H646 M476 92H575 M-5 195H183"
        stroke="#ffd391"
        strokeWidth="3"
      />
      <path fill="#b4441e" d={mountain} />
      <path
        fill="#ffe9bf"
        d="m96 208 8 10 22-9 27 28-27-16-10 9-4-6-17 17 5-21-30 19Zm427-47 21 26 20-16 27 47-30-33-15 22-18-22-7 20-6-16-24 19Z"
      />
      <path
        fill="#732b1e"
        d="m0 265 60-22 36 19 55-25 101 63 241-53 37-34 27 21 44-16 49 24v135H0Z"
      />
      <path
        fill="#301b20"
        d="m0 245 76 24 30 31 54-9 53 34 88-35 76 34 102-61 62 15 57-32 53-14v145H0Z"
      />
      <path
        fill={`url(#${id}stripes)`}
        opacity=".46"
        d="m0 245 76 24 30 31 54-9 53 34 88-35 76 34 102-61 62 15 57-32 53-14v145H0Z"
      />
      <path
        d="M0 277Q60 291 94 314T193 334L280 373H0ZM430 368Q562 298 640 295V368Z"
        fill="#17161a"
      />
      <g className="ak-story-window">
        <g
          transform="matrix(1 -.128 .12 1 152 98)"
          stroke="#19171b"
          strokeWidth="5"
        >
          <rect
            x="-19"
            y="17"
            width="315"
            height="202"
            rx="16"
            fill="#18171b"
          />
          <rect
            x="-12"
            y="11"
            width="315"
            height="202"
            rx="16"
            fill="#ff7434"
          />
          <rect width="315" height="202" rx="15" fill="#ffe6ad" />
          <path
            fill="#212126"
            d="M1 36H314V187Q314 201 300 201H15Q1 201 1 187Z"
          />
          <g fill="#1a171c" stroke="none">
            <circle cx="18" cy="18" r="5" />
            <circle cx="35" cy="18" r="5" />
            <circle cx="52" cy="18" r="5" />
          </g>
          <path d="M267 18h30" strokeLinecap="round" />
          <path
            d="M16 53H299V185H16Z"
            stroke="#3a393a"
            strokeWidth="1"
            fill="none"
          />
          <g strokeWidth="4" strokeLinecap="round">
            <path
              d="M31 70h27m7 0h9m-43 12h15m7 0h13M234 154h40m-40 12h17m9 0h14"
              stroke="#66605d"
            />
            <path d="M31 94h17m31-24h14m110 96h21" stroke="#ff9c5a" />
          </g>
          <g
            strokeWidth="15"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          >
            <path
              stroke="#ff8643"
              d="M122 90 91 118 122 146 M194 90 225 118 194 146"
            />
            <path
              stroke="#fff0cb"
              className="ak-story-slash"
              d="M170 75 146 161"
            />
          </g>
        </g>
      </g>
      <g className="ak-story-lock">
        <g
          transform="translate(431 205) rotate(9 51 51)"
          stroke="#17161a"
          strokeWidth="5"
        >
          <rect x="-5" y="7" width="104" height="103" rx="23" fill="#17161a" />
          <rect width="104" height="103" rx="23" fill="#ff873e" />
          <path
            d="M35 50V36C35 12 69 12 69 36V50"
            fill="none"
            strokeWidth="8"
          />
          <rect x="25" y="42" width="54" height="42" rx="8" fill="#ffedc3" />
          <circle cx="52" cy="60" r="6" stroke="none" fill="#17161a" />
          <path d="M52 62v8" strokeLinecap="round" />
        </g>
      </g>
      <g fill="#fff0c4">
        {[
          [95, 90, 1.2],
          [121, 63, 0.53],
          [543, 126, 0.79],
          [91, 274, 0.71],
          [571, 291, 0.5],
        ].map(([x, y, k], i) => (
          <path
            key={i}
            transform={`translate(${x} ${y}) scale(${k})`}
            d="M0-20Q2-2 17 0Q2 2 0 20Q-2 2-17 0Q-2-2 0-20Z"
          />
        ))}
      </g>
    </>
  );
}

export function StoryArt({ cover }: { cover: Cover }) {
  const id = "akpost" + useId().replace(/[^0-9a-zA-Z_-]/g, "");
  const tones = {
    framework: ["#3b3c43", "#07080b"],
    ai: ["#ccafff", "#653bcd"],
    reviews: ["#81dbc3", "#136b66"],
    pokhara: ["#ffa36a", "#bd381e"],
    api: ["#7ac9ff", "#1e50bb"],
    code: ["#8f8b84", "#39373b"],
    toolkit: ["#ff8140", "#bb3714"],
  }[cover];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={cover === "toolkit" ? "0 0 640 360" : "0 0 160 120"}
      preserveAspectRatio="xMidYMid slice"
      className="ak-story-art"
    >
      {cover === "toolkit" ? (
        <Toolkit id={id} />
      ) : (
        <>
          <defs>
            <linearGradient id={id} x1="0.2" x2=".85" y2="1">
              <stop stopColor={tones[0]} />
              <stop offset="1" stopColor={tones[1]} />
            </linearGradient>
            <pattern
              id={id + "grid"}
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 14V0H14"
                stroke="white"
                strokeOpacity=".2"
                fill="none"
              />
            </pattern>
          </defs>
          <path d="M0 0H160V120H0Z" fill={`url(#${id})`} />
          <path d="M0 0H160V120H0Z" fill={`url(#${id}grid)`} />
          {cover === "framework" ? (
            <>
              {Array.from({ length: 13 }, (_, i) => (
                <ellipse
                  key={i}
                  cx="80"
                  cy="60"
                  rx={57 + i * 3}
                  ry={20 + i * 3}
                  transform={`rotate(${i * 4 - 46} 80 60)`}
                  stroke="white"
                  opacity=".28"
                  fill="none"
                />
              ))}
              <circle
                cx="80"
                cy="60"
                r="45"
                fill="#101014"
                stroke="white"
                strokeWidth="2.5"
              />
              <path
                d="M62 81V39L105 99M98 38V72"
                stroke="white"
                strokeWidth="7"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          ) : cover === "ai" ? (
            <>
              <g stroke="#341769" fill="#ebe1ff" strokeWidth="2.5">
                {Array.from({ length: 4 }, (_, j) => (
                  <g key={j} transform={`rotate(${j * 90} 80 60)`}>
                    {[63, 80, 97].map((x, i) => (
                      <path
                        key={x}
                        d={`M${x} 32V16l${(i - 1) * 12} -10V-20`}
                        fill="none"
                      />
                    ))}
                  </g>
                ))}
                <rect
                  x="45"
                  y="28"
                  width="70"
                  height="72"
                  rx="14"
                  fill="#371875"
                />
                <rect
                  x="45"
                  y="22"
                  width="70"
                  height="72"
                  rx="14"
                  fill="#f4eaff"
                />
              </g>
              <path
                fill="#7441d9"
                d="M80 30Q82 55 107 58Q82 61 80 86Q78 61 53 58Q78 55 80 30Z"
              />
            </>
          ) : cover === "reviews" ? (
            <g
              transform="rotate(-9 80 60)"
              stroke="#143532"
              strokeWidth="3"
              strokeLinejoin="round"
            >
              <rect
                x="45"
                y="39"
                width="91"
                height="52"
                rx="11"
                fill="#40b597"
              />
              <path
                d="M38 26H109Q121 26 121 38V68Q121 80 109 80H69L48 95V80H38Q26 80 26 68V38Q26 26 38 26Z"
                fill="#f6f8d7"
              />
              {[48, 74, 100].map((x) => (
                <path
                  key={x}
                  transform={`translate(${x} 53)`}
                  d="M0-11 3-4 11-3 5 2 7 10 0 6 -7 10 -5 2 -11-3 -3-4Z"
                  fill="#12816a"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          ) : cover === "pokhara" ? (
            <>
              <circle cx="101" cy="51" r="34" fill="#ffe4a8" />
              <path
                fill="#663227"
                d="M0 82 24 65 40 70 72 24 79 42 88 30 111 65 122 57 160 77V120H0Z"
              />
              <path
                fill="#ffcc89"
                d="M72 24 79 42 88 30 108 61 90 45 84 60 72 39 53 65Z"
              />
              <path
                fill="#331d23"
                d="M0 72 30 84 53 76 83 91 113 81 137 90 160 76V120H0Z"
              />
              <path fill="#14151b" d="M0 96Q97 128 160 89V120H0Z" />
            </>
          ) : cover === "api" ? (
            <>
              <g stroke="#112957" strokeWidth="3" strokeLinejoin="round">
                {[25, 0, -25].map((y, i) => (
                  <path
                    key={i}
                    transform={`translate(0 ${y})`}
                    d="M80 33 129 58 80 84 31 58Z"
                    fill={["#162d65", "#71bcff", "#eff8ff"][i]}
                  />
                ))}
              </g>
              <path
                stroke="#1d4593"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                d="M71 27 61 33 71 39M89 27 99 33 89 39M84 24 76 42"
              />
            </>
          ) : (
            <path
              d="M57 37 33 60 57 83M103 37 127 60 103 83M90 25 70 95"
              stroke="white"
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
            />
          )}
        </>
      )}
    </svg>
  );
}
