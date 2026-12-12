import { useEffect, useRef, useState } from "react";

/**
 * Ambient point-cloud dome for the hero. 15,000 points on the lower 80% of a
 * spherical cap (radius 25), sunk 20 units so the rim sits on the horizon, drifting
 * slowly. Decorative only: aria-hidden, no pointer events, paused off-screen and in
 * hidden tabs, one still frame under prefers-reduced-motion, CSS gradient when
 * WebGL is missing. A mask fades the top of the canvas to black behind the copy.
 *
 * Adapted from the AnimatedWebs "Structure Flow" template (credited in the footer).
 */
export function StructureFlow({
  speed = 1,
  pointSize = 0.08,
  opacity = 0.4,
  className = "",
}: {
  /** Multiplier on the base drift (0.0008 rad/frame on Y, 0.0002 on Z). */
  speed?: number;
  /** World-space point size before DPR compensation. */
  pointSize?: number;
  opacity?: number;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    void import("three").then((THREE) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: false,
          alpha: true,
          powerPreference: "low-power",
        });
      } catch {
        setFallback(true);
        return;
      }
      // Linear output keeps the flat r128-era tone without touching global colour management.
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
      camera.position.set(0, 5, 30);

      const COUNT = 15000;
      const RADIUS = 25;
      const positions = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 0.8 + 0.2);
        positions[i * 3] = RADIUS * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = RADIUS * Math.cos(phi) - 20;
        positions[i * 3 + 2] = RADIUS * Math.sin(phi) * Math.sin(theta);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        color: 0xfafaf7,
        size: (pointSize * 2) / dpr,
        sizeAttenuation: true,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cloud = new THREE.Points(geometry, material);
      scene.add(cloud);

      const resize = () => {
        const { width, height } = host.getBoundingClientRect();
        if (width === 0 || height === 0) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let visible = true;
      let raf = 0;
      const tick = () => {
        raf = 0;
        if (!visible || document.hidden) return;
        cloud.rotation.y += 0.0008 * speed;
        cloud.rotation.z += 0.0002 * speed;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      const start = () => {
        if (!reduced && !raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
      };
      const io = new IntersectionObserver(([entry]) => {
        visible = entry?.isIntersecting ?? true;
        start();
      });
      io.observe(host);
      const onVisibility = () => start();
      document.addEventListener("visibilitychange", onVisibility);
      start();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [speed, pointSize, opacity]);

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Two faint washes: gold low-left, blue low-right. Never mixed in one gradient. */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_45%_at_25%_85%,color-mix(in_oklab,var(--color-gold-deep)_14%,transparent),transparent)]" />
      <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_78%_80%,color-mix(in_oklab,var(--color-blue-deep)_18%,transparent),transparent)]" />
      {fallback ? (
        <div className="absolute inset-x-0 bottom-0 h-[60%] bg-[radial-gradient(120%_100%_at_50%_120%,color-mix(in_oklab,var(--color-mist)_10%,transparent),transparent_70%)]" />
      ) : (
        <div
          ref={hostRef}
          className="absolute inset-x-0 top-[28%] bottom-0 [mask-image:linear-gradient(to_bottom,transparent_20%,#000_50%,#000_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_20%,#000_50%,#000_100%)]"
        />
      )}
    </div>
  );
}
