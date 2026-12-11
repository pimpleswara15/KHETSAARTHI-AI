import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function CoreAssembly({ aiState }) {
  const innerRef = useRef(null);
  const outerRef = useRef(null);
  const ringRef = useRef(null);
  const lightRef = useRef(null);

  const ringPoints = useMemo(() => {
    const count = 48;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      arr[i * 3] = Math.cos(a) * 1.35;
      arr[i * 3 + 1] = Math.sin(a * 2) * 0.12;
      arr[i * 3 + 2] = Math.sin(a) * 1.35;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const speed = aiState === 'processing' ? 2.1 : aiState === 'completed' ? 0.9 : 0.4;
    if (innerRef.current) {
      innerRef.current.rotation.y += delta * speed;
      innerRef.current.rotation.x += delta * speed * 0.4;
      const pulse =
        aiState === 'processing'
          ? 1 + Math.sin(state.clock.elapsedTime * 6) * 0.08
          : aiState === 'completed'
          ? 1.06
          : 1;
      innerRef.current.scale.setScalar(pulse);
    }
    if (outerRef.current) {
      outerRef.current.rotation.y -= delta * speed * 0.5;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * speed * 0.35;
      ringRef.current.rotation.y += delta * speed * 0.45;
    }
    if (lightRef.current) {
      lightRef.current.intensity =
        aiState === 'processing'
          ? 1.6 + Math.sin(state.clock.elapsedTime * 7) * 0.5
          : 1.1;
    }
  });

  const coreColor =
    aiState === 'error'
      ? '#F59E0B'
      : aiState === 'completed'
      ? '#34D399'
      : aiState === 'processing'
      ? '#4EBA7D'
      : '#286B45';

  return (
    <group>
      <pointLight ref={lightRef} position={[0, 1.5, 1.5]} color={coreColor} intensity={1.1} />

      <mesh ref={innerRef}>
        <icosahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial
          color={coreColor}
          emissive={coreColor}
          emissiveIntensity={aiState === 'processing' ? 0.55 : 0.25}
          roughness={0.3}
          metalness={0.35}
        />
      </mesh>

      <mesh ref={outerRef}>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial color="#34D399" wireframe transparent opacity={0.38} />
      </mesh>

      <points ref={ringRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={48} array={ringPoints} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={aiState === 'processing' ? 0.09 : 0.06}
          color={aiState === 'error' ? '#F59E0B' : '#D1FAE5'}
          transparent
          opacity={0.85}
        />
      </points>
    </group>
  );
}

export default function BachatAIVisualizerCanvas({ aiState = 'idle' }) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.5, 3.2], fov: 40 }}>
      <color attach="background" args={['#0B1F14']} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 4, 3]} intensity={0.85} color="#D1FAE5" />
      <CoreAssembly aiState={aiState} />
    </Canvas>
  );
}
