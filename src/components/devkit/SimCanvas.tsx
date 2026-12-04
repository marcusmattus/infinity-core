import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Edges, Grid, Html, Line, OrbitControls } from "@react-three/drei";
import { DoubleSide, MathUtils, type Group } from "three";
import { Pod, StudioEnvironment } from "@/components/pod/PodCanvas";
import type { SceneNode, SimState } from "@/lib/devkit/sim";

const BLUE_LIGHT = "#5B8CFF";
const GOLD = "#E8B84A";

/** Eases each node toward its target so gestures read as motion. */
function NodeMesh({ node, selected }: { node: SceneNode; selected: boolean }) {
  const group = useRef<Group | null>(null);
  const first = useRef(true);
  const scale =
    node.kind === "model" ? node.size[0] : node.kind === "sphere" ? node.size[0] / 0.03 : 1;

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const k = first.current ? 1 : 1 - Math.exp(-delta * 6);
    first.current = false;
    g.position.x = MathUtils.lerp(g.position.x, node.position[0], k);
    g.position.y = MathUtils.lerp(g.position.y, node.position[1], k);
    g.position.z = MathUtils.lerp(g.position.z, node.position[2], k);
    g.rotation.y = MathUtils.lerp(g.rotation.y, node.rotationY, k);
    const s = MathUtils.lerp(g.scale.x, scale, k);
    g.scale.setScalar(s);
  });

  const edge = selected ? BLUE_LIGHT : (node.emissive ?? "#3A3A42");
  const material = (
    <meshStandardMaterial
      color={node.color}
      emissive={node.emissive ?? "#000000"}
      emissiveIntensity={node.emissive ? 0.18 : 0}
      transparent={node.opacity < 1}
      opacity={node.opacity}
      metalness={0.2}
      roughness={0.5}
      side={DoubleSide}
    />
  );

  return (
    <group ref={group}>
      {node.kind === "panel" && (
        <mesh>
          <boxGeometry args={[node.size[0], node.size[1], 0.003]} />
          {material}
          <Edges color={edge} />
        </mesh>
      )}
      {node.kind === "box" && (
        <mesh position={[0, node.size[1] / 2, 0]}>
          <boxGeometry args={node.size} />
          {material}
          <Edges color={edge} />
        </mesh>
      )}
      {node.kind === "sphere" && (
        <mesh>
          <sphereGeometry args={[0.03, 32, 16]} />
          {material}
        </mesh>
      )}
      {node.kind === "model" && (
        <Suspense fallback={null}>
          <Pod finish="void" />
        </Suspense>
      )}
      <Html
        center
        position={[
          0,
          node.kind === "panel" ? 0 : node.kind === "box" ? node.size[1] + 0.02 : 0.05,
          0.004,
        ]}
        zIndexRange={[20, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span
          className={`whitespace-nowrap rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] ${selected ? "bg-blue-deep text-white" : "bg-void/80 text-mist"}`}
        >
          {node.label}
        </span>
      </Html>
    </group>
  );
}

function AnchorMark({ node }: { node: SceneNode }) {
  const [x, y, z] = node.position;
  return (
    <group>
      <mesh position={[x, 0.0006, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.012, 0.016, 40]} />
        <meshBasicMaterial color={GOLD} />
      </mesh>
      {y > 0.02 && (
        <Line
          points={[
            [x, 0.001, z],
            [x, y - (node.kind === "panel" ? node.size[1] / 2 : 0), z],
          ]}
          color={GOLD}
          lineWidth={1}
          dashed
          dashSize={0.006}
          gapSize={0.004}
        />
      )}
    </group>
  );
}

/** The simulator viewport: a desk, the Pod, its projection volume and the scene graph. */
export default function SimCanvas({
  state,
  onCanvas,
}: {
  state: SimState;
  onCanvas: (canvas: HTMLCanvasElement) => void;
}) {
  return (
    <Canvas
      camera={{ position: [0.02, 0.3, 0.52], fov: 34, near: 0.01, far: 10 }}
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => onCanvas(gl.domElement)}
    >
      <color attach="background" args={["#09090B"]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[0.4, 0.9, 0.6]} intensity={1.1} />
      <Suspense fallback={null}>
        <StudioEnvironment />
        <Pod finish="void" />
        <ContactShadows position={[0, 0.0002, 0]} opacity={0.5} scale={1.2} blur={2.4} far={0.4} />
      </Suspense>

      <Grid
        args={[1.2, 0.6]}
        cellSize={0.02}
        cellThickness={0.5}
        cellColor="#26262C"
        sectionSize={0.1}
        sectionThickness={0.8}
        sectionColor="#33333B"
        fadeDistance={1.6}
        fadeStrength={1.5}
        infiniteGrid={false}
      />

      {/* Where the Pod can place content: a soft cone above it. */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.28, 0.03, 0.29, 48, 1, true]} />
        <meshBasicMaterial
          color={BLUE_LIGHT}
          transparent
          opacity={0.035}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {state.nodes.map((node) => (
        <NodeMesh key={node.id} node={node} selected={state.selected === node.id} />
      ))}
      {state.nodes
        .filter((node) => node.anchor)
        .map((node) => (
          <AnchorMark key={`a-${node.id}`} node={node} />
        ))}

      <OrbitControls
        enablePan={false}
        minDistance={0.3}
        maxDistance={0.9}
        minPolarAngle={Math.PI * 0.15}
        maxPolarAngle={Math.PI * 0.47}
        target={[0, 0.09, 0]}
      />
    </Canvas>
  );
}
