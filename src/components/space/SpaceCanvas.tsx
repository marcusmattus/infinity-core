import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Grid, Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pod, StudioEnvironment } from "@/components/pod/PodCanvas";
import { FINISH_SPEC, type Finish } from "@/components/pod/finishes";
import { drawWindow, type WindowId } from "./windows";
import type { Focus, FocusRef } from "./focus";

export type SpaceDevice = "dock" | "pod" | "both";

export type SpaceProps = {
  device: SpaceDevice;
  windows: WindowId[];
  focus: FocusRef;
  owner?: string;
  finish?: Finish;
  reducedMotion?: boolean;
  active?: boolean;
  /** Push the scene right of centre, to leave room for text on the left. */
  shift?: boolean;
};

const GOLD = new THREE.Color("#E8B84A");
const GOLD_LIGHT = new THREE.Color("#F6D98B");
const BLUE = new THREE.Color("#2F6BFF");
const BLUE_LIGHT = new THREE.Color("#5B8CFF");

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number) => t * t * (3 - 2 * t);
/** A 0–1 ramp for one stage of the boot sequence. */
const stage = (t: number, from: number, to: number) => smooth(clamp01((t - from) / (to - from)));

/** Camera position and look-at target per focus, for a wide screen. */
const SHOTS: Record<Focus, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [6.2, 4.3, 8.6], target: [0, 2, 0] },
  device: { pos: [2.9, 1.7, 4.0], target: [0, 0.6, 0] },
  depth: { pos: [0.6, 9.5, 6.4], target: [0, 0, 0] },
  anchors: { pos: [-6.4, 2.4, 5.2], target: [0, 0.6, 0] },
  windows: { pos: [0, 3, 8], target: [0, 2.6, -0.8] },
  agent: { pos: [0.9, 3.5, 2.6], target: [0, 3.5, -2.6] },
};

/** How strongly each layer shows under each focus. */
const EMPHASIS: Record<
  Focus,
  { depth: number; anchors: number; windows: number; beam: number; core: number }
> = {
  overview: { depth: 0.55, anchors: 0.8, windows: 1, beam: 1, core: 1 },
  device: { depth: 0.25, anchors: 0.3, windows: 0.35, beam: 1, core: 0.5 },
  depth: { depth: 1, anchors: 0.35, windows: 0.25, beam: 0.45, core: 0.15 },
  anchors: { depth: 0.45, anchors: 1, windows: 0.55, beam: 0.6, core: 0.6 },
  windows: { depth: 0.35, anchors: 0.6, windows: 1, beam: 0.8, core: 0.8 },
  agent: { depth: 0.3, anchors: 0.4, windows: 0.7, beam: 0.9, core: 0.35 },
};

type Shared = {
  boot: number;
  focus: Focus;
  emphasis: { depth: number; anchors: number; windows: number; beam: number; core: number };
};

/* ------------------------------------------------------------------ camera */

function Rig({
  focus,
  pointer,
  reducedMotion,
  wide,
  shift,
}: {
  focus: FocusRef;
  pointer: MutableRefObject<[number, number]>;
  reducedMotion: boolean;
  wide: boolean;
  shift: boolean;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    if (shift && aspect > 1.15) {
      camera.setViewOffset(size.width, size.height, -size.width * 0.2, 0, size.width, size.height);
    } else {
      camera.clearViewOffset();
    }
  }, [camera, size, shift]);
  const target = useRef(new THREE.Vector3(...SHOTS.overview.target));
  const goal = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const shot = SHOTS[focus.current];
    camera.position.set(...shot.pos);
    target.current.set(...shot.target);
    camera.lookAt(target.current);
  }, [camera, focus]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const shot = SHOTS[focus.current];
    // Narrow screens pull back so the windows stay in frame.
    const aspect = size.width / Math.max(size.height, 1);
    const pull = aspect < 1 ? 1.75 : aspect < 1.4 ? 1.25 : 1;
    const widen = wide ? 1.08 : 1;
    goal.set(
      shot.pos[0] * pull * widen,
      shot.pos[1] * (pull > 1 ? 1.15 : 1),
      shot.pos[2] * pull * widen,
    );
    look.set(...shot.target);

    if (!reducedMotion) {
      const t = state.clock.elapsedTime;
      // A slow drift so the space never sits still, plus a little parallax.
      const drift = new THREE.Vector3(
        Math.sin(t * 0.07) * 0.9,
        Math.sin(t * 0.11) * 0.25,
        Math.cos(t * 0.07) * 0.6,
      );
      goal.add(drift);
      goal.x += pointer.current[0] * 0.8;
      goal.y += pointer.current[1] * 0.45;
    }

    const lambda = reducedMotion ? 10 : 1.6;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.z, lambda, dt);
    target.current.x = THREE.MathUtils.damp(target.current.x, look.x, lambda, dt);
    target.current.y = THREE.MathUtils.damp(target.current.y, look.y, lambda, dt);
    target.current.z = THREE.MathUtils.damp(target.current.z, look.z, lambda, dt);
    camera.lookAt(target.current);
  });

  return null;
}

/* ----------------------------------------------------------------- devices */

/** The HoloDock: a machined slab with the projection aperture on top. */
function Dock({
  shared,
  position,
}: {
  shared: MutableRefObject<Shared>;
  position: [number, number, number];
}) {
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const mark = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    const on = stage(shared.current.boot, 0, 0.16);
    const pulse = 0.85 + Math.sin(state.clock.elapsedTime * 2.2) * 0.15;
    if (ring.current) ring.current.opacity = on * pulse;
    if (mark.current) mark.current.opacity = on * 0.9;
  });

  return (
    <group position={position}>
      <RoundedBox
        args={[1.7, 0.3, 1.7]}
        radius={0.09}
        smoothness={4}
        position={[0, 0.15, 0]}
        castShadow
      >
        <meshStandardMaterial color="#16161A" metalness={0.9} roughness={0.38} />
      </RoundedBox>
      {/* Glass top. */}
      <mesh position={[0, 0.302, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshStandardMaterial color="#0B0B0E" metalness={0.2} roughness={0.08} />
      </mesh>
      {/* Aperture ring. */}
      <mesh position={[0, 0.306, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.36, 64]} />
        <meshBasicMaterial
          ref={ring}
          color={BLUE_LIGHT}
          transparent
          opacity={0}
          toneMapped={false}
        />
      </mesh>
      {/* Status light along the front edge. */}
      <mesh position={[0, 0.15, 0.852]}>
        <planeGeometry args={[0.36, 0.02]} />
        <meshBasicMaterial ref={mark} color={GOLD} transparent opacity={0} toneMapped={false} />
      </mesh>
      {/* Paired phone, lying beside the dock on its cable. */}
      <group position={[1.55, 0.04, 0.55]} rotation={[0, -0.35, 0]}>
        <RoundedBox args={[0.62, 0.07, 1.28]} radius={0.06} smoothness={3}>
          <meshStandardMaterial color="#111114" metalness={0.8} roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0.037, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.54, 1.18]} />
          <meshBasicMaterial color="#10224F" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** The Pod, from its own model, scaled up to sit in the same room as the dock. */
function PodDevice({ position, finish }: { position: [number, number, number]; finish: Finish }) {
  const spec = FINISH_SPEC[finish];
  return (
    <group position={position}>
      <Suspense
        fallback={
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.55, 0.6, 0.32, 48]} />
            <meshStandardMaterial color={spec.body} metalness={0.9} roughness={0.4} />
          </mesh>
        }
      >
        {/* The model is a 60 mm pod; 20× puts it beside a 1.7-unit dock. */}
        <group scale={20}>
          <Pod finish={finish} />
        </group>
      </Suspense>
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.66, 0.72, 64]} />
        <meshBasicMaterial color={spec.ring} transparent opacity={0.55} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------- beam */

const BEAM_HEIGHT = 2.3;

/** The projection volume and the data rising through it. */
function Beam({
  shared,
  origin,
  lean = 0,
  reducedMotion,
}: {
  shared: MutableRefObject<Shared>;
  origin: [number, number, number];
  lean?: number;
  reducedMotion: boolean;
}) {
  const cone = useRef<THREE.MeshBasicMaterial>(null);
  const edge = useRef<THREE.MeshBasicMaterial>(null);
  const points = useRef<THREE.Points>(null);
  const count = 420;

  const { geometry, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      seeds[i * 3] = Math.random();
      seeds[i * 3 + 1] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 2] = 0.25 + Math.random() * 0.75;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geometry, seeds };
  }, []);

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: BLUE_LIGHT,
        size: 0.035,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  useFrame((state) => {
    const { boot, emphasis } = shared.current;
    const up = stage(boot, 0.12, 0.34) * emphasis.beam;
    const t = state.clock.elapsedTime;
    const flicker = reducedMotion ? 1 : 0.88 + Math.sin(t * 1.7) * 0.07 + Math.sin(t * 5.3) * 0.05;
    if (cone.current) cone.current.opacity = 0.13 * up * flicker;
    if (edge.current) edge.current.opacity = 0.22 * up;
    material.opacity = 0.85 * up;

    const attr = geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i += 1) {
      const speed = seeds[i * 3 + 2]!;
      const h = reducedMotion ? seeds[i * 3]! : (seeds[i * 3]! + t * 0.12 * speed) % 1;
      const angle = seeds[i * 3 + 1]! + t * 0.25 * (reducedMotion ? 0 : 1);
      const radius = 0.12 + h * 1.35 * speed;
      arr[i * 3] = Math.cos(angle) * radius + lean * h;
      arr[i * 3 + 1] = 0.32 + h * BEAM_HEIGHT;
      arr[i * 3 + 2] = Math.sin(angle) * radius;
    }
    attr.needsUpdate = true;
  });

  const tilt = Math.atan2(lean, BEAM_HEIGHT);

  return (
    <group position={origin}>
      <group position={[lean / 2, 0.32 + BEAM_HEIGHT / 2, 0]} rotation={[0, 0, -tilt]}>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.45, BEAM_HEIGHT, 64, 1, true]} />
          <meshBasicMaterial
            ref={cone}
            color={BLUE}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.45, BEAM_HEIGHT, 16, 1, true]} />
          <meshBasicMaterial
            ref={edge}
            color={BLUE_LIGHT}
            wireframe
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </group>
      <points ref={points} geometry={geometry} material={material} />
    </group>
  );
}

/* -------------------------------------------------------------------- core */

/** The workload the session is running: a slowly turning wireframe form. */
function Core({
  shared,
  position,
  reducedMotion,
}: {
  shared: MutableRefObject<Shared>;
  position: [number, number, number];
  reducedMotion: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const shell = useRef<THREE.MeshBasicMaterial>(null);
  const inner = useRef<THREE.MeshBasicMaterial>(null);
  const rings = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const { boot, emphasis } = shared.current;
    const up = stage(boot, 0.3, 0.5) * emphasis.core;
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.scale.setScalar(0.4 + up * 0.6);
      if (!reducedMotion) {
        group.current.rotation.y += delta * 0.3;
        group.current.position.y = position[1] + Math.sin(t * 0.8) * 0.06;
      }
    }
    const pulse = reducedMotion ? 1 : 0.8 + Math.sin(t * 2.1) * 0.2;
    if (shell.current) shell.current.opacity = 0.55 * up * pulse;
    if (inner.current) inner.current.opacity = 0.35 * up;
    rings.current?.children.forEach((ring, i) => {
      const m = (ring as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.opacity = 0.6 * up;
      if (!reducedMotion) ring.rotation.z += delta * (0.25 + i * 0.15);
    });
  });

  return (
    <group ref={group} position={position}>
      <mesh>
        <icosahedronGeometry args={[0.52, 1]} />
        <meshBasicMaterial
          ref={shell}
          color={BLUE_LIGHT}
          wireframe
          transparent
          opacity={0}
          toneMapped={false}
        />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.28, 0]} />
        <meshBasicMaterial
          ref={inner}
          color={GOLD_LIGHT}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={rings}>
        {[0.78, 0.96].map((r, i) => (
          <mesh key={r} rotation={[Math.PI / 2 + i * 0.35, 0, i * 0.5]}>
            <torusGeometry args={[r, 0.008, 8, 96]} />
            <meshBasicMaterial color={GOLD} transparent opacity={0} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------- windows */

type Placement = { id: WindowId; pos: THREE.Vector3; yaw: number; foot: THREE.Vector3 };

/** Lay the windows on an arc behind and around the device, facing the viewer. */
function layout(input: WindowId[], radius: number): Placement[] {
  // Nova takes the centre of the arc, raised above the rest.
  const rest = input.filter((id) => id !== "nova");
  const ids = input.includes("nova")
    ? [
        ...rest.slice(0, Math.ceil(rest.length / 2)),
        "nova" as const,
        ...rest.slice(Math.ceil(rest.length / 2)),
      ]
    : rest;
  const n = ids.length;
  const span = Math.min(Math.PI * 0.95, 0.5 + n * 0.32);
  let side = 0;
  return ids.map((id, i) => {
    const a = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1);
    const isNova = id === "nova";
    const row = !isNova && n > 6 && side++ % 2 === 1 ? 0.95 : 0;
    const x = Math.sin(a) * radius;
    const z = -Math.cos(a) * radius + 0.6;
    const y = isNova ? 3.75 : 2.1 + row;
    return {
      id,
      pos: new THREE.Vector3(x, y, z),
      yaw: -a,
      foot: new THREE.Vector3(x * 0.82, 0.01, z * 0.82),
    };
  });
}

function SpaceWindow({
  placement,
  index,
  owner,
  shared,
  reducedMotion,
  origin,
}: {
  placement: Placement;
  index: number;
  owner: string;
  shared: MutableRefObject<Shared>;
  reducedMotion: boolean;
  origin: THREE.Vector3;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const tether = useRef<{ material: THREE.Material } | null>(null);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    drawWindow(canvas, placement.id, owner);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [placement.id, owner]);

  // Redraw once the brand fonts are in, so the first frame is not the fallback.
  useEffect(() => {
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (cancelled) return;
      drawWindow(texture.image as HTMLCanvasElement, placement.id, owner);
      texture.needsUpdate = true;
    });
    return () => {
      cancelled = true;
    };
  }, [texture, placement.id, owner]);

  useEffect(() => () => texture.dispose(), [texture]);

  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    [texture],
  );

  const tetherPoints = useMemo(
    () => [origin.clone().setY(0.6), placement.pos.clone().setY(placement.pos.y - 0.62)],
    [origin, placement.pos],
  );

  useFrame((state) => {
    const { boot, emphasis, focus } = shared.current;
    const delay = 0.5 + index * 0.06;
    const up = stage(boot, delay, delay + 0.2);
    const isNova = placement.id === "nova";
    const lift = focus === "agent" && isNova ? 1.18 : 1;
    const dim = focus === "agent" && !isNova ? 0.45 : 1;
    material.opacity = 0.94 * up * emphasis.windows * dim;
    if (mesh.current) {
      const t = state.clock.elapsedTime;
      const bob = reducedMotion ? 0 : Math.sin(t * 0.7 + index * 1.3) * 0.05;
      mesh.current.position.set(
        placement.pos.x,
        placement.pos.y + bob + (1 - up) * -0.4,
        placement.pos.z,
      );
      const s = THREE.MathUtils.damp(mesh.current.scale.x, (0.85 + up * 0.15) * lift, 3, 1 / 60);
      mesh.current.scale.setScalar(s);
    }
    if (tether.current) {
      const m = tether.current.material as THREE.Material & { opacity: number };
      m.opacity = 0.28 * up * emphasis.windows * dim;
    }
  });

  return (
    <group>
      <mesh ref={mesh} material={material} rotation={[0, placement.yaw, 0]}>
        <planeGeometry args={[1.92, 1.2]} />
      </mesh>
      <Line
        ref={tether as never}
        points={tetherPoints}
        color="#5B8CFF"
        lineWidth={1}
        transparent
        opacity={0}
        dashed
        dashSize={0.06}
        gapSize={0.05}
      />
    </group>
  );
}

/* ------------------------------------------------------------ floor layers */

function DepthField({
  shared,
  reducedMotion,
}: {
  shared: MutableRefObject<Shared>;
  reducedMotion: boolean;
}) {
  const scan = useRef<THREE.Mesh>(null);
  const scanMat = useRef<THREE.MeshBasicMaterial>(null);

  const { geometry, material } = useMemo(() => {
    const count = 2600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = 1 + Math.sqrt(Math.random()) * 8.5;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.012;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: BLUE_LIGHT,
      size: 0.055,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    });
    return { geometry, material };
  }, []);

  useFrame((state) => {
    const { boot, emphasis } = shared.current;
    const up = stage(boot, 0.22, 0.42);
    const t = state.clock.elapsedTime;
    material.opacity = 0.95 * up * emphasis.depth;
    if (scan.current && scanMat.current) {
      const phase = reducedMotion ? 0.6 : (t * 0.16) % 1;
      scan.current.scale.setScalar(0.5 + phase * 9);
      scanMat.current.opacity = (1 - phase) * 0.55 * up * emphasis.depth;
    }
  });

  return (
    <group>
      <points geometry={geometry} material={material} />
      <mesh ref={scan} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.97, 1, 96]} />
        <meshBasicMaterial
          ref={scanMat}
          color={BLUE_LIGHT}
          transparent
          opacity={0}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Anchors({
  placements,
  shared,
  reducedMotion,
}: {
  placements: Placement[];
  shared: MutableRefObject<Shared>;
  reducedMotion: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: GOLD,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );

  useFrame((state) => {
    const { boot, emphasis } = shared.current;
    material.opacity = 0.85 * stage(boot, 0.36, 0.56) * emphasis.anchors;
    const t = state.clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const gem = child.children[1];
      if (gem && !reducedMotion) {
        gem.position.y = 0.22 + Math.sin(t * 1.6 + i) * 0.04;
        gem.rotation.y += 0.01;
      }
    });
  });

  return (
    <group ref={group}>
      {placements.map((p) => (
        <group key={p.id} position={p.foot}>
          <mesh material={material} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.16, 0.21, 40]} />
          </mesh>
          <mesh material={material} position={[0, 0.22, 0]}>
            <octahedronGeometry args={[0.08, 0]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------- scene */

function Scene({
  device,
  windows,
  focus,
  owner = "",
  finish = "void",
  reducedMotion = false,
  shift = false,
}: SpaceProps) {
  const shared = useRef<Shared>({
    boot: reducedMotion ? 1 : 0,
    focus: focus.current,
    emphasis: EMPHASIS.overview,
  });
  const emphasis = useRef({ ...EMPHASIS.overview });
  const pointer = useRef<[number, number]>([0, 0]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current = [
        (e.clientX / window.innerWidth) * 2 - 1,
        -((e.clientY / window.innerHeight) * 2 - 1),
      ];
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const s = shared.current;
    s.boot = Math.min(1, s.boot + dt / 4.2);
    s.focus = focus.current;
    const goal = EMPHASIS[s.focus];
    const e = emphasis.current;
    e.depth = THREE.MathUtils.damp(e.depth, goal.depth, 3, dt);
    e.anchors = THREE.MathUtils.damp(e.anchors, goal.anchors, 3, dt);
    e.windows = THREE.MathUtils.damp(e.windows, goal.windows, 3, dt);
    e.beam = THREE.MathUtils.damp(e.beam, goal.beam, 3, dt);
    e.core = THREE.MathUtils.damp(e.core, goal.core, 3, dt);
    s.emphasis = e;
  });

  const both = device === "both";
  const dockAt: [number, number, number] = both ? [-2.3, 0, 0.6] : [0, 0, 0];
  const podAt: [number, number, number] = both ? [2.3, 0, 0.6] : [0, 0, 0];
  const placements = useMemo(() => layout(windows, both ? 4.6 : 3.7), [windows, both]);
  const centre = useMemo(() => new THREE.Vector3(0, 0, both ? 0.6 : 0), [both]);

  return (
    <>
      <color attach="background" args={["#09090B"]} />
      <fog attach="fog" args={["#09090B", 10, 26]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[4, 8, 5]} intensity={1.1} />
      <pointLight position={[0, 2.2, 0]} intensity={6} distance={7} color={BLUE_LIGHT} />
      <StudioEnvironment />

      <Rig
        focus={focus}
        pointer={pointer}
        reducedMotion={reducedMotion}
        wide={both}
        shift={shift}
      />

      <Grid
        position={[0, 0, 0]}
        args={[40, 40]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#18181D"
        sectionSize={2.5}
        sectionThickness={1}
        sectionColor="#1B45C9"
        fadeDistance={22}
        fadeStrength={1.6}
        infiniteGrid
      />

      <DepthField shared={shared} reducedMotion={reducedMotion} />
      <Anchors placements={placements} shared={shared} reducedMotion={reducedMotion} />

      {(device === "dock" || both) && (
        <>
          <Dock shared={shared} position={dockAt} />
          <Beam
            shared={shared}
            origin={dockAt}
            lean={both ? 1.4 : 0}
            reducedMotion={reducedMotion}
          />
        </>
      )}
      {(device === "pod" || both) && (
        <>
          <PodDevice position={podAt} finish={finish} />
          <Beam
            shared={shared}
            origin={podAt}
            lean={both ? -1.4 : 0}
            reducedMotion={reducedMotion}
          />
        </>
      )}

      <Core shared={shared} position={[0, 2.75, both ? 0.6 : 0]} reducedMotion={reducedMotion} />

      {placements.map((p, i) => (
        <SpaceWindow
          key={`${p.id}-${owner}`}
          placement={p}
          index={i}
          owner={owner}
          shared={shared}
          reducedMotion={reducedMotion}
          origin={centre}
        />
      ))}
    </>
  );
}

export default function SpaceCanvas(props: SpaceProps) {
  return (
    <Canvas
      camera={{ position: SHOTS.overview.pos, fov: 38, near: 0.05, far: 80 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      frameloop={props.active === false ? "never" : "always"}
    >
      <Scene {...props} />
    </Canvas>
  );
}
