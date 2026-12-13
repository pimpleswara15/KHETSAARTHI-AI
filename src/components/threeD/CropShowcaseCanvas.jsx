import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

function TomatoMesh() {
  return (
    <group position={[0, -0.04, 0]}>
      {/* Vine stem */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.55, 8]} />
        <meshStandardMaterial color="#2D4838" roughness={0.75} />
      </mesh>
      {/* Main & secondary tomatoes */}
      {[
        { pos: [-0.26, 0.02, 0.14], r: 0.34, color: '#C84B31' },
        { pos: [0.27, -0.06, -0.08], r: 0.3, color: '#D65A3F' },
        { pos: [0.02, 0.25, -0.14], r: 0.28, color: '#B93E25' },
      ].map((t, idx) => (
        <group key={idx} position={t.pos}>
          <mesh scale={[1.05, 0.9, 1.05]} castShadow>
            <sphereGeometry args={[t.r, 20, 16]} />
            <meshStandardMaterial color={t.color} roughness={0.32} />
          </mesh>
          <mesh position={[0, t.r * 0.85, 0]} castShadow>
            <coneGeometry args={[0.11, 0.14, 5]} />
            <meshStandardMaterial color="#2D4838" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PotatoMesh() {
  return (
    <group position={[0, -0.18, 0]}>
      <mesh position={[-0.22, 0.06, 0.08]} rotation={[0.2, 0.4, 0.15]} scale={[1.3, 0.82, 0.95]} castShadow>
        <dodecahedronGeometry args={[0.36, 1]} />
        <meshStandardMaterial color="#B8925A" roughness={0.88} />
      </mesh>
      <mesh position={[0.28, -0.02, -0.1]} rotation={[-0.15, -0.5, 0.2]} scale={[1.18, 0.78, 0.88]} castShadow>
        <dodecahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#A8824B" roughness={0.9} />
      </mesh>
      <mesh position={[0.04, 0.3, -0.02]} rotation={[0.3, 0.2, -0.25]} scale={[1.22, 0.76, 0.9]} castShadow>
        <dodecahedronGeometry args={[0.26, 1]} />
        <meshStandardMaterial color="#C39E66" roughness={0.86} />
      </mesh>
    </group>
  );
}

function OnionMesh() {
  const bulbGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.45),
      new THREE.Vector2(0.32, -0.4),
      new THREE.Vector2(0.54, -0.15),
      new THREE.Vector2(0.48, 0.18),
      new THREE.Vector2(0.18, 0.48),
      new THREE.Vector2(0.06, 0.68),
      new THREE.Vector2(0.0, 0.7),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  return (
    <group position={[0, -0.05, 0]}>
      <mesh geometry={bulbGeo} castShadow>
        <meshStandardMaterial color="#8E4162" roughness={0.42} />
      </mesh>
      {/* Green tubular shoots */}
      {[-0.04, 0.03].map((x, idx) => (
        <mesh key={idx} position={[x, 0.78, 0]} rotation={[0, 0, x * 2.5]} castShadow>
          <cylinderGeometry args={[0.02, 0.045, 0.45, 8]} />
          <meshStandardMaterial color="#4E8C4A" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function WheatMesh() {
  const stalks = [
    { rotZ: -0.18, rotX: 0.06, x: -0.18, h: 1.05 },
    { rotZ: -0.06, rotX: -0.08, x: -0.06, h: 1.18 },
    { rotZ: 0.04, rotX: 0.05, x: 0.05, h: 1.22 },
    { rotZ: 0.14, rotX: -0.06, x: 0.16, h: 1.1 },
    { rotZ: 0.24, rotX: 0.04, x: 0.25, h: 1.0 },
  ];

  return (
    <group position={[0, -0.58, 0]}>
      {/* Binding tie */}
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.03, 8, 18]} />
        <meshStandardMaterial color="#2D4838" roughness={0.7} />
      </mesh>
      {stalks.map((s, idx) => (
        <group key={idx} position={[s.x * 0.45, 0, 0]} rotation={[s.rotX, 0, s.rotZ]}>
          <mesh position={[0, s.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.028, s.h, 6]} />
            <meshStandardMaterial color="#D4B26A" roughness={0.75} />
          </mesh>
          {/* Wheat ear head */}
          <mesh position={[0, s.h + 0.12, 0]} castShadow>
            <capsuleGeometry args={[0.065, 0.24, 4, 8]} />
            <meshStandardMaterial color="#E0B653" roughness={0.65} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function RiceMesh() {
  const panicles = [-0.24, -0.12, 0, 0.12, 0.24];
  return (
    <group position={[0, -0.58, 0]}>
      {panicles.map((offset, idx) => (
        <group key={idx} position={[offset * 0.5, 0, (idx % 2 === 0 ? 1 : -1) * 0.06]} rotation={[0.08 * (idx - 2), 0, offset * 0.9]}>
          <mesh position={[0, 0.52, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.025, 1.04, 6]} />
            <meshStandardMaterial color="#4D8C4A" roughness={0.78} />
          </mesh>
          {/* Drooping panicle */}
          <mesh position={[offset * 0.35, 1.02, 0]} rotation={[0, 0, -0.55 - offset * 0.5]} castShadow>
            <coneGeometry args={[0.065, 0.38, 6]} />
            <meshStandardMaterial color="#DFC97B" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BrinjalMesh() {
  const brinjalGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.52),
      new THREE.Vector2(0.28, -0.45),
      new THREE.Vector2(0.38, -0.18),
      new THREE.Vector2(0.31, 0.15),
      new THREE.Vector2(0.2, 0.44),
      new THREE.Vector2(0.08, 0.58),
      new THREE.Vector2(0.0, 0.6),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  return (
    <group position={[0, -0.02, 0]} rotation={[0.1, 0, -0.12]}>
      <mesh geometry={brinjalGeo} castShadow>
        <meshStandardMaterial color="#47215B" roughness={0.25} metalness={0.08} />
      </mesh>
      {/* Green calyx crown & stem */}
      <mesh position={[0, 0.56, 0]} castShadow>
        <coneGeometry args={[0.21, 0.22, 6]} />
        <meshStandardMaterial color="#2D4838" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.22, 8]} />
        <meshStandardMaterial color="#1F5237" roughness={0.75} />
      </mesh>
    </group>
  );
}

function CropModelMesh({ cropName }) {
  const groupRef = useRef(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.42;
    }
  });

  const lower = (cropName || 'Tomato').toLowerCase();

  return (
    <group ref={groupRef}>
      {/* Pedestal */}
      <mesh position={[0, -0.78, 0]} receiveShadow>
        <cylinderGeometry args={[0.98, 1.08, 0.16, 24]} />
        <meshStandardMaterial color="#D9E7DC" roughness={0.85} />
      </mesh>

      {lower.includes('potato') ? (
        <PotatoMesh />
      ) : lower.includes('onion') ? (
        <OnionMesh />
      ) : lower.includes('wheat') ? (
        <WheatMesh />
      ) : lower.includes('rice') ? (
        <RiceMesh />
      ) : lower.includes('brinjal') ? (
        <BrinjalMesh />
      ) : (
        <TomatoMesh />
      )}
    </group>
  );
}

export default function CropShowcaseCanvas({ cropName }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [2.25, 1.35, 2.45], fov: 40 }}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#EAE3D6']} />
      <ambientLight intensity={0.72} />
      <directionalLight position={[3, 5, 3]} intensity={1.2} castShadow />

      <CropModelMesh cropName={cropName} />

      <OrbitControls enablePan={false} enableZoom minDistance={1.6} maxDistance={4.4} />
    </Canvas>
  );
}
