import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

function MiniFarmPlot({ crops }) {
  const rootRef = useRef(null);

  useFrame((state) => {
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.14;
    }
  });

  const rows = crops.slice(0, 3);

  return (
    <group ref={rootRef} position={[0.4, -0.2, 0]}>
      {/* Base terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6.5, 4.4]} />
        <meshStandardMaterial color="#245338" roughness={0.95} />
      </mesh>

      {/* Crop rows synced with farmerCrops */}
      {rows.map((crop, idx) => {
        const isSurplus = crop.status === 'Surplus Risk';
        return (
          <group key={crop.id} position={[-0.7, 0.08, (idx - 1) * 0.95]}>
            <mesh receiveShadow>
              <boxGeometry args={[2.1, 0.08, 0.52]} />
              <meshStandardMaterial color="#4D3928" roughness={0.9} />
            </mesh>
            {[-0.7, -0.25, 0.25, 0.7].map((x, cIdx) => (
              <mesh key={cIdx} position={[x, 0.22, 0]} castShadow>
                <coneGeometry args={[0.12, 0.32, 6]} />
                <meshStandardMaterial
                  color={isSurplus ? '#F59E0B' : '#34D399'}
                  roughness={0.7}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Small farm barn */}
      <group position={[1.45, 0, -0.5]}>
        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[0.95, 0.64, 0.8]} />
          <meshStandardMaterial color="#EDF2EE" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.78, 0.42, 4]} />
          <meshStandardMaterial color="#173F2A" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

export default function DashboardMiniFarmCanvas({ crops = [] }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [3.8, 2.5, 4.1], fov: 40 }}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#0B291E']} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 6, 3]} intensity={1.1} color="#FFE4B5" />

      <MiniFarmPlot crops={crops} />

      <OrbitControls enablePan={false} enableZoom={false} maxPolarAngle={Math.PI / 2.3} />
    </Canvas>
  );
}
