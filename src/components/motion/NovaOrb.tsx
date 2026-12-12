import { useEffect, useRef, useState } from "react";

const VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
varying vec3 vNormal;
varying vec3 vView;

// 3D simplex noise (Ashima Arts / Ian McEwan, MIT).
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}

void main(){
  float n = snoise(normal * 1.6 + vec3(uTime * 0.25));
  vec3 displaced = position + normal * n * uAmp;
  vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
varying vec3 vNormal;
varying vec3 vView;

void main(){
  float facing = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
  float fres = pow(1.0 - facing, 2.2);
  // Fresnel-weighted mix across Nova's three blues.
  vec3 base = mix(mix(uC, uB, 0.7), uB, smoothstep(0.0, 0.55, fres));
  base = mix(base, uA, smoothstep(0.45, 1.0, fres));
  // Thin-film term: a soft cosine palette driven by view angle and time,
  // kept cool (blue/white) so the orb never reads as gold.
  float film = 0.5 + 0.5 * cos(6.2831 * (fres * 1.4 + uTime * 0.03) + vec3(0.0, 0.6, 1.2)).x;
  vec3 sheen = mix(vec3(0.55, 0.68, 1.0), vec3(0.98, 0.98, 0.97), film);
  vec3 col = base + sheen * fres * 0.45;
  // Soft key light from the upper left so the orb reads as a volume.
  float key = clamp(dot(normalize(vNormal), normalize(vec3(-0.5, 0.6, 0.6))), 0.0, 1.0);
  col *= 0.7 + 0.35 * key + 0.3 * fres;
  col += vec3(0.85, 0.9, 1.0) * pow(key, 12.0) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Nova's orb: an icosahedron (detail 64) with simplex-noise displacement and a
 * fresnel/thin-film blue shader. Breathes on a 4 s sine and turns toward the
 * pointer. Pauses off-screen, still under reduced motion, CSS orb without WebGL.
 *
 * Adapted from the AnimatedWebs "Iridescent Voice Orb" template (credited in the footer).
 */
export function NovaOrb({ className = "" }: { className?: string }) {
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
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        setFallback(true);
        return;
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
      camera.position.set(0, 0, 4.2);

      const geometry = new THREE.IcosahedronGeometry(1, 64);
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: {
          uTime: { value: 0 },
          uAmp: { value: reduced ? 0 : 0.08 },
          uA: { value: new THREE.Color("#8FB0FF") },
          uB: { value: new THREE.Color("#5B8CFF") },
          uC: { value: new THREE.Color("#1B45C9") },
        },
      });
      const orb = new THREE.Mesh(geometry, material);
      scene.add(orb);

      const resize = () => {
        const { width, height } = host.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const target = { x: 0, y: 0 };
      const onPointer = (event: PointerEvent) => {
        target.y = (event.clientX / window.innerWidth - 0.5) * 0.8;
        target.x = (event.clientY / window.innerHeight - 0.5) * 0.5;
      };
      if (!reduced) window.addEventListener("pointermove", onPointer, { passive: true });

      const clock = new THREE.Clock();
      let visible = true;
      let raf = 0;
      const tick = () => {
        raf = 0;
        if (!visible || document.hidden) return;
        const t = clock.getElapsedTime();
        material.uniforms["uTime"]!.value = t;
        orb.scale.setScalar(1 + 0.02 + 0.02 * Math.sin((t / 4) * Math.PI * 2));
        orb.rotation.x += (target.x - orb.rotation.x) * 0.06;
        orb.rotation.y += (target.y - orb.rotation.y) * 0.06;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      const start = () => {
        if (!reduced && !raf && visible && !document.hidden) {
          clock.getDelta();
          raf = requestAnimationFrame(tick);
        }
      };
      const io = new IntersectionObserver(([entry]) => {
        visible = entry?.isIntersecting ?? true;
        start();
      });
      io.observe(host);
      document.addEventListener("visibilitychange", start);
      start();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", start);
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
  }, []);

  return (
    <div aria-hidden className={`relative ${className}`}>
      <div className="absolute inset-[-25%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-blue)_30%,transparent),transparent)] blur-2xl" />
      {fallback ? (
        <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#D9E3FF,#5B8CFF_45%,#1B45C9_80%)]" />
      ) : (
        <div ref={hostRef} className="absolute inset-0" />
      )}
    </div>
  );
}
