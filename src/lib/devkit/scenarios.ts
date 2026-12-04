import type { ToolCall } from "./sim";

export type Step = { say: string; call: ToolCall };
export type Scenario = { id: string; title: string; prompt: string; steps: Step[] };

/**
 * Scripted agent sessions. Each one is what a coding agent might send to the
 * Studio MCP server for the prompt shown, written out by hand.
 */
export const SCENARIOS: Scenario[] = [
  {
    id: "weather",
    title: "Desk weather card",
    prompt: "Make a weather card that floats to the left of my keyboard and stays there.",
    steps: [
      {
        say: "Starting a fresh scene for the card.",
        call: { tool: "scene.create", args: { name: "desk-weather" } },
      },
      {
        say: "Adding the card as a panel, about 12 cm wide, 14 cm above the desk.",
        call: {
          tool: "scene.add_node",
          args: {
            id: "card",
            kind: "panel",
            position: [-0.14, 0.14, 0.02],
            size: [0.12, 0.075],
            label: "Weather · 14°",
          },
        },
      },
      {
        say: "Giving it the deep blue body with a blue edge glow.",
        call: {
          tool: "material.set",
          args: { node: "card", color: "#1B45C9", emissive: "#2F6BFF", opacity: 0.88 },
        },
      },
      {
        say: "A small sun marker beside the reading.",
        call: {
          tool: "scene.add_node",
          args: {
            id: "sun",
            kind: "sphere",
            position: [-0.2, 0.17, 0.03],
            size: [0.014],
            label: "Sun",
          },
        },
      },
      {
        say: "Gold for the sun, so it reads as the one warm thing in view.",
        call: {
          tool: "material.set",
          args: { node: "sun", color: "#E8B84A", emissive: "#B9852A" },
        },
      },
      {
        say: "Pinning the card to the desk so it stays when you look away.",
        call: {
          tool: "anchor.place",
          args: { node: "card", surface: "desk", label: "Left of keyboard" },
        },
      },
      {
        say: "Running it in the desktop simulator to check the frame budget.",
        call: { tool: "sim.run", args: { seconds: 5 } },
      },
      {
        say: "Replaying a recorded pinch-and-move to check the card follows the hand.",
        call: {
          tool: "gesture.replay",
          args: { gesture: "pinch_move", node: "card", delta: 0.04 },
        },
      },
      {
        say: "Grabbing a still for the pull request.",
        call: { tool: "sim.capture", args: { view: "user" } },
      },
      {
        say: "Deploying to the Pod over USB-C.",
        call: { tool: "device.deploy", args: { target: "pod", transport: "usb" } },
      },
    ],
  },
  {
    id: "product",
    title: "3D product turntable",
    prompt: "Show our product model on the desk and let me spin it with my hand.",
    steps: [
      {
        say: "New scene for the turntable.",
        call: { tool: "scene.create", args: { name: "product-turntable" } },
      },
      {
        say: "A low plinth for the model to sit on.",
        call: {
          tool: "scene.add_node",
          args: {
            id: "plinth",
            kind: "box",
            position: [0.13, 0, 0],
            size: [0.09, 0.012, 0.09],
            label: "Plinth",
          },
        },
      },
      {
        say: "Importing the model. Here it is the Pod's own glTF, scaled up 2.5×.",
        call: {
          tool: "model.import",
          args: {
            id: "product",
            uri: "/models/holodock-pod.glb",
            position: [0.13, 0.012, 0],
            scale: 2.5,
            label: "Product",
          },
        },
      },
      {
        say: "A caption panel above it.",
        call: {
          tool: "scene.add_node",
          args: {
            id: "caption",
            kind: "panel",
            position: [0.13, 0.13, 0],
            size: [0.1, 0.035],
            label: "Twist to spin",
          },
        },
      },
      {
        say: "Carbon caption with a gold edge, because it's the main prompt in view.",
        call: {
          tool: "material.set",
          args: { node: "caption", color: "#131317", emissive: "#E8B84A", opacity: 0.92 },
        },
      },
      {
        say: "Anchoring the plinth to the desk.",
        call: {
          tool: "anchor.place",
          args: { node: "plinth", surface: "desk", label: "Right of the Pod" },
        },
      },
      {
        say: "Simulating, to see what the imported model costs.",
        call: { tool: "sim.run", args: { seconds: 5 } },
      },
      {
        say: "Replaying a recorded twist on the model.",
        call: { tool: "gesture.replay", args: { gesture: "twist", node: "product", delta: 0.25 } },
      },
      {
        say: "Then a two-hand spread to scale it up.",
        call: { tool: "gesture.replay", args: { gesture: "spread", node: "product", delta: 0.2 } },
      },
      {
        say: "Deploying to the Pod.",
        call: { tool: "device.deploy", args: { target: "pod", transport: "usb" } },
      },
    ],
  },
  {
    id: "gaming",
    title: "Match HUD over the Mat",
    prompt:
      "Put a scoreboard and a round timer above my gaming desk, out of the way of the screen.",
    steps: [
      {
        say: "New scene for the match HUD.",
        call: { tool: "scene.create", args: { name: "match-hud" } },
      },
      {
        say: "Scoreboard panel high and to the right, clear of the monitor.",
        call: {
          tool: "scene.add_node",
          args: {
            id: "score",
            kind: "panel",
            position: [0.17, 0.2, -0.04],
            size: [0.11, 0.05],
            label: "12 — 9",
          },
        },
      },
      {
        say: "Carbon panel, blue edge for a live readout.",
        call: {
          tool: "material.set",
          args: { node: "score", color: "#131317", emissive: "#5B8CFF", opacity: 0.9 },
        },
      },
      {
        say: "Timer panel just below it.",
        call: {
          tool: "scene.add_node",
          args: {
            id: "timer",
            kind: "panel",
            position: [0.17, 0.135, -0.04],
            size: [0.07, 0.035],
            label: "Round 0:42",
          },
        },
      },
      {
        say: "Gold on the timer: it's the thing you glance at most.",
        call: {
          tool: "material.set",
          args: { node: "timer", color: "#131317", emissive: "#E8B84A" },
        },
      },
      {
        say: "Three small markers for players still in the round.",
        call: {
          tool: "scene.add_node",
          args: {
            id: "p1",
            kind: "sphere",
            position: [0.12, 0.095, -0.04],
            size: [0.008],
            label: "P1",
          },
        },
      },
      {
        say: "",
        call: {
          tool: "scene.add_node",
          args: {
            id: "p2",
            kind: "sphere",
            position: [0.15, 0.095, -0.04],
            size: [0.008],
            label: "P2",
          },
        },
      },
      {
        say: "",
        call: {
          tool: "scene.add_node",
          args: {
            id: "p3",
            kind: "sphere",
            position: [0.18, 0.095, -0.04],
            size: [0.008],
            label: "P3",
          },
        },
      },
      {
        say: "Simulating the HUD.",
        call: { tool: "sim.run", args: { seconds: 10 } },
      },
      {
        say: "Open hand on the scoreboard: release it and save it as an anchor.",
        call: { tool: "gesture.replay", args: { gesture: "open_hand", node: "score" } },
      },
      {
        say: "Deploying to the Pod.",
        call: { tool: "device.deploy", args: { target: "pod", transport: "usb" } },
      },
    ],
  },
];
