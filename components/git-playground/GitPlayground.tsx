"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Playfair_Display } from "next/font/google";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  Play,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
  User,
} from "lucide-react";
import "./git-playground.css";

const playfairItalic = Playfair_Display({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  variable: "--font-git-serif",
  display: "swap",
});

type Branch = "main" | "arcade" | "hotfix";
type Side = Exclude<Branch, "main">;
type Commit = {
  id: string;
  branch: Branch;
  x: number;
  message: string;
  time: string;
  parents: string[];
};
type Entry = { cmd: string; result: string };

const branches: Branch[] = ["main", "arcade", "hotfix"];
const sides: Side[] = ["arcade", "hotfix"];

const seed: Commit[] = [
  {
    id: "8a1b2c3",
    branch: "main",
    x: 0,
    time: "10:14",
    message: "Initialize profile metadata",
    parents: [],
  },
  {
    id: "74b26fe",
    branch: "main",
    x: 1.12,
    time: "10:25",
    message: "Add the portfolio navigation",
    parents: ["8a1b2c3"],
  },
  {
    id: "4cf311a",
    branch: "main",
    x: 2.34,
    time: "10:46",
    message: "Set up the theme provider",
    parents: ["74b26fe"],
  },
  {
    id: "a1f73bc",
    branch: "main",
    x: 3.56,
    time: "11:08",
    message: "Build the project gallery",
    parents: ["4cf311a"],
  },
  {
    id: "c909d73",
    branch: "main",
    x: 4.78,
    time: "11:34",
    message: "Connect the writing feed",
    parents: ["a1f73bc"],
  },
  {
    id: "e72ac41",
    branch: "main",
    x: 6,
    time: "12:05",
    message: "Add interactive Git playground",
    parents: ["c909d73"],
  },
  {
    id: "b63fd41",
    branch: "arcade",
    x: 2.22,
    time: "10:40",
    message: "Create the arcade lobby",
    parents: ["74b26fe"],
  },
  {
    id: "47db229",
    branch: "arcade",
    x: 3.49,
    time: "11:01",
    message: "Add multiplayer room cards",
    parents: ["b63fd41"],
  },
  {
    id: "3ae6f07",
    branch: "arcade",
    x: 4.76,
    time: "11:31",
    message: "Animate player avatars",
    parents: ["47db229"],
  },
  {
    id: "d641b9e",
    branch: "hotfix",
    x: 1.15,
    time: "10:26",
    message: "Correct the profile URL",
    parents: ["8a1b2c3"],
  },
  {
    id: "b9249ec",
    branch: "hotfix",
    x: 3.15,
    time: "10:59",
    message: "Fix the avatar fallback",
    parents: ["d641b9e"],
  },
  {
    id: "71e64b2",
    branch: "hotfix",
    x: 5.25,
    time: "11:50",
    message: "Prevent duplicate profile requests",
    parents: ["b9249ec"],
  },
];

const firstLog: Entry[] = [
  {
    cmd: "git switch main",
    result: "On main at e72ac41 · 2 branches ready to merge",
  },
];

const timeline: [number, string][] = [
  [500, "b63fd41"],
  [1450, "3ae6f07"],
  [2400, "arcade"],
  [3950, "71e64b2"],
  [4900, "hotfix"],
  [6220, "end"],
];

const tint = (b: Branch) =>
  ({ "--lane": "var(--git-" + b + ")" }) as CSSProperties;

function route(a: Commit, b: Commit) {
  const ay = branches.indexOf(a.branch) * 100;
  const by = branches.indexOf(b.branch) * 100;
  const ax = a.x * 100;
  const bx = b.x * 100;
  if (ay === by) return "M" + ax + " " + ay + "H" + bx;
  // Turn close to the fork or join so long merges stay in their own lane.
  const dx = Math.min(bx - ax, Math.abs(ay - by) === 200 ? 115 : 105);
  const left = ay === 0 ? ax : bx - dx;
  const right = left + dx;
  return `M${ax} ${ay} H${left} C${left + dx * 0.55} ${ay} ${right - dx * 0.55} ${by} ${right} ${by} H${bx}`;
}

export default function GitPlayground({
  theme,
  id = "git-playground",
}: {
  theme?: "dark" | "light";
  id?: string;
}) {
  const [commits, setCommits] = useState(seed);
  const [picked, setPicked] = useState("e72ac41");
  const [logs, setLogs] = useState(firstLog);
  const [busy, setBusy] = useState<Side | null>(null);
  const [running, setRunning] = useState(false);
  const [copy, setCopy] = useState("");
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState(false);

  const root = useRef<HTMLElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const model = useRef(seed);
  const mergeTimer = useRef<number | undefined>(undefined);
  const demoTimers = useRef<number[]>([]);
  const locked = useRef(false);
  const copiedId = useRef(0);
  const hash = useRef<HTMLElement>(null);

  const selected = commits.find((c) => c.id === picked) ?? commits[0];
  const tip = (b: Branch, all = commits) =>
    all.filter((c) => c.branch === b).slice(-1)[0];
  const merged = (b: Side, all = commits) =>
    all.some((c) => c.parents[1] === tip(b, all).id);
  const last = tip("main").x;
  const detached = tip(selected.branch).id !== picked;

  function announce(entry: Entry) {
    setLogs((l) => [...l.slice(-39), entry]);
  }

  function stop() {
    demoTimers.current.forEach((t) => window.clearTimeout(t));
    demoTimers.current = [];
    setRunning(false);
  }

  function clearTimers() {
    demoTimers.current.forEach((t) => window.clearTimeout(t));
    window.clearTimeout(mergeTimer.current);
  }

  function reset() {
    clearTimers();
    stop();
    locked.current = false;
    setBusy(null);
    model.current = seed;
    setCommits(seed);
    setLogs(firstLog);
    setPicked("e72ac41");
    setRun((n) => n + 1);
    setCopy("");
    copiedId.current++;
  }

  useEffect(() => {
    const el = root.current!;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return clearTimers;
    }
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setShown(true);
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimers();
      copiedId.current++;
    };
  }, []);

  useEffect(() => {
    const box = output.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [logs]);

  useEffect(() => {
    if (!copy) return;
    const t = window.setTimeout(() => setCopy(""), 1900);
    return () => clearTimeout(t);
  }, [copy]);

  function inspect(key: string) {
    if (locked.current) return;
    const c = model.current.find((n) => n.id === key);
    if (!c) return;
    setPicked(c.id);
    setCopy("");
    copiedId.current++;
    const atTip = tip(c.branch, model.current).id === key;
    announce({
      cmd: atTip ? "git switch " + c.branch : "git switch --detach " + key,
      result:
        (atTip ? c.branch : "Detached HEAD") + " · " + key + " · " + c.message,
    });
  }

  function merge(branch: Side) {
    const list = model.current;
    if (locked.current || merged(branch, list)) return;
    locked.current = true;
    setBusy(branch);
    setCopy("");
    copiedId.current++;
    const main = tip("main", list);
    const source = tip(branch, list);
    const first = list.length === seed.length;
    const fresh: Commit = {
      id:
        branch === "arcade"
          ? first
            ? "ba6e8d2"
            : "731e9a4"
          : first
            ? "f3cd712"
            : "c70b239",
      branch: "main",
      x: main.x + 1.1,
      parents: [main.id, source.id],
      time: first ? "12:12" : "12:18",
      message: "Merge " + branch + " into main",
    };
    const next = [...list, fresh];
    model.current = next;
    setCommits(next);
    setPicked(fresh.id);
    announce({
      cmd: `git switch main && git merge --no-ff ${branch}`,
      result: `Created ${fresh.id} · parents ${main.id} and ${source.id}`,
    });
    mergeTimer.current = window.setTimeout(
      () => {
        locked.current = false;
        setBusy(null);
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 735
    );
  }

  function demo() {
    if (running) {
      stop();
      return;
    }
    reset();
    setRunning(true);
    demoTimers.current = timeline.map(([delay, action]) =>
      window.setTimeout(() => {
        if (action === "end") stop();
        else if (action === "arcade" || action === "hotfix") merge(action);
        else inspect(action);
      }, delay)
    );
  }

  async function copyHash() {
    const token = ++copiedId.current;
    try {
      await navigator.clipboard.writeText(picked);
      if (token === copiedId.current) setCopy("Copied");
    } catch {
      if (token !== copiedId.current) return;
      if (hash.current) {
        const range = document.createRange();
        range.selectNodeContents(hash.current);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setCopy("Select to copy");
    }
  }

  const lines = commits.flatMap((c) =>
    c.parents.map((parent, j) => ({
      a: commits.find((p) => p.id === parent)!,
      b: c,
      j,
    }))
  );

  return (
    <section
      ref={root}
      id={id}
      aria-labelledby={id + "-title"}
      data-theme={theme}
      className={`ak-git ${playfairItalic.variable}${shown ? " git-shown" : ""}`}
    >
      <div className="git-shell">
        <header className="git-heading">
          <div>
            <div className="git-overline">Git simulator</div>
            <h2 id={id + "-title"}>
              Branch <em>explorer.</em>
            </h2>
            <p>Choose a commit to check it out, or merge a branch into main.</p>
          </div>
          <div className="git-buttons">
            <button type="button" onClick={reset}>
              <RotateCcw aria-hidden="true" />
              Reset
            </button>
            <button type="button" className="git-demo" onClick={demo}>
              {running ? (
                <>
                  <Square aria-hidden="true" />
                  Stop demo
                </>
              ) : (
                <>
                  <Play aria-hidden="true" />
                  Play demo
                </>
              )}
            </button>
          </div>
        </header>

        <div className="git-main">
          <div className="git-history git-card">
            <div className="git-bar">
              <div className="git-repo">
                <GitBranch aria-hidden="true" />
                <span>
                  khadka27 <i>/</i> <b>portfolio</b>
                </span>
              </div>
              <span className="git-total">{commits.length} commits</span>
            </div>

            <div className="git-board" key={run}>
              <div className="git-names">
                {branches.map((b, i) => (
                  <div
                    className="git-name"
                    style={{ ...tint(b), "--ln": i } as CSSProperties}
                    key={b}
                  >
                    <GitBranch aria-hidden="true" />
                    {b}
                  </div>
                ))}
              </div>
              <div
                className="git-plot"
                data-merges={commits.length - seed.length}
              >
                {[false, true].map((vertical) => (
                  <svg
                    key={String(vertical)}
                    aria-hidden="true"
                    className={"git-edges " + (vertical ? "git-v" : "git-h")}
                    viewBox={
                      vertical
                        ? `0 0 200 ${last * 100}`
                        : `0 0 ${last * 100} 200`
                    }
                    preserveAspectRatio="none"
                  >
                    <g transform={vertical ? "matrix(0 1 1 0 0 0)" : undefined}>
                      {lines.map(({ a, b, j }) => {
                        const d = route(a, b);
                        const merging = b.parents.length === 2;
                        const side = j === 1 ? a.branch : b.branch;
                        return (
                          <g
                            key={a.id + b.id}
                            style={
                              {
                                ...tint(side),
                                "--delay":
                                  (merging ? 0 : Math.round(a.x * 66)) + "ms",
                              } as CSSProperties
                            }
                            className={merging ? "git-join" : ""}
                          >
                            <path className="git-under" d={d} pathLength={1} />
                            <path className="git-wire" d={d} pathLength={1} />
                          </g>
                        );
                      })}
                    </g>
                  </svg>
                ))}
                {commits.map((c) => {
                  const current = c.id === picked;
                  const joining = c.parents.length === 2;
                  const style = {
                    ...tint(c.branch),
                    "--time": (c.x / last) * 100 + "%",
                    "--ln": branches.indexOf(c.branch),
                    "--delay": (joining ? 405 : c.x * 65) + "ms",
                  } as CSSProperties;
                  return (
                    <button
                      type="button"
                      className={"git-node" + (joining ? " git-joined" : "")}
                      key={c.id}
                      data-lane={c.branch}
                      style={style}
                      aria-pressed={current}
                      aria-label={`Check out ${c.branch} commit ${c.id}. ${c.message}`}
                      title={c.message}
                      onClick={() => {
                        if (!busy) {
                          stop();
                          inspect(c.id);
                        }
                      }}
                      aria-disabled={!!busy}
                    >
                      <span className="git-pin">
                        {joining && <GitMerge aria-hidden="true" />}
                      </span>
                      <span className="git-hash">{c.id.slice(0, 6)}</span>
                      {current && <span className="git-head">HEAD</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="git-now" style={tint(selected.branch)}>
              <code>{picked}</code> {selected.message}
            </div>

            <div className="git-mergebar">
              {sides.map((b) => (
                <button
                  key={b}
                  type="button"
                  style={tint(b)}
                  disabled={!!busy || merged(b) || running}
                  onClick={() => merge(b)}
                >
                  {merged(b) && busy !== b ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <GitMerge aria-hidden="true" />
                  )}
                  {busy === b
                    ? "Merging " + b
                    : merged(b)
                      ? b + " merged"
                      : "Merge " + b}
                </button>
              ))}
              <span className="git-into">
                <ArrowRight aria-hidden="true" />
                main
              </span>
            </div>
          </div>

          <aside
            className="git-card git-inspector"
            style={tint(selected.branch)}
            aria-label="Commit inspector"
            aria-live="polite"
          >
            <div className="git-bar">
              <h3>
                <GitCommitHorizontal aria-hidden="true" />
                Commit inspector
              </h3>
            </div>
            <div className="git-info" key={picked + "-" + run}>
              <div className="git-identity">
                <span className="git-tag">
                  <GitBranch aria-hidden="true" />
                  {selected.branch}
                </span>
                <button
                  type="button"
                  className="git-copy"
                  onClick={copyHash}
                  aria-label={"Copy commit " + picked}
                >
                  <code ref={hash}>{picked}</code>
                  {copy === "Copied" ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <Copy aria-hidden="true" />
                  )}
                </button>
              </div>
              <div>
                {copy && <small>{copy}</small>}
                <h4>{selected.message}</h4>
              </div>
              <div className="git-by">
                <User aria-hidden="true" />
                Abishek Khadka
              </div>
              <div className="git-by">
                <Clock aria-hidden="true" />
                May 27, 2026 · {selected.time}
              </div>
              <div className="git-parents">
                <span>
                  {selected.parents.length > 1 ? "Parents" : "Parent"}
                </span>
                {selected.parents.length ? (
                  selected.parents.map((p) => (
                    <button
                      type="button"
                      disabled={!!busy}
                      key={p}
                      onClick={() => {
                        stop();
                        inspect(p);
                      }}
                    >
                      {p}
                    </button>
                  ))
                ) : (
                  <span>Initial commit</span>
                )}
              </div>
            </div>
          </aside>
        </div>

        <div className="git-card git-log">
          <div className="git-bar">
            <h3>
              <Terminal aria-hidden="true" />
              Console
            </h3>
            <span className="git-status" style={tint(selected.branch)}>
              {detached ? "Detached HEAD" : selected.branch}
            </span>
            <button
              type="button"
              onClick={() => setLogs([])}
              aria-label="Clear console"
            >
              <Trash2 aria-hidden="true" />
              Clear
            </button>
          </div>
          <div
            className="git-output"
            ref={output}
            role="log"
            aria-label="Simulated Git history"
            tabIndex={0}
          >
            {logs.length
              ? logs.map((line, i) => (
                  <div key={i + line.cmd}>
                    <div className="git-cmd">
                      <span>$</span> {line.cmd}
                    </div>
                    <div className="git-result">
                      <Check aria-hidden="true" /> {line.result}
                    </div>
                  </div>
                ))
              : "Console cleared. Select a commit to continue."}
          </div>
        </div>

        <div className="git-note">
          Local simulation · No changes to your repositories
        </div>
      </div>
    </section>
  );
}
