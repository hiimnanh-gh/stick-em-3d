import type { PartDefinition } from '../core/schema/types';

interface PartMeshProps {
  definition: PartDefinition;
  selected: boolean;
}

/**
 * Procedural 3D meshes for Stick'Em catalog parts.
 *
 * Technical contract:
 * - Every mesh is centered symmetrically around local origin (0, 0, 0).
 * - Outer bounding box matches `definition.dimensions` (1 Three.js unit = 1 mm).
 */
export function PartMesh({ definition, selected }: PartMeshProps) {
  const emissive = selected ? '#38bdf8' : '#000000';
  const emissiveIntensity = selected ? 0.22 : 0;

  switch (definition.id) {
    case 'stick_short':
      return (
        <group>
          {/* Main stick body: X [-22, 22], Y [-4, 4], Z [-3.8, 3.8] */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[44, 8, 7.6]} />
            <meshStandardMaterial
              color="#d9a066"
              roughness={0.65}
              metalness={0.05}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Side contour band reaching exact Z [-4, 4] */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[42, 6, 8]} />
            <meshStandardMaterial
              color="#c88d55"
              roughness={0.7}
              metalness={0.05}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Left male tenon end reaching X = -25 */}
          <mesh position={[-23.5, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[3, 5.6, 5.6]} />
            <meshStandardMaterial
              color="#b5773f"
              roughness={0.6}
              metalness={0.08}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Right male tenon end reaching X = +25 */}
          <mesh position={[23.5, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[3, 5.6, 5.6]} />
            <meshStandardMaterial
              color="#b5773f"
              roughness={0.6}
              metalness={0.08}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        </group>
      );

    case 'connector_90':
      return (
        <group>
          {/* Horizontal arm: X [-10, 9.8], Y [-5, 5], Z [-6, 6] */}
          <mesh position={[-0.1, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[19.8, 10, 12]} />
            <meshStandardMaterial
              color="#ea580c"
              roughness={0.45}
              metalness={0.1}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Vertical arm: X [-5, 5], Y [-10, 9.8], Z [-5.9, 5.9] */}
          <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[10, 19.8, 11.8]} />
            <meshStandardMaterial
              color="#ea580c"
              roughness={0.45}
              metalness={0.1}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* +X female socket recess reaching X = +10 */}
          <mesh position={[9.9, 0, 0]}>
            <boxGeometry args={[0.2, 6.4, 6.4]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          {/* +Y female socket recess reaching Y = +10 */}
          <mesh position={[0, 9.9, 0]}>
            <boxGeometry args={[6.4, 0.2, 6.4]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          {/* Center pivot cap */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[3.2, 3.2, 12, 20]} />
            <meshStandardMaterial
              color="#c2410c"
              roughness={0.4}
              metalness={0.15}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        </group>
      );

    case 'servo_micro':
      return (
        <group>
          {/* Main servo housing: X [-11.5, 11.5], Y [-14.5, 8], Z [-6, 6] */}
          <mesh position={[0, -3.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[23, 22.5, 12]} />
            <meshStandardMaterial
              color="#2563eb"
              roughness={0.35}
              metalness={0.12}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Mounting flange ears: X [-16, 16], Y [0.5, 3], Z [-5.9, 5.9] */}
          <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
            <boxGeometry args={[32, 2.5, 11.8]} />
            <meshStandardMaterial
              color="#1d4ed8"
              roughness={0.4}
              metalness={0.15}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Left & right mounting hole indicators at (-14, 3, 0) and (14, 3, 0) */}
          <mesh position={[-14, 1.8, 0]}>
            <cylinderGeometry args={[1.3, 1.3, 2.4, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
          <mesh position={[14, 1.8, 0]}>
            <cylinderGeometry args={[1.3, 1.3, 2.4, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
          {/* Top gear dome at x = 6, Y [8, 12] */}
          <mesh position={[6, 10, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[5.5, 5.5, 4, 24]} />
            <meshStandardMaterial
              color="#1d4ed8"
              roughness={0.35}
              metalness={0.15}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Output shaft at x = 6, Y [12, 14.5] */}
          <mesh position={[6, 13.25, 0]} castShadow>
            <cylinderGeometry args={[2.2, 2.2, 2.5, 20]} />
            <meshStandardMaterial
              color="#f8fafc"
              roughness={0.3}
              metalness={0.1}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        </group>
      );

    case 'sensor_ultrasonic':
      return (
        <group>
          {/* PCB board: X [-22.5, 22.5], Y [-10, 10], Z [-7.5, -5.5] */}
          <mesh position={[0, 0, -6.5]} castShadow receiveShadow>
            <boxGeometry args={[45, 20, 2]} />
            <meshStandardMaterial
              color="#0284c7"
              roughness={0.45}
              metalness={0.15}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Mounting hole pads at (-19, 7, -7.5) and (19, 7, -7.5) */}
          <mesh position={[-19, 7, -6.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.4, 1.4, 2, 16]} />
            <meshStandardMaterial color="#facc15" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[19, 7, -6.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.4, 1.4, 2, 16]} />
            <meshStandardMaterial color="#facc15" metalness={0.6} roughness={0.3} />
          </mesh>
          {/* Left ultrasonic transducer: Z [-5.5, 7.3] */}
          <mesh position={[-12, 0, 0.9]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[8, 8, 12.8, 28]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.25}
              metalness={0.7}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Left transducer acoustic mesh reaching Z = +7.5 */}
          <mesh position={[-12, 0, 7.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[6.4, 6.4, 0.2, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} metalness={0.2} />
          </mesh>
          {/* Right ultrasonic transducer: Z [-5.5, 7.3] */}
          <mesh position={[12, 0, 0.9]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[8, 8, 12.8, 28]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.25}
              metalness={0.7}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Right transducer acoustic mesh reaching Z = +7.5 */}
          <mesh position={[12, 0, 7.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[6.4, 6.4, 0.2, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} metalness={0.2} />
          </mesh>
          {/* Quartz oscillator detail */}
          <mesh position={[0, 6.5, -4.5]} castShadow>
            <boxGeometry args={[8, 3, 2]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      );

    default: {
      const { x, y, z } = definition.dimensions;
      return (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[x, y, z]} />
          <meshStandardMaterial
            color="#64748b"
            roughness={0.5}
            metalness={0.1}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
      );
    }
  }
}
