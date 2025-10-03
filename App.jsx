import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";

/**
 * 3D Nuclear Fission — Scientific Style (Black Background)
 * - Heavy nucleus pulses, splits into two fragments, neutrons emit
 * - Wavefront rings (sin) visualize energy/probability
 * - Formula card shows helix + spherical trig + E=mc^2
 */

function useSpherePoints(count = 400, radius = 1.0) {
  return useMemo(() => {
    const pts = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = phi * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      pts.push(new THREE.Vector3(x * radius, y * radius, z * radius));
    }
    return pts;
  }, [count, radius]);
}

function Fragment({ baseColor = "#ffffff", start = new THREE.Vector3(), dir = new THREE.Vector3(1,0,0), speed = 1, t0 = 2.0 }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const dt = Math.max(0, t - t0);
    if (!ref.current) return;
    ref.current.position.set(
      start.x + dir.x * speed * dt,
      start.y + dir.y * speed * dt,
      start.z + dir.z * speed * dt
    );
    ref.current.rotation.x += 0.005 + 0.001 * Math.sin(t * 2);
    ref.current.rotation.y += 0.004 + 0.001 * Math.cos(t * 1.7);
  });
  return (
    <mesh ref={ref} castShadow>
      <ellipsoidGeometry args={[0.8, 0.6, 0.6, 32, 32]} />
      <meshStandardMaterial color={baseColor} emissive={new THREE.Color(baseColor)} emissiveIntensity={0.15} roughness={0.4} metalness={0.1} />
    </mesh>
  );
}

function Neutron({ origin = new THREE.Vector3(), theta = 0, phi = 0, speed = 3.0, t0 = 2.0, life = 6.0 }) {
  const dir = useMemo(() => new THREE.Vector3(
    Math.sin(theta) * Math.cos(phi),
    Math.cos(theta),
    Math.sin(theta) * Math.sin(phi)
  ).normalize(), [theta, phi]);

  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const dt = Math.max(0, t - t0);
    const alive = dt < life;
    ref.current.visible = alive;
    if (!alive) return;
    ref.current.position.set(
      origin.x + dir.x * speed * dt,
      origin.y + dir.y * speed * dt,
      origin.z + dir.z * speed * dt
    );
    const s = 0.12 + 0.03 * Math.sin(10 * (dt));
    ref.current.scale.setScalar(s);
  });

  return (
    <mesh ref={ref} castShadow>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.8} roughness={0.2} metalness={0.0} />
    </mesh>
  );
}

function Wavefront({ center = new THREE.Vector3(), t0 = 2.0, speed = 1.2, fade = 1.5, orientation = "xy" }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const dt = Math.max(0, t - t0);
    const R = dt * speed;
    const alpha = Math.max(0, 0.6 * Math.exp(-dt / fade));
    ref.current.scale.set(R, R, R);
    ref.current.material.opacity = alpha * (0.7 + 0.3 * Math.sin(6 * dt));
    ref.current.position.copy(center);
  });
  const rot = orientation === "xz" ? [-Math.PI / 2, 0, 0] : [0, 0, 0];
  return (
    <mesh ref={ref} rotation={rot}>
      <ringGeometry args={[0.98, 1.02, 64]} />
      <meshBasicMaterial color="#88ccff" transparent opacity={0.5} depthWrite={false} />
    </mesh>
  );
}

function HeavyNucleus({ radius = 1.25, tSplit = 2.0 }) {
  const group = useRef();
  const pts = useSpherePoints(420, 1.0);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!group.current) return;
    const pulse = 1.0 + 0.04 * Math.sin(6.0 * t);
    group.current.scale.setScalar(pulse);
    group.current.visible = t < tSplit;
  });
  return (
    <group ref={group}>
      {pts.map((p, i) => (
        <mesh key={i} position={[p.x * radius, p.y * radius, p.z * radius]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#d0e7ff" emissive="#7fb3ff" emissiveIntensity={0.25} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Scene() {
  const tSplit = 2.0;
  const origin = new THREE.Vector3(0, 0, 0);
  const neutronAngles = useMemo(() => {
    const arr = [];
    const rings = 4;
    for (let r = 0; r < rings; r++) {
      const th = (Math.PI / 6) + (r * Math.PI) / 16;
      const nOnRing = 6 + r * 2;
      for (let k = 0; k < nOnRing; k++) {
        const ph = (2 * Math.PI * k) / nOnRing;
        arr.push([th, ph]);
      }
    }
    return arr;
  }, []);

  return (
    <>
      <color attach="background" args={["#000000"]} />
      <ambientLight intensity={0.35} />
      <pointLight position={[6, 6, 6]} intensity={1.2} />
      <pointLight position={[-6, -3, -4]} intensity={0.6} />

      <HeavyNucleus radius={1.25} tSplit={tSplit} />

      <Wavefront center={origin} t0={tSplit} speed={1.6} fade={2.0} orientation="xy" />
      <Wavefront center={origin} t0={tSplit + 0.25} speed={1.4} fade={2.2} orientation="xy" />
      <Wavefront center={origin} t0={tSplit + 0.5} speed={1.2} fade={2.4} orientation="xy" />

      <Fragment baseColor="#ffffff" start={origin} dir={new THREE.Vector3(1, 0.15, 0)} speed={1.1} t0={tSplit} />
      <Fragment baseColor="#ffffff" start={origin} dir={new THREE.Vector3(-1, -0.1, 0)} speed={1.2} t0={tSplit} />

      {neutronAngles.map(([theta, phi], i) => (
        <Neutron key={i} origin={origin} theta={theta} phi={phi} speed={3.0} t0={tSplit + 0.05 * (i % 4)} life={5.5} />
      ))}

      <gridHelper args={[20, 20, "#222", "#111"]} position={[0, -3, 0]} />
      <OrbitControls enablePan enableZoom enableRotate />

      <Html position={[-3.2, 2.6, 0]} transform occlude={false}>
        <div style={{
          color: "#ffffff",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          background: "rgba(0,0,0,0.45)",
          padding: "10px 12px",
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.15)",
          backdropFilter: "blur(2px)",
          whiteSpace: "pre-line",
          fontSize: 12,
        }}>
          {`Parametric Helix & Spherical Trig\n\nHelix: x = r cos t,  y = r sin t,  z = c t\nSpherical: x = R sinθ cosφ,\n           y = R sinθ sinφ,\n           z = R cosθ\n\nEnergy: E = mc²`}
        </div>
      </Html>
    </>
  );
}

export default function NuclearFission3D() {
  return (
    <div style={{ width: "100vw", height: "100vh", background: "#000" }}>
      <Canvas camera={{ position: [4.5, 3.5, 8.5], fov: 48 }} shadows>
        <Scene />
      </Canvas>
    </div>
  );
}
