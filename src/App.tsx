import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pause, Play, RotateCcw, Sprout, TreeDeciduous, Coffee } from "lucide-react";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { BlurFade } from "@/components/ui/blur-fade";
import { MagicCard } from "@/components/ui/magic-card";
import { NumberTicker } from "@/components/ui/number-ticker";
import { TextAnimate } from "@/components/ui/text-animate";
import ClickSpark from "@/components/ClickSpark";
import SpotlightCard from "@/components/SpotlightCard";
import { Tree } from "@/components/Tree";
import { cn } from "@/lib/utils";

type Mode = "focus" | "break";
type Status = "idle" | "running" | "paused";
type Planted = { seed: number; minutes: number; at: number; task: string; withered: boolean; progress: number };

const FOCUS_OPTIONS = [1, 15, 25, 45, 60];
const BREAK_MIN = 5;
const KEY = "grove:v1";

const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function chime() {
  try {
    const ctx = new AudioContext();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.3);
    });
  } catch { /* audio not available */ }
}

function loadHistory(): Planted[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Planted[];
  } catch {
    return [];
  }
}

const isToday = (t: number) => new Date(t).toDateString() === new Date().toDateString();

function Ring({ progress, mode }: { progress: number; mode: Mode }) {
  const r = 47;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-border)" strokeWidth="1.2" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={mode === "focus" ? "var(--color-primary)" : "var(--color-rest)"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - progress)}
        style={{ transition: "stroke-dashoffset 0.4s linear, stroke 0.4s" }}
      />
    </svg>
  );
}

export default function App() {
  const [mode, setMode] = useState<Mode>("focus");
  const [focusMin, setFocusMin] = useState(25);
  const [status, setStatus] = useState<Status>("idle");
  const [remaining, setRemaining] = useState(25 * 60_000);
  const [seed, setSeed] = useState(newSeed);
  const [task, setTask] = useState("");
  const [history, setHistory] = useState<Planted[]>(loadHistory);
  const [toast, setToast] = useState<string | null>(null);
  const endAt = useRef(0);

  const total = (mode === "focus" ? focusMin : BREAK_MIN) * 60_000;
  const progress = 1 - remaining / total;

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(history.slice(-200))), [history]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const plant = useCallback(
    (withered: boolean, p: number) => {
      setHistory((h) => [...h, { seed, minutes: withered ? Math.floor((p * focusMin * 60) / 60) : focusMin, at: Date.now(), task: task.trim(), withered, progress: p }]);
    },
    [seed, focusMin, task],
  );

  // Tick from a fixed end time so the timer stays right when the tab sleeps.
  useEffect(() => {
    if (status !== "running") return;
    const id = setInterval(() => {
      const left = endAt.current - Date.now();
      if (left > 0) return setRemaining(left);
      clearInterval(id);
      setRemaining(0);
      setStatus("idle");
      chime();
      if (mode === "focus") {
        plant(false, 1);
        flash("Tree planted. Take a 5 minute break.");
        setTimeout(() => {
          setMode("break");
          setRemaining(BREAK_MIN * 60_000);
        }, 2200);
      } else {
        flash("Break over. Ready for another?");
        setMode("focus");
        setSeed(newSeed());
        setRemaining(focusMin * 60_000);
      }
    }, 250);
    return () => clearInterval(id);
  }, [status, mode, focusMin, plant]);

  useEffect(() => {
    document.title = status === "running" ? `${fmt(remaining)} · ${mode === "focus" ? "Focus" : "Break"} · Grove` : "Grove · grow a tree while you focus";
  }, [remaining, status, mode]);

  const start = () => {
    if (remaining <= 0) return;
    endAt.current = Date.now() + remaining;
    setStatus("running");
  };
  const pause = () => setStatus("paused");

  const reset = () => {
    if (mode === "focus" && status !== "idle" && progress > 0.02) {
      plant(true, progress);
      flash("You gave up early, so that tree withered.");
    }
    setStatus("idle");
    setSeed(newSeed());
    setRemaining(total);
  };

  const pickLength = (m: number) => {
    if (status !== "idle") return;
    setFocusMin(m);
    setMode("focus");
    setRemaining(m * 60_000);
  };

  const switchMode = (m: Mode) => {
    if (status !== "idle") return;
    setMode(m);
    setRemaining((m === "focus" ? focusMin : BREAK_MIN) * 60_000);
    if (m === "focus") setSeed(newSeed());
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement).closest("input, textarea, button, select")) return;
      e.preventDefault();
      if (status === "running") pause();
      else start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const today = history.filter((h) => isToday(h.at));
  const minutesToday = today.filter((h) => !h.withered).reduce((s, h) => s + h.minutes, 0);
  const grown = history.filter((h) => !h.withered).length;
  const locked = status !== "idle";

  return (
    <ClickSpark sparkColor={["#8fcf72", "#a9dd84", "#eef2e8"]} sparkCount={7} sparkRadius={20} shape="dot">
      <div className="relative min-h-dvh overflow-x-clip">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(143,207,114,.14),transparent)]" />

        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <span className="flex items-center gap-2 font-serif text-2xl italic">
            <Sprout aria-hidden className="size-5 text-primary" /> Grove
          </span>
          <span className="text-sm text-muted-foreground">
            Press <kbd className="rounded border border-border px-1.5 py-0.5 font-sans text-xs">Space</kbd> to start or pause
          </span>
        </header>

        <main className="relative mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <section className="grid items-center gap-10 pt-6 pb-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pt-12">
            <div>
              <BlurFade>
                <div className="mb-5 inline-flex rounded-full border border-border bg-card px-4 py-1.5">
                  <AnimatedShinyText className="text-xs font-semibold tracking-wide">Focus timer · one tree per session</AnimatedShinyText>
                </div>
              </BlurFade>
              <TextAnimate as="h1" by="word" animation="blurInUp" once className="font-serif text-[clamp(3rem,7.5vw,6rem)] leading-[0.92] tracking-[-0.01em]">
                Stay with it, and something grows.
              </TextAnimate>
              <BlurFade delay={0.25}>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
                  Start a session and a tree grows with the clock. Finish it and the tree joins your grove. Give up early and it withers.
                </p>
              </BlurFade>

              <BlurFade delay={0.35} className="mt-8 grid gap-4">
                <label className="grid gap-2">
                  <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Working on</span>
                  <input
                    value={task}
                    onChange={(e) => setTask(e.target.value)}
                    maxLength={60}
                    placeholder="e.g. BED assignment, chapter 4"
                    className="min-h-12 rounded-xl border border-border bg-card px-4 outline-none placeholder:text-muted-foreground/70 focus:border-primary"
                  />
                </label>
                <div role="radiogroup" aria-label="Focus length" className="flex flex-wrap gap-2">
                  {FOCUS_OPTIONS.map((m) => (
                    <button
                      key={m}
                      role="radio"
                      aria-checked={focusMin === m}
                      disabled={locked}
                      onClick={() => pickLength(m)}
                      className={cn(
                        "relative min-h-11 rounded-full border px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        focusMin === m ? "border-primary text-primary-foreground" : "border-border hover:bg-card",
                      )}
                    >
                      {focusMin === m && <motion.span layoutId="len" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                      <span className="relative">{m === 1 ? "1 min (try it)" : `${m} min`}</span>
                    </button>
                  ))}
                </div>
              </BlurFade>
            </div>

            <BlurFade delay={0.2}>
              <MagicCard mode="orb" glowFrom="#8fcf72" glowTo="#8cc3e0" className="rounded-[2rem] p-6 sm:p-10">
                <div className="flex justify-center gap-1 rounded-full border border-border bg-background/60 p-1 text-sm">
                  {(["focus", "break"] as const).map((m) => (
                    <button
                      key={m}
                      disabled={locked}
                      onClick={() => switchMode(m)}
                      aria-pressed={mode === m}
                      className={cn("relative flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-4 capitalize disabled:cursor-not-allowed", mode === m ? "text-primary-foreground" : "text-muted-foreground")}
                    >
                      {mode === m && <motion.span layoutId="mode" className={cn("absolute inset-0 rounded-full", m === "focus" ? "bg-primary" : "bg-rest")} />}
                      <span className="relative flex items-center gap-2">
                        {m === "focus" ? <TreeDeciduous className="size-4" /> : <Coffee className="size-4" />}
                        {m}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative mx-auto mt-6 aspect-square w-full max-w-[22rem]">
                  <Ring progress={progress} mode={mode} />
                  <div className="absolute inset-[9%] grid place-items-center">
                    {mode === "focus" ? (
                      <Tree seed={seed} progress={Math.max(0.03, progress)} className="size-full" />
                    ) : (
                      <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}>
                        <Coffee className="size-24 text-rest" strokeWidth={1.2} aria-hidden />
                      </motion.div>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-center font-serif text-7xl tabular-nums sm:text-8xl" aria-live="off" role="timer">
                  {fmt(remaining)}
                </p>
                <p className="mt-1 text-center text-sm text-muted-foreground">
                  {mode === "focus" ? (task.trim() ? `Focusing on ${task.trim()}` : "Focus session") : "Break: stand up, drink water"}
                </p>

                <div className="mt-6 flex items-center justify-center gap-3">
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    onClick={status === "running" ? pause : start}
                    className={cn("flex min-h-14 min-w-40 items-center justify-center gap-2 rounded-full px-8 text-base font-semibold text-primary-foreground", mode === "focus" ? "bg-primary hover:bg-[#a3dc89]" : "bg-rest hover:bg-[#a5d3ec]")}
                  >
                    {status === "running" ? <Pause className="size-5" /> : <Play className="size-5" />}
                    {status === "running" ? "Pause" : status === "paused" ? "Resume" : "Start"}
                  </motion.button>
                  <button
                    onClick={reset}
                    aria-label={mode === "focus" && locked ? "Give up and reset" : "Reset"}
                    className="grid size-14 place-items-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <RotateCcw className="size-5" />
                  </button>
                </div>
              </MagicCard>
            </BlurFade>
          </section>

          <section aria-labelledby="grove-h" className="pt-10">
            <BlurFade inView>
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="text-xs font-semibold tracking-widest text-primary uppercase">Your grove</p>
                  <h2 id="grove-h" className="mt-2 font-serif text-[clamp(2.2rem,5vw,3.8rem)] leading-none">Every session, a tree.</h2>
                </div>
                <dl className="flex gap-8">
                  {[
                    ["Minutes today", minutesToday],
                    ["Trees today", today.filter((h) => !h.withered).length],
                    ["Trees grown", grown],
                  ].map(([label, value]) => (
                    <div key={label as string}>
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="font-serif text-4xl">
                        <NumberTicker value={value as number} className="text-foreground dark:text-foreground" />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </BlurFade>

            {history.length === 0 ? (
              <BlurFade inView className="mt-8">
                <div className="grid place-items-center rounded-3xl border border-dashed border-border px-6 py-16 text-center text-muted-foreground">
                  <Sprout className="mb-3 size-8 text-primary" aria-hidden />
                  No trees yet. Try the 1 minute session to plant your first.
                </div>
              </BlurFade>
            ) : (
              <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                <AnimatePresence initial={false}>
                  {[...history].reverse().slice(0, 24).map((h) => (
                    <motion.li key={h.at} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                      <SpotlightCard spotlightColor="rgba(143,207,114,0.22)" className="h-full rounded-2xl p-3">
                        <Tree seed={h.seed} progress={h.withered ? h.progress : 1} withered={h.withered} className="mx-auto h-28 w-full" />
                        <p className="mt-2 truncate text-sm font-medium" title={h.task || undefined}>{h.task || (h.withered ? "Gave up" : "Focus")}</p>
                        <p className="text-xs text-muted-foreground">
                          {h.withered ? "Withered" : `${h.minutes} min`} · {new Date(h.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {!isToday(h.at) && ` · ${new Date(h.at).toLocaleDateString([], { day: "numeric", month: "short" })}`}
                        </p>
                      </SpotlightCard>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </section>
        </main>

        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-border bg-card px-5 py-3 text-sm shadow-xl"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-6 text-sm text-muted-foreground sm:px-8">
            <span>Your grove is saved in this browser only.</span>
            <a href="https://aloysiuschen.com" className="underline decoration-border underline-offset-4 hover:text-foreground">Built by Aloysius Chen</a>
          </div>
        </footer>
      </div>
    </ClickSpark>
  );
}
