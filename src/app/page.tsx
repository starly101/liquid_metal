"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import Lenis from "lenis";
import { ShoppingBag, Activity, Zap, Monitor, Palette } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- THE MONEY ASSET: LIQUID METAL SHADER ---
const LiquidMetalShader = ({ mousePos, scrollVelocity, accentColor }: { mousePos: THREE.Vector2, scrollVelocity: number, accentColor: string }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const timeRef = useRef(0);

  useFrame((state, delta) => {
    timeRef.current += delta;
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = timeRef.current;
      materialRef.current.uniforms.uMouse.value = mousePos;
      materialRef.current.uniforms.uScrollSpeed.value = THREE.MathUtils.lerp(
        materialRef.current.uniforms.uScrollSpeed.value,
        scrollVelocity * 0.01,
        0.1
      );
      materialRef.current.uniforms.uAccentColor.value = new THREE.Color(accentColor);
    }

    if (meshRef.current) {
      meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, (mousePos.x - 0.5) * 0.2, 0.05);
      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, (mousePos.y - 0.5) * 0.2, 0.05);
    }
  });

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uScrollSpeed: { value: 0 },
    uAccentColor: { value: new THREE.Color(accentColor) }
  }), []);

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh ref={meshRef} scale={[5, 3, 1]}>
        <planeGeometry args={[1, 1, 256, 256]} />
        <shaderMaterial
          ref={materialRef}
          uniforms={uniforms}
          vertexShader={`
            uniform float uTime;
            uniform vec2 uMouse;
            uniform float uScrollSpeed;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vPosition;

            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }
            float snoise(vec2 v) {
              const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
              vec2 i  = floor(v + dot(v, C.yy));
              vec2 x0 = v - i + dot(i, C.xx);
              vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
              vec4 x12 = x0.xyxy + C.xxzz;
              x12.xy -= i1;
              i = mod289(i);
              vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
              vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
              m = m*m ; m = m*m ;
              vec3 x = 2.0 * fract(p * C.www) - 1.0;
              vec3 h = abs(x) - 0.5;
              vec3 ox = floor(x + 0.5);
              vec3 a0 = x - ox;
              m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
              vec3 g;
              g.x  = a0.x  * x0.x  + h.x  * x0.y;
              g.yz = a0.yz * x12.xz + h.yz * x12.yw;
              return 130.0 * dot(m, g);
            }

            void main() {
              vUv = uv;
              vec3 pos = position;
              float noiseVal = snoise(uv * 2.0 + uTime * 0.1);
              float mouseDist = distance(uv, uMouse);
              float mouseEffect = smoothstep(0.5, 0.0, mouseDist) * 0.4;
              pos.z += (noiseVal * 0.3) + (mouseEffect * (1.0 + uScrollSpeed * 10.0));
              vNormal = normal;
              vPosition = pos;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform vec3 uAccentColor;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vPosition;

            void main() {
              vec3 viewDir = normalize(cameraPosition - vPosition);
              vec3 normal = normalize(vNormal);
              float fresnel = pow(1.0 - dot(viewDir, normal), 3.0);
              vec3 baseColor = mix(vec3(0.05), vec3(0.1), fresnel);
              float spec = pow(max(dot(reflect(-viewDir, normal), vec3(0,0,1)), 0.0), 64.0);
              vec3 finalColor = baseColor + uAccentColor * spec * 2.0 + uAccentColor * fresnel * 0.5;
              gl_FragColor = vec4(finalColor, 1.0);
            }
          `}
          transparent
        />
      </mesh>
    </Float>
  );
};

// --- UI COMPONENTS ---
const Navbar = () => (
  <nav className="fixed top-0 w-full z-50 px-10 py-8 flex justify-between items-center mix-blend-difference">
    <div className="text-2xl font-black tracking-tighter bg-red-500 p-1.5">LIQUID.METAL</div>
    <div className="flex gap-8 text-[10px] uppercase tracking-widest font-bold">
      <a href="#">Asset</a>
      <a href="#">Docs</a>
      <a href="#">License</a>
    </div>
  </nav>
);

const Hero = () => (
  <div className="h-screen flex flex-col justify-center items-center relative pointer-events-none z-10 px-6">
    <h1 className="text-[15vw] font-black leading-none tracking-tighter text-glow">
      BEYOND
    </h1>
    <h2 className="text-[10vw] font-light italic leading-none tracking-tight opacity-50">
      REALITY
    </h2>
  </div>
);

const FeatureCard = ({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) => (
  <motion.div 
    whileHover={{ y: -5 }}
    className="p-6 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-white/30 transition-all"
  >
    <Icon className="w-8 h-8 text-indigo-400 mb-4" />
    <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
    <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
  </motion.div>
);

const ColorPicker = ({ selected, onSelect }: { selected: string, onSelect: (c: string) => void }) => {
  const colors = ["#ff0055", "#00ccff", "#ccff00", "#aa00ff", "#ffffff"];
  return (
    <div className="flex gap-4">
      {colors.map((c) => (
        <button
          key={c}
          onClick={() => onSelect(c)}
          className={cn(
            "w-10 h-10 rounded-full border-2 transition-all",
            selected === c ? "border-white scale-125" : "border-transparent scale-100"
          )}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  );
};

// --- MAIN PAGE ---
export default function Page() {
  const [mousePos, setMousePos] = useState(new THREE.Vector2(0.5, 0.5));
  const [scrollVel, setScrollVel] = useState(0);
  const [accent, setAccent] = useState("#ff0055");

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    let lastScroll = 0;
    function raf(time: number) {
      lenis.raf(time);
      const currentScroll = window.scrollY;
      setScrollVel(Math.abs(currentScroll - lastScroll));
      lastScroll = currentScroll;
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    const handleMouseMove = (e: MouseEvent) => {
      setMousePos(new THREE.Vector2(e.clientX / window.innerWidth, 1.0 - e.clientY / window.innerHeight));
    };
    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      lenis.destroy();
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <main className="relative bg-black text-white">
      <div className="noise-overlay" />
      <Navbar />
      
      <div className="fixed inset-0 z-0">
        <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
          <ambientLight intensity={0.5} />
          <LiquidMetalShader mousePos={mousePos} scrollVelocity={scrollVel} accentColor={accent} />
        </Canvas>
      </div>

      <Hero />

      <section className="relative z-10 py-60 px-6 md:px-20 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-20 items-center">
          <div>
            <h2 className="text-6xl md:text-8xl font-black mb-12 tracking-tighter leading-none">
              ENGINEERED FOR <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                PERFORMANCE
              </span>
            </h2>
            <p className="text-gray-400 text-xl mb-12 leading-relaxed font-light">
              Built on fractal noise algorithms and reactive displacement maps. 
              Designed to perform at 60FPS on modern hardware.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <FeatureCard icon={Zap} title="Highly Optimized" desc="Efficient GLSL shaders." />
              <FeatureCard icon={Activity} title="Scroll Reactive" desc="Binds to scroll velocity." />
              <FeatureCard icon={Monitor} title="Mobile Ready" desc="Auto-scaling resolution." />
              <FeatureCard icon={Palette} title="Dynamic Colors" desc="Real-time hex injection." />
            </div>

            <div className="mt-16 p-10 bg-white/5 backdrop-blur-2xl rounded-[2rem] border border-white/10">
              <h3 className="text-2xl font-bold mb-6">Spectral Shift</h3>
              <ColorPicker selected={accent} onSelect={setAccent} />
            </div>
          </div>

          <div className="relative group">
            <div className="absolute inset-0 bg-indigo-500/20 blur-[100px] opacity-0 group-hover:opacity-100 transition-opacity" />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              className="relative p-12 bg-white/5 backdrop-blur-3xl rounded-[3rem] border border-white/10 shadow-2xl"
            >
              <div className="flex items-center gap-4 mb-8">
                <ShoppingBag className="w-8 h-8 text-indigo-400" />
                <span className="text-3xl font-black uppercase tracking-tighter">Commercial</span>
              </div>
              <p className="text-gray-400 mb-12 text-lg leading-relaxed">
                Unlock the full source code, including custom shader hooks and 
                performance tuning configurations.
              </p>
              <button className="w-full py-6 bg-white text-black rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all transform hover:scale-105">
                Acquire Asset — $49
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 py-20 text-center text-gray-600 border-t border-white/5">
        <p className="font-mono text-xs tracking-widest uppercase">© 2026 Liquid Metal Studio. All Rights Reserved.</p>
      </footer>
    </main>
  );
}
