import { z } from "zod";

/**
 * A browser stand-in for the HoloDock Studio MCP server. It takes the same
 * tool calls a coding agent would send (names and shapes are proposed) and
 * applies them to a small scene graph, so the Dev Kit page can show what each
 * call does. Nothing here talks to a device or measures real timings.
 */

export type Vec3 = [number, number, number];
export type NodeKind = "panel" | "box" | "sphere" | "model";

export type SceneNode = {
  id: string;
  kind: NodeKind;
  label: string;
  position: Vec3;
  /** Panel: [width, height, 0]. Box: [w, h, d]. Sphere: [radius, 0, 0]. Model: [scale, 0, 0]. */
  size: Vec3;
  rotationY: number;
  color: string;
  emissive: string | null;
  opacity: number;
  uri: string | null;
  anchor: string | null;
};

export type Budget = { label: string; ms: number }[];

export type SimState = {
  scene: string | null;
  nodes: SceneNode[];
  anchors: { id: string; node: string; label: string }[];
  budget: Budget | null;
  deployed: boolean;
  /** Bumps on every gesture so the viewport can replay it. */
  gesture: { name: Gesture; node: string; seq: number } | null;
  selected: string | null;
};

export const EMPTY: SimState = {
  scene: null,
  nodes: [],
  anchors: [],
  budget: null,
  deployed: false,
  gesture: null,
  selected: null,
};

const id = z
  .string()
  .regex(/^[a-z][a-z0-9_-]{0,31}$/, "use lower-case letters, digits, - or _ (max 32)");
const metres = z.number().min(-0.6).max(0.6);
const vec3 = z.tuple([metres, z.number().min(0).max(0.6), metres]);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "use a #RRGGBB colour");
const GESTURES = ["pinch_move", "twist", "spread", "open_hand"] as const;
export type Gesture = (typeof GESTURES)[number];

export const TOOL_SCHEMAS = {
  "scene.create": z.object({ name: z.string().min(1).max(48) }).strict(),
  "scene.add_node": z
    .object({
      id,
      kind: z.enum(["panel", "box", "sphere"]),
      position: vec3,
      size: z.array(z.number().positive().max(0.5)).min(1).max(3).optional(),
      label: z.string().max(40).optional(),
    })
    .strict(),
  "model.import": z
    .object({
      id,
      uri: z.literal("/models/holodock-pod.glb", {
        errorMap: () => ({ message: "the simulator only has /models/holodock-pod.glb" }),
      }),
      position: vec3,
      scale: z.number().positive().max(6).optional(),
      label: z.string().max(40).optional(),
    })
    .strict(),
  "material.set": z
    .object({
      node: id,
      color: hex.optional(),
      emissive: hex.optional(),
      opacity: z.number().min(0.1).max(1).optional(),
    })
    .strict(),
  "anchor.place": z
    .object({ node: id, surface: z.literal("desk"), label: z.string().max(40).optional() })
    .strict(),
  "sim.run": z.object({ seconds: z.number().min(1).max(60).optional() }).strict(),
  "sim.capture": z.object({ view: z.enum(["user", "top"]).optional() }).strict(),
  "gesture.replay": z
    .object({
      gesture: z.enum(GESTURES),
      node: id,
      delta: z.number().min(-0.3).max(0.3).optional(),
    })
    .strict(),
  "device.deploy": z.object({ target: z.literal("pod"), transport: z.literal("usb") }).strict(),
} as const;

export type ToolName = keyof typeof TOOL_SCHEMAS;
export const TOOL_NAMES = Object.keys(TOOL_SCHEMAS) as ToolName[];

export type ToolCall = { tool: ToolName; args: Record<string, unknown> };
export type ToolResult =
  | { ok: true; state: SimState; result: Record<string, unknown> }
  | { ok: false; state: SimState; error: string };

/** What each tool does, in one line, for the reference table. */
export const TOOL_DOCS: Record<ToolName, { does: string; example: Record<string, unknown> }> = {
  "scene.create": {
    does: "Start a new scene. Clears whatever was there.",
    example: { name: "desk-weather" },
  },
  "scene.add_node": {
    does: "Add a panel, box or sphere. Position is in metres from the pod; y is height above the desk.",
    example: {
      id: "card",
      kind: "panel",
      position: [-0.12, 0.14, 0.02],
      size: [0.12, 0.07],
      label: "Card",
    },
  },
  "model.import": {
    does: "Bring a glTF model into the scene.",
    example: {
      id: "pod_twin",
      uri: "/models/holodock-pod.glb",
      position: [0.1, 0.06, 0],
      scale: 2.5,
    },
  },
  "material.set": {
    does: "Set a node's colour, glow and opacity.",
    example: { node: "card", color: "#1B45C9", emissive: "#2F6BFF", opacity: 0.85 },
  },
  "anchor.place": {
    does: "Pin a node to the desk so it stays put when you look away.",
    example: { node: "card", surface: "desk", label: "Left of keyboard" },
  },
  "sim.run": {
    does: "Run the scene in the desktop simulator and report the frame budget.",
    example: { seconds: 5 },
  },
  "sim.capture": {
    does: "Grab a still of the simulator view.",
    example: { view: "user" },
  },
  "gesture.replay": {
    does: "Replay a recorded hand gesture on a node: pinch_move, twist, spread or open_hand.",
    example: { gesture: "twist", node: "card", delta: 0.2 },
  },
  "device.deploy": {
    does: "Send the build to a Pod over USB-C.",
    example: { target: "pod", transport: "usb" },
  },
};

const TARGET_MS = 29;

/**
 * A toy cost model, not a measurement: it starts from the Pod's 29 ms
 * motion-to-photon budget split and adds a little scene and GPU time per node.
 */
export function estimateBudget(nodes: SceneNode[]): Budget {
  const models = nodes.filter((n) => n.kind === "model").length;
  const plain = nodes.length - models;
  const round = (v: number) => Math.round(v * 10) / 10;
  return [
    { label: "Camera", ms: 8 },
    { label: "NPU tracking", ms: 6 },
    { label: "Scene", ms: round(1 + 0.15 * nodes.length) },
    { label: "GPU render", ms: round(5.5 + 0.35 * plain + 1.1 * models) },
    { label: "Warp + scan-out", ms: 5 },
  ];
}

export const budgetTotal = (budget: Budget) =>
  Math.round(budget.reduce((sum, part) => sum + part.ms, 0) * 10) / 10;
export const BUDGET_TARGET = TARGET_MS;

function fail(state: SimState, error: string): ToolResult {
  return { ok: false, state, error };
}

function findNode(state: SimState, nodeId: string) {
  return state.nodes.find((n) => n.id === nodeId) ?? null;
}

function updateNode(state: SimState, nodeId: string, patch: Partial<SceneNode>): SimState {
  return {
    ...state,
    deployed: false,
    nodes: state.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
  };
}

function sizeFor(kind: NodeKind, size: number[] | undefined): Vec3 {
  const [a = 0.08, b, c] = size ?? [];
  if (kind === "panel") return [a, b ?? a * 0.6, 0];
  if (kind === "box") return [a, b ?? a, c ?? a];
  return [size?.[0] ?? 0.03, 0, 0];
}

const DEFAULT_COLOR: Record<NodeKind, string> = {
  panel: "#1A1A1F",
  box: "#26262C",
  sphere: "#2F6BFF",
  model: "#1C1C21",
};

/** Apply one tool call. Pure: the caller keeps the returned state. */
export function applyCall(state: SimState, call: ToolCall): ToolResult {
  const schema = TOOL_SCHEMAS[call.tool];
  if (!schema) return fail(state, `unknown tool "${String(call.tool)}"`);
  const parsed = schema.safeParse(call.args);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
    return fail(state, `invalid arguments — ${where}${issue?.message ?? "check the shape"}`);
  }
  if (call.tool !== "scene.create" && !state.scene) {
    return fail(state, "no scene yet — call scene.create first");
  }

  switch (call.tool) {
    case "scene.create": {
      const args = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["scene.create"]>;
      return {
        ok: true,
        state: { ...EMPTY, scene: args.name },
        result: { scene: args.name, nodes: 0 },
      };
    }
    case "scene.add_node":
    case "model.import": {
      const args = parsed.data as {
        id: string;
        kind?: NodeKind;
        position: Vec3;
        size?: number[];
        scale?: number;
        uri?: string;
        label?: string;
      };
      if (findNode(state, args.id)) return fail(state, `a node called "${args.id}" already exists`);
      if (state.nodes.length >= 24) return fail(state, "the simulator stops at 24 nodes");
      const kind: NodeKind = call.tool === "model.import" ? "model" : (args.kind ?? "box");
      const node: SceneNode = {
        id: args.id,
        kind,
        label: args.label ?? args.id,
        position: args.position,
        size: kind === "model" ? [args.scale ?? 1, 0, 0] : sizeFor(kind, args.size),
        rotationY: 0,
        color: DEFAULT_COLOR[kind],
        emissive: null,
        opacity: kind === "panel" ? 0.9 : 1,
        uri: args.uri ?? null,
        anchor: null,
      };
      return {
        ok: true,
        state: { ...state, deployed: false, nodes: [...state.nodes, node], selected: node.id },
        result: { node: node.id, kind, nodes: state.nodes.length + 1 },
      };
    }
    case "material.set": {
      const args = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["material.set"]>;
      const node = findNode(state, args.node);
      if (!node) return fail(state, `no node called "${args.node}"`);
      if (node.kind === "model") return fail(state, "imported models keep their own materials");
      const next = updateNode(state, node.id, {
        ...(args.color ? { color: args.color } : {}),
        ...(args.emissive ? { emissive: args.emissive } : {}),
        ...(args.opacity !== undefined ? { opacity: args.opacity } : {}),
      });
      return {
        ok: true,
        state: { ...next, selected: node.id },
        result: { node: node.id, updated: true },
      };
    }
    case "anchor.place": {
      const args = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["anchor.place"]>;
      const node = findNode(state, args.node);
      if (!node) return fail(state, `no node called "${args.node}"`);
      const anchorId = `anchor_${state.anchors.length + 1}`;
      const label = args.label ?? `${node.label} anchor`;
      const next = updateNode(state, node.id, { anchor: anchorId });
      return {
        ok: true,
        state: {
          ...next,
          anchors: [
            ...state.anchors.filter((a) => a.node !== node.id),
            { id: anchorId, node: node.id, label },
          ],
          selected: node.id,
        },
        result: {
          anchor: anchorId,
          node: node.id,
          surface: "desk",
          at: [node.position[0], 0, node.position[2]],
        },
      };
    }
    case "sim.run": {
      const args = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["sim.run"]>;
      const budget = estimateBudget(state.nodes);
      const total = budgetTotal(budget);
      return {
        ok: true,
        state: { ...state, budget },
        result: {
          seconds: args.seconds ?? 5,
          fps_target: 60,
          motion_to_photon_ms: total,
          within_target: total <= TARGET_MS,
          note: "simulated estimate, not measured",
        },
      };
    }
    case "sim.capture": {
      const args = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["sim.capture"]>;
      return { ok: true, state, result: { view: args.view ?? "user", image: "capture" } };
    }
    case "gesture.replay": {
      const args = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["gesture.replay"]>;
      const node = findNode(state, args.node);
      if (!node) return fail(state, `no node called "${args.node}"`);
      const delta = args.delta ?? 0.1;
      const seq = (state.gesture?.seq ?? 0) + 1;
      let patch: Partial<SceneNode> = {};
      let intent = "";
      if (args.gesture === "pinch_move") {
        const x = Math.max(-0.5, Math.min(0.5, node.position[0] + delta));
        patch = { position: [Math.round(x * 1000) / 1000, node.position[1], node.position[2]] };
        intent = "pinch → grab, move → translate";
      } else if (args.gesture === "twist") {
        patch = { rotationY: node.rotationY + delta * Math.PI * 2 };
        intent = "twist → rotate";
      } else if (args.gesture === "spread") {
        const factor = 1 + delta;
        patch = {
          size:
            node.kind === "model" || node.kind === "sphere"
              ? [node.size[0] * factor, 0, 0]
              : [node.size[0] * factor, node.size[1] * factor, node.size[2] * factor],
        };
        intent = "two-hand spread → scale";
      } else {
        intent = "open hand → release";
      }
      let next = updateNode(state, node.id, patch);
      let anchored: string | null = null;
      if (args.gesture === "open_hand" && !node.anchor) {
        anchored = `anchor_${state.anchors.length + 1}`;
        next = updateNode(next, node.id, { anchor: anchored });
        next = {
          ...next,
          anchors: [
            ...next.anchors,
            { id: anchored, node: node.id, label: `${node.label} anchor` },
          ],
        };
      }
      return {
        ok: true,
        state: { ...next, gesture: { name: args.gesture, node: node.id, seq }, selected: node.id },
        result: { node: node.id, intent, ...(anchored ? { anchor: anchored } : {}) },
      };
    }
    case "device.deploy": {
      if (state.nodes.length === 0) return fail(state, "nothing to deploy — add a node first");
      if (!state.budget) return fail(state, "run sim.run before deploying");
      return {
        ok: true,
        state: { ...state, deployed: true },
        result: {
          target: "pod",
          transport: "usb-c",
          status: "running",
          note: "simulated, no device connected",
        },
      };
    }
  }
}
