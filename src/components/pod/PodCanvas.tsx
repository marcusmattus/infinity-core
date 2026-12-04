import { Suspense, useEffect, useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, useGLTF } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  PMREMGenerator,
  Box3,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { FINISH_SPEC, type Finish } from "./finishes";

/**
 * Soft studio reflections generated on the GPU, the same way the HoloDock
 * stage does it, so nothing is fetched from a CDN.
 */
export function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const generator = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      target.dispose();
      room.dispose();
      generator.dispose();
    };
  }, [gl, scene]);
  return null;
}

export const POD_GLB = "/models/holodock-pod.glb";

/** Warm the model once the viewer is near; called from outside the canvas. */
export function preloadPod() {
  useGLTF.preload(POD_GLB);
}

function recolour(root: Object3D, finish: Finish) {
  const spec = FINISH_SPEC[finish];
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const swap = (material: Material) => {
      if (!(material instanceof MeshStandardMaterial)) return material;
      const name = material.name;
      if (name === "Anodised Void") {
        const next = material.clone();
        next.color = new Color(spec.body);
        next.metalness = 1;
        next.roughness = spec.roughness;
        return next;
      }
      if (name === "Light guide") {
        const next = material.clone();
        next.emissive = new Color(spec.infinity);
        next.emissiveIntensity = 1.4;
        return next;
      }
      if (name === "Halo") {
        const next = material.clone();
        next.emissive = new Color(spec.ring);
        next.emissiveIntensity = 1.4;
        return next;
      }
      return material;
    };
    node.material = Array.isArray(node.material) ? node.material.map(swap) : swap(node.material);
  });
}

export function Pod({ finish }: { finish: Finish }) {
  const { scene } = useGLTF(POD_GLB);
  // Clone the scene (and so its materials) per finish: the cached original
  // stays untouched for the next swap.
  const object = useMemo(() => {
    const copy = scene.clone(true);
    recolour(copy, finish);
    // Whatever units the GLB was exported in, show it as a 60 mm pod sitting
    // on the floor plane at the origin.
    const box = new Box3().setFromObject(copy);
    const size = box.getSize(new Vector3());
    const scale = 0.06 / Math.max(size.x, size.z, 1e-6);
    const centre = box.getCenter(new Vector3());
    copy.position.set(-centre.x, -box.min.y, -centre.z);
    const holder = new Group();
    holder.add(copy);
    holder.scale.setScalar(scale);
    return holder;
  }, [scene, finish]);
  return <primitive object={object} />;
}

export default function PodCanvas({ finish }: { finish: Finish }) {
  return (
    <Canvas
      camera={{ position: [0.105, 0.075, 0.12], fov: 32, near: 0.005, far: 10 }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[0.4, 0.8, 0.5]} intensity={1.1} />
      <Suspense fallback={null}>
        <StudioEnvironment />
        <Pod finish={finish} />
        <ContactShadows
          position={[0, -0.0005, 0]}
          opacity={0.55}
          scale={0.4}
          blur={2.4}
          far={0.2}
        />
      </Suspense>
      <OrbitControls
        enablePan={false}
        enableZoom
        minDistance={0.14}
        maxDistance={0.32}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.48}
        target={[0, 0.012, 0]}
      />
    </Canvas>
  );
}
