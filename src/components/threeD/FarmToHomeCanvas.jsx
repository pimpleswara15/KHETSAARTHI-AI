import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createGrassTexture,
  createPlasterTexture,
  createRoadTexture,
  createSoilTexture,
  createTerracottaTexture,
  createWoodCrateTexture,
} from './proceduralTextures';

/* -------------------------------------------------------------------------- */
/* Articulated Human Figure (Proportioned limbs, clothing & subtle motion)    */
/* -------------------------------------------------------------------------- */
function PersonFigure({
  position = [0, 0, 0],
  rotationY = 0,
  shirtColor = '#F2ECE0',
  pantsColor = '#464F4A',
  headwearColor = null,
  apronColor = null,
  animateMode = 'idle', // 'harvest' | 'greet' | 'welcome' | 'idle'
}) {
  const torsoRef = useRef(null);
  const rightArmRef = useRef(null);
  const leftArmRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (animateMode === 'harvest') {
      if (torsoRef.current) torsoRef.current.rotation.x = 0.28 + Math.sin(t * 1.6) * 0.11;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.88 + Math.sin(t * 1.6) * 0.34;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.45 + Math.cos(t * 1.6) * 0.14;
    } else if (animateMode === 'greet') {
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.72 + Math.sin(t * 2.1) * 0.14;
    } else if (animateMode === 'welcome') {
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.52 + Math.sin(t * 1.8) * 0.08;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.32;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Feet / Shoes */}
      <mesh position={[-0.1, 0.04, 0.04]} castShadow>
        <boxGeometry args={[0.1, 0.08, 0.18]} />
        <meshStandardMaterial color="#3A2D22" roughness={0.9} />
      </mesh>
      <mesh position={[0.1, 0.04, 0.04]} castShadow>
        <boxGeometry args={[0.1, 0.08, 0.18]} />
        <meshStandardMaterial color="#3A2D22" roughness={0.9} />
      </mesh>

      {/* Legs */}
      <mesh position={[-0.1, 0.44, 0]} castShadow>
        <capsuleGeometry args={[0.068, 0.6, 6, 10]} />
        <meshStandardMaterial color={pantsColor} roughness={0.85} />
      </mesh>
      <mesh position={[0.1, 0.44, 0]} castShadow>
        <capsuleGeometry args={[0.068, 0.6, 6, 10]} />
        <meshStandardMaterial color={pantsColor} roughness={0.85} />
      </mesh>

      {/* Upper Body */}
      <group ref={torsoRef} position={[0, 0.78, 0]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <capsuleGeometry args={[0.15, 0.34, 6, 12]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>

        {apronColor && (
          <mesh position={[0, 0.18, 0.12]} castShadow>
            <boxGeometry args={[0.26, 0.46, 0.06]} />
            <meshStandardMaterial color={apronColor} roughness={0.78} />
          </mesh>
        )}

        {/* Neck & Head */}
        <mesh position={[0, 0.54, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 0.1, 8]} />
          <meshStandardMaterial color="#B57E5B" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.69, 0]} castShadow>
          <sphereGeometry args={[0.12, 14, 12]} />
          <meshStandardMaterial color="#B57E5B" roughness={0.65} />
        </mesh>
        {/* Hair */}
        <mesh position={[0, 0.74, -0.02]} castShadow>
          <sphereGeometry args={[0.122, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.9]} />
          <meshStandardMaterial color="#231D1A" roughness={0.88} />
        </mesh>

        {headwearColor && (
          <mesh position={[0, 0.78, -0.01]} rotation={[0.12, 0, 0]} castShadow>
            <torusGeometry args={[0.11, 0.05, 8, 16]} />
            <meshStandardMaterial color={headwearColor} roughness={0.82} />
          </mesh>
        )}

        {/* Arms */}
        <group ref={rightArmRef} position={[0.21, 0.46, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.36, 6, 8]} />
            <meshStandardMaterial color={shirtColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.44, 0]}>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshStandardMaterial color="#B57E5B" roughness={0.65} />
          </mesh>
        </group>

        <group ref={leftArmRef} position={[-0.21, 0.46, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.36, 6, 8]} />
            <meshStandardMaterial color={shirtColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.44, 0]}>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshStandardMaterial color="#B57E5B" roughness={0.65} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Multi-Canopy Realistic Low-Poly Tree                                       */
/* -------------------------------------------------------------------------- */
function RealisticTree({ position, scale = 1 }) {
  const canopyRef = useRef(null);
  useFrame((state) => {
    if (canopyRef.current) {
      canopyRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.8 + position[0]) * 0.025;
    }
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.58, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.16, 1.16, 8]} />
        <meshStandardMaterial color="#5E422B" roughness={0.92} />
      </mesh>
      <group ref={canopyRef} position={[0, 1.38, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <dodecahedronGeometry args={[0.56, 1]} />
          <meshStandardMaterial color="#276942" roughness={0.82} />
        </mesh>
        <mesh position={[0.34, -0.08, 0.2]} castShadow>
          <dodecahedronGeometry args={[0.38, 1]} />
          <meshStandardMaterial color="#31794D" roughness={0.82} />
        </mesh>
        <mesh position={[-0.32, -0.05, -0.18]} castShadow>
          <dodecahedronGeometry args={[0.42, 1]} />
          <meshStandardMaterial color="#1F5936" roughness={0.84} />
        </mesh>
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Slatted Wooden Crate with Corner Posts & 3D Vegetables                     */
/* -------------------------------------------------------------------------- */
function ProduceCrate({ position = [0, 0, 0], woodTex, produceType = 'tomato', scale = 1 }) {
  const items = [
    [-0.14, 0.25, -0.08],
    [0.02, 0.25, -0.1],
    [0.15, 0.25, -0.06],
    [-0.1, 0.26, 0.08],
    [0.06, 0.26, 0.09],
    [0.16, 0.25, 0.07],
    [-0.02, 0.33, 0.0],
  ];

  const colorMap = {
    tomato: '#C84B31',
    onion: '#8E4162',
    brinjal: '#4E2663',
    mixed: '#C84B31',
  };

  return (
    <group position={position} scale={scale}>
      {/* Crate Body */}
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.24, 0.42]} />
        <meshStandardMaterial map={woodTex} color="#D1AC78" roughness={0.8} />
      </mesh>
      {/* Top Rim Rails */}
      <mesh position={[0, 0.25, 0.2]} castShadow>
        <boxGeometry args={[0.58, 0.03, 0.03]} />
        <meshStandardMaterial color="#7C562C" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.25, -0.2]} castShadow>
        <boxGeometry args={[0.58, 0.03, 0.03]} />
        <meshStandardMaterial color="#7C562C" roughness={0.85} />
      </mesh>

      {items.map((p, idx) => {
        const col =
          produceType === 'mixed'
            ? idx % 3 === 0
              ? '#C84B31'
              : idx % 3 === 1
              ? '#8E4162'
              : '#4E2663'
            : colorMap[produceType] || '#C84B31';
        return (
          <mesh key={idx} position={p} castShadow>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={col} roughness={0.38} />
          </mesh>
        );
      })}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 1: Agricultural Farm, Branched Crop Rows, Fence & Farmer             */
/* -------------------------------------------------------------------------- */
function Stage1Farm({ soilTex }) {
  const stemRef = useRef(null);
  const crownRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const plants = useMemo(() => {
    const arr = [];
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 10; c += 1) {
        arr.push({
          x: -17.5 + c * 0.56,
          z: -2.2 + r * 0.88,
          phase: r * 0.9 + c * 0.4,
        });
      }
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!stemRef.current || !crownRef.current) return;
    const t = state.clock.elapsedTime;
    plants.forEach((s, idx) => {
      const swayX = Math.sin(t * 1.4 + s.phase) * 0.05;
      const swayZ = Math.cos(t * 1.1 + s.phase) * 0.04;

      dummy.position.set(s.x, 0.22, s.z);
      dummy.rotation.set(swayX, s.phase, swayZ);
      dummy.updateMatrix();
      stemRef.current.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x, 0.44, s.z);
      dummy.rotation.set(swayX * 1.2, s.phase, swayZ * 1.2);
      dummy.updateMatrix();
      crownRef.current.setMatrixAt(idx, dummy.matrix);
    });
    stemRef.current.instanceMatrix.needsUpdate = true;
    crownRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Plowed soil beds & irrigation bund */}
      <mesh position={[-15, 0.04, -0.4]} receiveShadow>
        <boxGeometry args={[6.6, 0.08, 4.5]} />
        <meshStandardMaterial map={soilTex} roughness={0.95} />
      </mesh>
      <mesh position={[-15, 0.09, -2.7]} receiveShadow>
        <boxGeometry args={[6.8, 0.14, 0.22]} />
        <meshStandardMaterial color="#674D37" roughness={0.95} />
      </mesh>

      {/* Wooden farm fence posts */}
      {[-18.1, -16.0, -13.9, -11.9].map((x, idx) => (
        <mesh key={idx} position={[x, 0.35, -2.75]} castShadow>
          <cylinderGeometry args={[0.045, 0.05, 0.7, 6]} />
          <meshStandardMaterial color="#6B4D30" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[-15.0, 0.52, -2.75]} castShadow>
        <boxGeometry args={[6.3, 0.045, 0.045]} />
        <meshStandardMaterial color="#7C5A38" roughness={0.9} />
      </mesh>

      {/* Instanced Plant Stems & Leafy Crowns */}
      <instancedMesh ref={stemRef} args={[null, null, plants.length]} castShadow>
        <cylinderGeometry args={[0.03, 0.045, 0.36, 5]} />
        <meshStandardMaterial color="#23613C" roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[null, null, plants.length]} castShadow>
        <dodecahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#348453" roughness={0.76} />
      </instancedMesh>

      {/* Ripe Tomatoes on Front Harvest Row */}
      {[-16.4, -15.8, -15.2, -14.6, -14.0].map((x, idx) => (
        <group key={idx} position={[x, 0.28, 1.32]}>
          <mesh castShadow>
            <sphereGeometry args={[0.068, 10, 8]} />
            <meshStandardMaterial color="#D1492F" roughness={0.34} />
          </mesh>
          <mesh position={[0.09, -0.04, 0.05]} castShadow>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color="#C8432A" roughness={0.34} />
          </mesh>
        </group>
      ))}

      {/* Articulated Farmer Harvesting */}
      <PersonFigure
        position={[-14.8, 0, 1.9]}
        rotationY={Math.PI}
        shirtColor="#F3EDE2"
        pantsColor="#5A4B3C"
        headwearColor="#E27D60"
        animateMode="harvest"
      />

      {/* Woven Harvest Basket */}
      <mesh position={[-14.2, 0.14, 1.82]} castShadow>
        <cylinderGeometry args={[0.25, 0.18, 0.28, 12]} />
        <meshStandardMaterial color="#A37A47" roughness={0.85} />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 2: Fresh Produce Sorting & Packing Area                              */
/* -------------------------------------------------------------------------- */
function Stage2Packing({ woodTex, terracottaTex }) {
  const floatingCrateRef = useRef(null);
  useFrame((state) => {
    if (floatingCrateRef.current) {
      floatingCrateRef.current.position.y = 0.72 + Math.sin(state.clock.elapsedTime * 1.6) * 0.03;
    }
  });

  return (
    <group position={[-7.5, 0, -1.65]}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[4.6, 0.06, 3.4]} />
        <meshStandardMaterial color="#D8CEBC" roughness={0.9} />
      </mesh>

      {[
        [-1.95, 1.2, -1.35],
        [1.95, 1.2, -1.35],
        [-1.95, 1.2, 1.35],
        [1.95, 1.2, 1.35],
      ].map((p, idx) => (
        <mesh key={idx} position={p} castShadow>
          <boxGeometry args={[0.14, 2.4, 0.14]} />
          <meshStandardMaterial color="#6D4B2B" roughness={0.85} />
        </mesh>
      ))}

      <mesh position={[0, 2.45, 0]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[4.5, 0.14, 3.3]} />
        <meshStandardMaterial map={terracottaTex} roughness={0.78} />
      </mesh>

      {/* Sorting & Packing Table */}
      <mesh position={[0, 0.66, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 0.1, 1.15]} />
        <meshStandardMaterial map={woodTex} roughness={0.8} />
      </mesh>
      {[-1.15, 1.15].map((x, idx) => (
        <mesh key={idx} position={[x, 0.32, -0.2]} castShadow>
          <boxGeometry args={[0.12, 0.64, 0.92]} />
          <meshStandardMaterial color="#5E4023" roughness={0.85} />
        </mesh>
      ))}

      <group ref={floatingCrateRef} position={[-0.68, 0.72, -0.2]}>
        <ProduceCrate woodTex={woodTex} produceType="tomato" />
      </group>
      <ProduceCrate position={[0.08, 0.72, -0.2]} woodTex={woodTex} produceType="onion" />
      <ProduceCrate position={[0.84, 0.72, -0.2]} woodTex={woodTex} produceType="brinjal" />

      <ProduceCrate position={[1.48, 0.06, 0.98]} woodTex={woodTex} produceType="tomato" />
      <ProduceCrate position={[1.48, 0.34, 0.98]} woodTex={woodTex} produceType="mixed" />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 3: Detailed Light Agricultural Transport Truck                       */
/* -------------------------------------------------------------------------- */
function ProduceTransportVehicle({ scrollProgress, woodTex }) {
  const vehicleRef = useRef(null);
  const wheelRefs = useRef([]);
  const prevXRef = useRef(-3.8);

  useFrame((state, delta) => {
    if (!vehicleRef.current) return;
    const normalized = THREE.MathUtils.clamp((scrollProgress - 0.34) / 0.44, 0, 1);
    const targetX = THREE.MathUtils.lerp(-4.0, 10.2, normalized);

    const newX = THREE.MathUtils.damp(vehicleRef.current.position.x, targetX, 5.5, delta);
    const dx = newX - prevXRef.current;
    prevXRef.current = newX;

    vehicleRef.current.position.x = newX;
    const speedFactor = Math.min(1, Math.abs(dx) * 40);
    vehicleRef.current.position.y = Math.sin(state.clock.elapsedTime * 11) * 0.014 * speedFactor;

    const wheelDeltaRot = -dx / 0.3;
    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.z += wheelDeltaRot;
    });
  });

  const wheelPositions = [
    [-0.95, 0.3, 0.68],
    [0.92, 0.3, 0.68],
    [-0.95, 0.3, -0.68],
    [0.92, 0.3, -0.68],
  ];

  return (
    <group ref={vehicleRef} position={[-4.0, 0, 1.25]}>
      {/* Chassis & Front Bumper */}
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[2.86, 0.18, 1.32]} />
        <meshStandardMaterial color="#2D4838" roughness={0.6} />
      </mesh>
      <mesh position={[1.44, 0.43, 0]} castShadow>
        <boxGeometry args={[0.1, 0.16, 1.36]} />
        <meshStandardMaterial color="#E27D60" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* Cab & Roof Visor */}
      <mesh position={[0.82, 0.92, 0]} castShadow>
        <boxGeometry args={[1.05, 0.84, 1.26]} />
        <meshStandardMaterial color="#F3EDE2" roughness={0.38} metalness={0.12} />
      </mesh>
      <mesh position={[0.86, 1.36, 0]} castShadow>
        <boxGeometry args={[1.1, 0.07, 1.3]} />
        <meshStandardMaterial color="#2D4838" roughness={0.5} />
      </mesh>
      {/* Windshield & Side Mirrors */}
      <mesh position={[1.28, 1.02, 0]} rotation={[0, 0, -0.18]}>
        <boxGeometry args={[0.14, 0.44, 1.12]} />
        <meshStandardMaterial color="#274048" roughness={0.15} metalness={0.6} />
      </mesh>
      {[-0.68, 0.68].map((z, idx) => (
        <mesh key={idx} position={[1.22, 0.98, z]}>
          <boxGeometry args={[0.08, 0.14, 0.06]} />
          <meshStandardMaterial color="#2D4838" />
        </mesh>
      ))}

      {/* Headlights */}
      {[-0.44, 0.44].map((z, idx) => (
        <mesh key={idx} position={[1.36, 0.62, z]}>
          <boxGeometry args={[0.05, 0.14, 0.18]} />
          <meshStandardMaterial color="#FFE9A3" emissive="#FFD46B" emissiveIntensity={0.7} />
        </mesh>
      ))}

      {/* Cargo Bed + Side Rails */}
      <mesh position={[-0.58, 0.74, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.44, 1.28]} />
        <meshStandardMaterial map={woodTex} color="#8D683D" roughness={0.82} />
      </mesh>

      {/* Stacked Produce Crates */}
      <ProduceCrate position={[-0.92, 0.96, -0.26]} woodTex={woodTex} produceType="tomato" scale={0.88} />
      <ProduceCrate position={[-0.28, 0.96, -0.26]} woodTex={woodTex} produceType="onion" scale={0.88} />
      <ProduceCrate position={[-0.92, 0.96, 0.26]} woodTex={woodTex} produceType="brinjal" scale={0.88} />
      <ProduceCrate position={[-0.28, 0.96, 0.26]} woodTex={woodTex} produceType="mixed" scale={0.88} />

      {/* 4 Rotating Wheels */}
      {wheelPositions.map((pos, idx) => (
        <group
          key={idx}
          ref={(el) => {
            wheelRefs.current[idx] = el;
          }}
          position={pos}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.22, 18]} />
            <meshStandardMaterial color="#1F2421" roughness={0.88} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.24, 12]} />
            <meshStandardMaterial color="#E27D60" roughness={0.4} metalness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 4: Grocery Storefront & Buyer Connection                             */
/* -------------------------------------------------------------------------- */
function Stage4BuyerMarket({ woodTex, terracottaTex, plasterTex }) {
  return (
    <group position={[13.2, 0, -1.65]}>
      <mesh position={[0, 0.03, 0.25]} receiveShadow>
        <boxGeometry args={[5.4, 0.06, 4.0]} />
        <meshStandardMaterial color="#DDD4C3" roughness={0.9} />
      </mesh>

      <mesh position={[0, 1.15, -0.65]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 2.3, 2.0]} />
        <meshStandardMaterial map={plasterTex} roughness={0.78} />
      </mesh>

      {/* Shop Window */}
      <mesh position={[0.9, 1.15, 0.37]}>
        <planeGeometry args={[1.4, 1.0]} />
        <meshStandardMaterial color="#FFE9BE" emissive="#F5C469" emissiveIntensity={0.3} />
      </mesh>

      <mesh position={[0, 1.95, 0.72]} rotation={[0.25, 0, 0]} castShadow>
        <boxGeometry args={[4.7, 0.12, 1.35]} />
        <meshStandardMaterial map={terracottaTex} roughness={0.75} />
      </mesh>

      <mesh position={[0, 2.38, 0.38]}>
        <boxGeometry args={[3.2, 0.36, 0.08]} />
        <meshStandardMaterial color="#2D4838" roughness={0.5} />
      </mesh>

      <pointLight position={[0, 1.75, 0.9]} color="#FFDCA0" intensity={1.1} distance={6} />

      <mesh position={[-0.75, 0.44, 0.85]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.82, 0.72]} />
        <meshStandardMaterial map={woodTex} roughness={0.8} />
      </mesh>
      <ProduceCrate position={[-1.25, 0.86, 0.85]} woodTex={woodTex} produceType="tomato" scale={0.88} />
      <ProduceCrate position={[-0.6, 0.86, 0.85]} woodTex={woodTex} produceType="onion" scale={0.88} />
      <ProduceCrate position={[0.85, 0.06, 1.25]} woodTex={woodTex} produceType="mixed" />

      <PersonFigure
        position={[0.68, 0.06, 1.75]}
        rotationY={-Math.PI / 3}
        shirtColor="#FFFFFF"
        pantsColor="#2E3833"
        apronColor="#2D4838"
        animateMode="greet"
      />
      <PersonFigure
        position={[-0.22, 0.06, 1.85]}
        rotationY={Math.PI / 2.6}
        shirtColor="#F3EDE2"
        pantsColor="#5A4B3C"
        headwearColor="#E27D60"
        animateMode="idle"
      />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 5: Customer Home Veranda & Dining Table                              */
/* -------------------------------------------------------------------------- */
function Stage5CustomerHome({ woodTex, terracottaTex, plasterTex }) {
  return (
    <group position={[21.5, 0, -1.2]}>
      <mesh position={[0, 0.04, 0.3]} receiveShadow>
        <boxGeometry args={[5.0, 0.08, 4.1]} />
        <meshStandardMaterial color="#E6DED0" roughness={0.85} />
      </mesh>

      <mesh position={[0, 1.35, -1.1]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 2.6, 1.1]} />
        <meshStandardMaterial map={plasterTex} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.45, -0.53]}>
        <planeGeometry args={[1.4, 0.98]} />
        <meshStandardMaterial color="#FFE6AF" emissive="#F8C873" emissiveIntensity={0.45} />
      </mesh>

      {/* Veranda Pillars */}
      {[-2.05, 2.05].map((x, idx) => (
        <mesh key={idx} position={[x, 1.25, 1.2]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 2.4, 10]} />
          <meshStandardMaterial color="#DCD4C4" roughness={0.8} />
        </mesh>
      ))}

      <mesh position={[0, 2.72, -0.25]} rotation={[0.16, 0, 0]} castShadow>
        <boxGeometry args={[5.0, 0.16, 3.4]} />
        <meshStandardMaterial map={terracottaTex} roughness={0.76} />
      </mesh>

      <pointLight position={[0, 2.2, 0.7]} color="#FFE0A6" intensity={1.35} distance={7} />

      {/* Family Dining Table + Bench */}
      <mesh position={[-0.35, 0.66, 0.75]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.1, 1.08]} />
        <meshStandardMaterial map={woodTex} color="#9E7344" roughness={0.75} />
      </mesh>
      {[-1.1, 0.4].map((x, idx) => (
        <mesh key={idx} position={[x, 0.32, 0.75]} castShadow>
          <boxGeometry args={[0.1, 0.64, 0.86]} />
          <meshStandardMaterial color="#6D4B2B" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[-0.35, 0.34, 1.55]} castShadow>
        <boxGeometry args={[1.45, 0.08, 0.36]} />
        <meshStandardMaterial map={woodTex} color="#8D6439" roughness={0.8} />
      </mesh>

      {/* Fresh Produce Bowl */}
      <mesh position={[-0.35, 0.78, 0.75]} castShadow>
        <cylinderGeometry args={[0.32, 0.2, 0.16, 16]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </mesh>
      {[
        [-0.43, 0.88, 0.73, '#C84B31'],
        [-0.28, 0.88, 0.78, '#8E4162'],
        [-0.36, 0.92, 0.72, '#4E2663'],
        [-0.3, 0.87, 0.68, '#C84B31'],
      ].map(([x, y, z, col], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow>
          <sphereGeometry args={[0.068, 10, 8]} />
          <meshStandardMaterial color={col} roughness={0.35} />
        </mesh>
      ))}

      <PersonFigure
        position={[0.98, 0.06, 0.85]}
        rotationY={-Math.PI / 2.2}
        shirtColor="#D9E7DC"
        pantsColor="#2D4838"
        animateMode="welcome"
      />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Continuous Countryside Landscape, Rolling Hills, Clouds & Road             */
/* -------------------------------------------------------------------------- */
function SoftCloud({ position, speed = 0.05 }) {
  const ref = useRef(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.x = position[0] + Math.sin(state.clock.elapsedTime * speed) * 1.4;
    }
  });
  return (
    <group ref={ref} position={position}>
      <mesh>
        <sphereGeometry args={[1.1, 10, 8]} />
        <meshStandardMaterial color="#FFF6E3" transparent opacity={0.82} roughness={1} />
      </mesh>
      <mesh position={[0.9, -0.15, 0.1]}>
        <sphereGeometry args={[0.8, 10, 8]} />
        <meshStandardMaterial color="#FBF0E6" transparent opacity={0.78} roughness={1} />
      </mesh>
      <mesh position={[-0.85, -0.18, -0.05]}>
        <sphereGeometry args={[0.75, 10, 8]} />
        <meshStandardMaterial color="#FBF0E6" transparent opacity={0.78} roughness={1} />
      </mesh>
    </group>
  );
}

function CountrysideEnvironment({ roadTex, grassTex }) {
  const hillGeo = useMemo(() => {
    const geom = new THREE.PlaneGeometry(78, 38, 48, 22);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const zDist = Math.max(0, Math.abs(z) - 4.2);
      const hill =
        Math.sin(x * 0.16) * Math.cos(z * 0.22) * 0.78 * Math.min(1, zDist * 0.25) +
        Math.pow(zDist * 0.24, 1.35) * 0.56;
      pos.setY(i, hill - 0.02);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  const trees = [
    [-19, -4.6, 1.05],
    [-12, -5.2, 0.95],
    [-3.5, -4.5, 1.1],
    [2.5, -4.8, 1.0],
    [8.2, -4.4, 1.15],
    [17.5, -4.6, 1.0],
    [25, -4.2, 1.08],
    [-10, 4.4, 0.9],
    [0.5, 4.5, 1.0],
    [7.0, 4.4, 0.95],
    [18.2, 4.5, 1.05],
  ];

  return (
    <group>
      <mesh geometry={hillGeo} position={[3, 0, 0]} receiveShadow>
        <meshStandardMaterial map={grassTex} roughness={0.94} />
      </mesh>

      {[
        [-14, 2.2, -16.5, 7.8],
        [-2, 2.8, -17.5, 9.2],
        [10, 2.4, -16.8, 8.4],
        [22, 2.6, -16.5, 8.0],
      ].map(([x, y, z, s], idx) => (
        <mesh key={idx} position={[x, y, z]} scale={[s, s * 0.55, s * 0.6]}>
          <coneGeometry args={[1, 1, 6]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#27523A' : '#1E432E'} roughness={0.96} />
        </mesh>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.2, 0.02, 1.25]} receiveShadow>
        <planeGeometry args={[32, 2.25]} />
        <meshStandardMaterial map={roadTex} roughness={0.92} />
      </mesh>

      {trees.map(([x, z, sc], idx) => (
        <RealisticTree key={idx} position={[x, 0, z]} scale={sc} />
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Cinematic Scroll-Driven Camera Rig (CatmullRomCurve3 Spline)               */
/* -------------------------------------------------------------------------- */
function CinematicCameraRig({ scrollProgress }) {
  const { camera, pointer } = useThree();

  const camCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-15.5, 3.1, 6.2),
        new THREE.Vector3(-7.4, 2.8, 5.2),
        new THREE.Vector3(2.8, 2.7, 6.0),
        new THREE.Vector3(13.0, 2.7, 5.6),
        new THREE.Vector3(21.4, 2.6, 5.4),
      ]),
    []
  );

  const lookCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-15.0, 0.85, 0.4),
        new THREE.Vector3(-7.5, 0.9, -0.8),
        new THREE.Vector3(2.8, 0.85, 1.0),
        new THREE.Vector3(13.2, 0.95, 0.1),
        new THREE.Vector3(21.4, 0.95, 0.2),
      ]),
    []
  );

  const targetCam = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useRef(new THREE.Vector3(-15.0, 0.85, 0.4));

  useFrame((_, delta) => {
    const t = THREE.MathUtils.clamp(scrollProgress, 0, 1);
    camCurve.getPointAt(t, targetCam);
    lookCurve.getPointAt(t, targetLook);

    const desiredX = targetCam.x + pointer.x * 0.4;
    const desiredY = targetCam.y + pointer.y * 0.22;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredX, 4.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredY, 4.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCam.z, 4.2, delta);

    currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, targetLook.x, 4.5, delta);
    currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, targetLook.y, 4.5, delta);
    currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, targetLook.z, 4.5, delta);
    camera.lookAt(currentLook.current);
  });

  return null;
}

export default function FarmToHomeCanvas({ scrollProgress = 0 }) {
  const isCompactViewport = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches,
    []
  );

  const soilTex = useMemo(() => createSoilTexture(), []);
  const grassTex = useMemo(() => createGrassTexture(), []);
  const roadTex = useMemo(() => createRoadTexture(), []);
  const woodTex = useMemo(() => createWoodCrateTexture(), []);
  const terracottaTex = useMemo(() => createTerracottaTexture(), []);
  const plasterTex = useMemo(() => createPlasterTexture(), []);

  return (
    <Canvas
      // Phones get a lighter renderer budget so the scroll journey stays smooth:
      // fewer device pixels and no real-time shadow pass.
      shadows={!isCompactViewport}
      dpr={isCompactViewport ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [-15.5, 3.1, 6.2], fov: 42 }}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#E9D8B4']} />
      <fog attach="fog" args={['#E9D8B4', 18, 42]} />

      <ambientLight intensity={0.62} color="#FFF4DF" />
      <directionalLight
        position={[12, 14, 9]}
        intensity={1.5}
        color="#FFD996"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <hemisphereLight args={['#FCE9C3', '#2D4838', 0.45]} />

      <mesh position={[28, 10, -24]}>
        <sphereGeometry args={[2.2, 16, 16]} />
        <meshBasicMaterial color="#FFE8AA" />
      </mesh>

      <SoftCloud position={[-10, 6.5, -13]} speed={0.05} />
      <SoftCloud position={[6, 7.2, -14]} speed={0.04} />
      <SoftCloud position={[20, 6.8, -13.5]} speed={0.06} />

      <CountrysideEnvironment roadTex={roadTex} grassTex={grassTex} />
      <Stage1Farm soilTex={soilTex} />
      <Stage2Packing woodTex={woodTex} terracottaTex={terracottaTex} />
      <ProduceTransportVehicle scrollProgress={scrollProgress} woodTex={woodTex} />
      <Stage4BuyerMarket woodTex={woodTex} terracottaTex={terracottaTex} plasterTex={plasterTex} />
      <Stage5CustomerHome woodTex={woodTex} terracottaTex={terracottaTex} plasterTex={plasterTex} />

      <CinematicCameraRig scrollProgress={scrollProgress} />
    </Canvas>
  );
}
