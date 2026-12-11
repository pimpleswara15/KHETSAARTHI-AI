import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

function SurplusFieldRows({
  effectiveAvailable,
  expectedDemand,
  potentialSurplus,
  committed,
  riskLevel,
}) {
  const totalShown = Math.max(1, effectiveAvailable + committed);
  const committedRatio = committed / totalShown;
  const demandCoveredQty = Math.min(effectiveAvailable, expectedDemand);
  const coveredRatio = demandCoveredQty / totalShown;

  // 24 deterministic plant positions across 4 rows x 6 columns
  const plants = useMemo(() => {
    const list = [];
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        const indexRatio = (r * 6 + c) / 24;
        let zone = 'covered';
        if (indexRatio < committedRatio) zone = 'committed';
        else if (indexRatio < committedRatio + coveredRatio) zone = 'covered';
        else zone = potentialSurplus > 0 ? 'surplus' : 'covered';

        list.push({
          x: (c - 2.5) * 0.56,
          z: (r - 1.5) * 0.62,
          zone,
          phase: r * 0.7 + c * 0.5,
        });
      }
    }
    return list;
  }, [committedRatio, coveredRatio, potentialSurplus]);

  const groupRef = useRef(null);
  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, idx) => {
      const item = plants[idx];
      if (!item) return;
      if (item.zone === 'surplus') {
        const pulse =
          riskLevel === 'high'
            ? 1.08 + Math.sin(state.clock.elapsedTime * 3.5 + item.phase) * 0.08
            : 1.03 + Math.sin(state.clock.elapsedTime * 2 + item.phase) * 0.04;
        child.scale.setScalar(pulse);
      }
    });
  });

  const borderColor = potentialSurplus > 0 ? '#F59E0B' : '#286B45';
  const borderPoints = [
    [-1.85, 0.08, -1.3],
    [1.85, 0.08, -1.3],
    [1.85, 0.08, 1.3],
    [-1.85, 0.08, 1.3],
    [-1.85, 0.08, -1.3],
  ];

  return (
    <group>
      {/* Plot Soil Base */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[3.7, 0.1, 2.6]} />
        <meshStandardMaterial color="#594331" roughness={0.95} />
      </mesh>

      <Line points={borderPoints} color={borderColor} lineWidth={riskLevel === 'high' ? 3 : 2} />

      <group ref={groupRef}>
        {plants.map((p, idx) => {
          const color =
            p.zone === 'committed'
              ? '#34D399'
              : p.zone === 'surplus'
              ? '#F59E0B'
              : '#286B45';
          const emissive =
            p.zone === 'surplus' ? (riskLevel === 'high' ? '#F59E0B' : '#8A5A00') : '#000000';
          return (
            <group key={idx} position={[p.x, 0.24, p.z]}>
              <mesh castShadow>
                <coneGeometry args={[0.16, 0.4, 7]} />
                <meshStandardMaterial
                  color={color}
                  emissive={emissive}
                  emissiveIntensity={p.zone === 'surplus' ? (riskLevel === 'high' ? 0.45 : 0.22) : 0}
                  roughness={0.65}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {potentialSurplus > 0 && (
        <Html position={[0, 1.0, 0]} center distanceFactor={8} zIndexRange={[10, 0]}>
          <div className="rounded-lg border border-[#F59E0B] bg-[#0B291E]/90 px-2.5 py-1 text-[11px] font-semibold text-[#FBE5B0] whitespace-nowrap shadow">
            Surplus Highlight: {potentialSurplus} kg
          </div>
        </Html>
      )}
    </group>
  );
}

export default function SurplusFieldCanvas({
  effectiveAvailable,
  expectedDemand,
  potentialSurplus,
  committed,
  riskLevel,
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [3.2, 2.5, 3.6], fov: 40 }}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#EDF2EE']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 3]} intensity={1.1} castShadow />

      <SurplusFieldRows
        effectiveAvailable={effectiveAvailable}
        expectedDemand={expectedDemand}
        potentialSurplus={potentialSurplus}
        committed={committed}
        riskLevel={riskLevel}
      />

      <OrbitControls enablePan={false} enableZoom minDistance={2.5} maxDistance={6.5} maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  );
}
