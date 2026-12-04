import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import {
  applyCall,
  BUDGET_TARGET,
  budgetTotal,
  EMPTY,
  TOOL_DOCS,
  TOOL_NAMES,
  type SimState,
  type ToolCall,
  type ToolName,
} from "@/lib/devkit/sim";
import { SCENARIOS, type Scenario } from "@/lib/devkit/scenarios";
import { FrontView } from "./FrontView";

const SimCanvas = lazy(() => import("./SimCanvas"));

type Entry = {
  n: number;
  source: "agent" | "you";
  say: string;
  call: ToolCall;
  ok: boolean;
  output: Record<string, unknown> | string;
  capture?: string | null;
};

class CanvasBoundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

const json = (value: unknown) => JSON.stringify(value);

/* ------------------------------------------------------------- viewport */

function Viewport({
  state,
  onCanvas,
}: {
  state: SimState;
  onCanvas: (canvas: HTMLCanvasElement | null) => void;
}) {
  const frame = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"idle" | "live" | "static">("idle");

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !webglAvailable() || typeof IntersectionObserver === "undefined") {
      setMode("static");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMode("live");
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (mode !== "live") onCanvas(null);
  }, [mode, onCanvas]);

  const flat = <FrontView state={state} />;
  return (
    <div
      ref={frame}
      className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/10] rounded-[22px] border border-graphite bg-void"
    >
      {mode === "live" ? (
        <CanvasBoundary fallback={flat}>
          <Suspense fallback={flat}>
            <SimCanvas state={state} onCanvas={onCanvas} />
          </Suspense>
        </CanvasBoundary>
      ) : (
        flat
      )}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex flex-wrap items-center gap-2">
        <span className="label-mono rounded-full border border-graphite bg-void/80 px-2.5 py-1 text-ash">
          {state.scene ? (
            <>
              Scene <span className="text-white">{state.scene}</span> · {state.nodes.length} nodes
            </>
          ) : (
            "No scene"
          )}
        </span>
        {state.deployed && (
          <span className="label-mono rounded-full border border-gold bg-void/80 px-2.5 py-1 text-gold">
            Running on Pod · simulated
          </span>
        )}
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 z-30 label-mono text-ash">
        {mode === "live" ? "Desktop simulator · drag to orbit" : "Desktop simulator · front view"}
      </p>
    </div>
  );
}

const SEGMENT = ["bg-blue", "bg-blue-deep"];

function BudgetBar({ state }: { state: SimState }) {
  if (!state.budget) {
    return (
      <p className="mt-4 text-sm text-ash">
        Run <code className="font-mono text-blue-light">sim.run</code> to see the frame budget.
      </p>
    );
  }
  const total = budgetTotal(state.budget);
  const scaleTo = Math.max(total, BUDGET_TARGET);
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="label-mono text-ash">Motion-to-photon · estimate</p>
        <p className={`font-mono text-sm ${total <= BUDGET_TARGET ? "text-white" : "text-gold"}`}>
          {total} ms <span className="text-ash">/ {BUDGET_TARGET} ms target</span>
        </p>
      </div>
      <div className="relative mt-2 flex h-3 overflow-hidden rounded-full bg-carbon">
        {state.budget.map((part, i) => (
          <div
            key={part.label}
            className={SEGMENT[i % 2]}
            style={{ width: `${(part.ms / scaleTo) * 100}%` }}
            title={`${part.label} ${part.ms} ms`}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ash">
        {state.budget.map((part) => (
          <li key={part.label}>
            {part.label} <span className="font-mono text-mist">{part.ms}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ log */

function LogEntry({ entry }: { entry: Entry }) {
  return (
    <li className="border-b border-graphite px-4 py-3 last:border-b-0">
      <div className="flex items-baseline gap-2">
        <span className="label-mono text-gold">{String(entry.n).padStart(2, "0")}</span>
        <span className="label-mono text-ash">{entry.source === "agent" ? "Agent" : "You"}</span>
      </div>
      {entry.say && <p className="mt-1 text-sm text-mist">{entry.say}</p>}
      <p className="mt-1.5 break-all font-mono text-[0.75rem] leading-relaxed">
        <span className="text-ash">→ </span>
        <span className="text-blue-light">{entry.call.tool}</span>{" "}
        <span className="text-mist">{json(entry.call.args)}</span>
      </p>
      {entry.ok ? (
        <p className="mt-1 break-all font-mono text-[0.75rem] leading-relaxed text-ash">
          ← {json(entry.output)}
        </p>
      ) : (
        <p className="mt-1.5 rounded-[8px] border border-gold-deep px-2 py-1 font-mono text-[0.75rem] text-gold-light">
          error: {String(entry.output)}
        </p>
      )}
      {entry.capture && (
        <img
          src={entry.capture}
          alt={`Simulator still captured at step ${entry.n}`}
          className="mt-2 w-40 rounded-[8px] border border-graphite"
        />
      )}
    </li>
  );
}

/* -------------------------------------------------------------- console */

function Console({ onRun }: { onRun: (call: ToolCall) => string | null }) {
  const [tool, setTool] = useState<ToolName>("scene.add_node");
  const [text, setText] = useState(() =>
    JSON.stringify(TOOL_DOCS["scene.add_node"].example, null, 2),
  );
  const [error, setError] = useState<string | null>(null);

  const pick = (next: ToolName) => {
    setTool(next);
    setText(JSON.stringify(TOOL_DOCS[next].example, null, 2));
    setError(null);
  };

  const run = () => {
    let args: unknown;
    try {
      args = text.trim() ? JSON.parse(text) : {};
    } catch {
      setError("That isn't valid JSON.");
      return;
    }
    if (typeof args !== "object" || args === null || Array.isArray(args)) {
      setError("Arguments must be a JSON object.");
      return;
    }
    setError(onRun({ tool, args: args as Record<string, unknown> }));
  };

  return (
    <div className="rounded-[22px] border border-graphite bg-carbon p-5 sm:p-6">
      <p className="label-mono text-ash">
        <span className="text-gold">Console</span> — send your own call
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{TOOL_DOCS[tool].does}</p>
      <div className="mt-4 grid gap-3">
        <label className="grid gap-1.5 text-sm">
          <span className="label-mono text-ash">Tool</span>
          <select
            value={tool}
            onChange={(e) => pick(e.target.value as ToolName)}
            className="h-11 rounded-[14px] border border-graphite bg-void px-3 font-mono text-[0.8125rem] text-blue-light"
          >
            {TOOL_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="label-mono text-ash">Arguments (JSON)</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                run();
              }
            }}
            rows={7}
            spellCheck={false}
            className="rounded-[14px] border border-graphite bg-void p-3 font-mono text-[0.8125rem] leading-relaxed text-mist"
          />
        </label>
        {error && (
          <p
            role="alert"
            className="rounded-[8px] border border-gold-deep px-3 py-2 font-mono text-[0.75rem] text-gold-light"
          >
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={run}
            className="inline-flex h-11 items-center rounded-[14px] bg-blue-deep px-5 text-sm font-semibold text-white hover:bg-blue"
          >
            Send call
          </button>
          <span className="text-xs text-ash">Ctrl or ⌘ + Enter also sends.</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- the simulator */

/**
 * Plays scripted agent sessions against the in-browser Studio MCP stand-in,
 * step by step, and lets visitors send their own calls to the same scene.
 */
export function DevKitSimulator() {
  const [scenario, setScenario] = useState<Scenario>(SCENARIOS[0]!);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [state, setState] = useState<SimState>(EMPTY);
  const [log, setLog] = useState<Entry[]>([]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const logEnd = useRef<HTMLOListElement | null>(null);

  const onCanvas = useCallback((el: HTMLCanvasElement | null) => {
    canvas.current = el;
  }, []);

  const send = useCallback((call: ToolCall, source: Entry["source"], say: string) => {
    const outcome = applyCall(stateRef.current, call);
    stateRef.current = outcome.state;
    setState(outcome.state);
    const entry: Entry = {
      n: 0,
      source,
      say,
      call,
      ok: outcome.ok,
      output: outcome.ok ? outcome.result : outcome.error,
    };
    setLog((prev) => [...prev, { ...entry, n: prev.length + 1 }]);
    if (outcome.ok && call.tool === "sim.capture") {
      // Wait two frames so the capture shows the scene as it is now.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          let capture: string | null = null;
          try {
            capture = canvas.current?.toDataURL("image/jpeg", 0.75) ?? null;
          } catch {
            capture = null;
          }
          setLog((prev) =>
            prev.map((e, i) =>
              i === prev.length - 1 && e.call.tool === "sim.capture"
                ? {
                    ...e,
                    capture,
                    output: capture
                      ? e.output
                      : { ...(e.output as object), image: "skipped: 3D view not running" },
                  }
                : e,
            ),
          );
        }),
      );
    }
    return outcome.ok ? null : outcome.error;
  }, []);

  const reset = useCallback((next?: Scenario) => {
    setPlaying(false);
    setCursor(0);
    setLog([]);
    stateRef.current = EMPTY;
    setState(EMPTY);
    if (next) setScenario(next);
  }, []);

  const step = useCallback(() => {
    const current = scenario.steps[cursor];
    if (!current) {
      setPlaying(false);
      return;
    }
    send(current.call, "agent", current.say);
    setCursor((c) => c + 1);
  }, [cursor, scenario, send]);

  useEffect(() => {
    if (!playing) return;
    if (cursor >= scenario.steps.length) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(step, cursor === 0 ? 300 : 1100);
    return () => window.clearTimeout(timer);
  }, [playing, cursor, scenario, step]);

  useEffect(() => {
    const list = logEnd.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [log]);

  const done = cursor >= scenario.steps.length;

  return (
    <div>
      <fieldset>
        <legend className="label-mono text-ash">
          <span className="text-gold">Pick a prompt</span> — what you ask your coding agent
        </legend>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {SCENARIOS.map((s) => (
            <label
              key={s.id}
              className="flex cursor-pointer flex-col gap-2 rounded-[14px] border border-graphite bg-carbon p-4 has-[:checked]:border-blue-light has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-light"
            >
              <input
                type="radio"
                name="devkit-scenario"
                value={s.id}
                checked={scenario.id === s.id}
                onChange={() => reset(s)}
                className="sr-only"
              />
              <span className="text-sm font-semibold text-white">{s.title}</span>
              <span className="text-sm text-muted-foreground">“{s.prompt}”</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <div>
          <Viewport state={state} onCanvas={onCanvas} />
          <BudgetBar state={state} />
        </div>

        <div className="flex min-h-0 flex-col rounded-[22px] border border-graphite bg-carbon">
          <div className="flex flex-wrap items-center gap-2 border-b border-graphite p-3">
            <button
              type="button"
              onClick={() => {
                if (done) {
                  reset();
                  setPlaying(true);
                } else setPlaying((p) => !p);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-[14px] bg-gold px-4 text-sm font-semibold text-void hover:bg-gold-light"
            >
              {playing ? (
                <Pause className="size-4" aria-hidden />
              ) : (
                <Play className="size-4" aria-hidden />
              )}
              {playing ? "Pause" : done ? "Replay" : cursor === 0 ? "Play session" : "Resume"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                step();
              }}
              disabled={done}
              className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-graphite px-3 text-sm text-mist hover:border-blue-light disabled:opacity-40"
            >
              <SkipForward className="size-4" aria-hidden /> Step
            </button>
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-graphite px-3 text-sm text-mist hover:border-blue-light"
            >
              <RotateCcw className="size-4" aria-hidden /> Reset
            </button>
            <span className="label-mono ml-auto text-ash">
              {Math.min(cursor, scenario.steps.length)}/{scenario.steps.length}
            </span>
          </div>
          <p className="label-mono border-b border-graphite px-4 py-2 text-ash">
            Agent ⇄ Studio MCP server
          </p>
          <ol
            ref={logEnd}
            aria-live="polite"
            aria-label="MCP call log"
            className="h-[26rem] overflow-y-auto lg:h-auto lg:max-h-[30rem] lg:flex-1"
          >
            {log.length === 0 ? (
              <li className="px-4 py-6 text-sm text-ash">
                Press <span className="text-white">Play session</span> to watch the agent build the
                scene one MCP call at a time, or send your own call from the console.
              </li>
            ) : (
              log.map((entry) => <LogEntry key={entry.n} entry={entry} />)
            )}
          </ol>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.45fr]">
        <div className="rounded-[22px] border border-graphite bg-carbon p-5 sm:p-6">
          <p className="label-mono text-ash">
            <span className="text-gold">Scene graph</span>
          </p>
          {state.nodes.length === 0 ? (
            <p className="mt-3 text-sm text-ash">Empty.</p>
          ) : (
            <ul className="mt-3 divide-y divide-graphite text-sm">
              {state.nodes.map((node) => (
                <li key={node.id} className="flex items-center gap-3 py-2">
                  <span
                    aria-hidden
                    className="h-3 w-3 shrink-0 rounded-full border border-white/15"
                    style={{ background: node.emissive ?? node.color }}
                  />
                  <span className="font-mono text-[0.8125rem] text-blue-light">{node.id}</span>
                  <span className="text-ash">{node.kind}</span>
                  <span className="ml-auto font-mono text-xs text-ash">
                    {node.position.map((v) => v.toFixed(2)).join(", ")} m
                  </span>
                  {node.anchor && (
                    <span className="label-mono rounded-full border border-gold px-2 text-gold">
                      anchored
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Console onRun={(call) => send(call, "you", "")} />
      </div>
    </div>
  );
}
