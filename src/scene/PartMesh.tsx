import type { PartDefinition } from '../core/schema/types';

export type PartGhostMode = 'valid' | 'invalid' | 'dimmed';

interface PartMeshProps {
  definition: PartDefinition;
  selected: boolean;
  ghostMode?: PartGhostMode;
}

interface MaterialStyle {
  color: string;
  emissive: string;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  transparent: boolean;
  opacity: number;
  depthWrite: boolean;
}

function buildMaterial(
  baseColor: string,
  roughness: number,
  metalness: number,
  selected: boolean,
  ghostMode?: PartGhostMode
): MaterialStyle {
  if (ghostMode === 'valid') {
    return {
      color: '#10b981',
      emissive: '#34d399',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    };
  }
  if (ghostMode === 'invalid') {
    return {
      color: '#ef4444',
      emissive: '#f87171',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    };
  }
  if (ghostMode === 'dimmed') {
    return {
      color: baseColor,
      emissive: selected ? '#38bdf8' : '#000000',
      emissiveIntensity: selected ? 0.15 : 0,
      roughness,
      metalness,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    };
  }
  return {
    color: baseColor,
    emissive: selected ? '#38bdf8' : '#000000',
    emissiveIntensity: selected ? 0.22 : 0,
    roughness,
    metalness,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  };
}

/**
 * Procedural 3D meshes for Stick'Em catalog parts.
 *
 * Technical contract:
 * - Every mesh is centered symmetrically around local origin (0, 0, 0).
 * - Outer bounding box matches `definition.dimensions` (1 Three.js unit = 1 mm).
 */
export function PartMesh({ definition, selected, ghostMode }: PartMeshProps) {
  const shadows = !ghostMode;
  const mat = (color: string, roughness = 0.5, metalness = 0.1) =>
    buildMaterial(color, roughness, metalness, selected, ghostMode);

  switch (definition.id) {
    case 'stick_short':
      return (
        <group>
          {/* Main stick body: X [-22, 22], Y [-4, 4], Z [-3.8, 3.8] */}
          <mesh castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[44, 8, 7.6]} />
            <meshStandardMaterial {...mat('#d9a066', 0.65, 0.05)} />
          </mesh>
          {/* Side contour band reaching exact Z [-4, 4] */}
          <mesh castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[42, 6, 8]} />
            <meshStandardMaterial {...mat('#c88d55', 0.7, 0.05)} />
          </mesh>
          {/* Left male tenon end reaching X = -25 */}
          <mesh position={[-23.5, 0, 0]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[3, 5.6, 5.6]} />
            <meshStandardMaterial {...mat('#b5773f', 0.6, 0.08)} />
          </mesh>
          {/* Right male tenon end reaching X = +25 */}
          <mesh position={[23.5, 0, 0]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[3, 5.6, 5.6]} />
            <meshStandardMaterial {...mat('#b5773f', 0.6, 0.08)} />
          </mesh>
        </group>
      );

    case 'connector_90':
      return (
        <group>
          {/* Horizontal arm: X [-10, 9.8], Y [-5, 5], Z [-6, 6] */}
          <mesh position={[-0.1, 0, 0]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[19.8, 10, 12]} />
            <meshStandardMaterial {...mat('#ea580c', 0.45, 0.1)} />
          </mesh>
          {/* Vertical arm: X [-5, 5], Y [-10, 9.8], Z [-5.9, 5.9] */}
          <mesh position={[0, -0.1, 0]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[10, 19.8, 11.8]} />
            <meshStandardMaterial {...mat('#ea580c', 0.45, 0.1)} />
          </mesh>
          {/* +X female socket recess reaching X = +10 */}
          <mesh position={[9.9, 0, 0]}>
            <boxGeometry args={[0.2, 6.4, 6.4]} />
            <meshStandardMaterial {...mat('#1e293b', 0.8, 0)} />
          </mesh>
          {/* +Y female socket recess reaching Y = +10 */}
          <mesh position={[0, 9.9, 0]}>
            <boxGeometry args={[6.4, 0.2, 6.4]} />
            <meshStandardMaterial {...mat('#1e293b', 0.8, 0)} />
          </mesh>
          {/* Center pivot cap */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow={shadows}>
            <cylinderGeometry args={[3.2, 3.2, 12, 20]} />
            <meshStandardMaterial {...mat('#c2410c', 0.4, 0.15)} />
          </mesh>
        </group>
      );

    case 'servo_micro':
      return (
        <group>
          {/* Main servo housing: X [-11.5, 11.5], Y [-14.5, 8], Z [-6, 6] */}
          <mesh position={[0, -3.25, 0]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[23, 22.5, 12]} />
            <meshStandardMaterial {...mat('#2563eb', 0.35, 0.12)} />
          </mesh>
          {/* Mounting flange ears: X [-16, 16], Y [0.5, 3], Z [-5.9, 5.9] */}
          <mesh position={[0, 1.75, 0]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[32, 2.5, 11.8]} />
            <meshStandardMaterial {...mat('#1d4ed8', 0.4, 0.15)} />
          </mesh>
          {/* Left & right mounting hole indicators at (-14, 3, 0) and (14, 3, 0) */}
          <mesh position={[-14, 1.8, 0]}>
            <cylinderGeometry args={[1.3, 1.3, 2.4, 16]} />
            <meshStandardMaterial {...mat('#0f172a', 0.8, 0)} />
          </mesh>
          <mesh position={[14, 1.8, 0]}>
            <cylinderGeometry args={[1.3, 1.3, 2.4, 16]} />
            <meshStandardMaterial {...mat('#0f172a', 0.8, 0)} />
          </mesh>
          {/* Top gear dome at x = 6, Y [8, 12] */}
          <mesh position={[6, 10, 0]} castShadow={shadows} receiveShadow={shadows}>
            <cylinderGeometry args={[5.5, 5.5, 4, 24]} />
            <meshStandardMaterial {...mat('#1d4ed8', 0.35, 0.15)} />
          </mesh>
          {/* Output shaft at x = 6, Y [12, 14.5] */}
          <mesh position={[6, 13.25, 0]} castShadow={shadows}>
            <cylinderGeometry args={[2.2, 2.2, 2.5, 20]} />
            <meshStandardMaterial {...mat('#f8fafc', 0.3, 0.1)} />
          </mesh>
        </group>
      );

    case 'sensor_ultrasonic':
      return (
        <group>
          {/* PCB board: X [-22.5, 22.5], Y [-10, 10], Z [-7.5, -5.5] */}
          <mesh position={[0, 0, -6.5]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[45, 20, 2]} />
            <meshStandardMaterial {...mat('#0284c7', 0.45, 0.15)} />
          </mesh>
          {/* Mounting hole pads at (-19, 7, -7.5) and (19, 7, -7.5) */}
          <mesh position={[-19, 7, -6.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.4, 1.4, 2, 16]} />
            <meshStandardMaterial {...mat('#facc15', 0.3, 0.6)} />
          </mesh>
          <mesh position={[19, 7, -6.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.4, 1.4, 2, 16]} />
            <meshStandardMaterial {...mat('#facc15', 0.3, 0.6)} />
          </mesh>
          {/* Left ultrasonic transducer: Z [-5.5, 7.3] */}
          <mesh
            position={[-12, 0, 0.9]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow={shadows}
            receiveShadow={shadows}
          >
            <cylinderGeometry args={[8, 8, 12.8, 28]} />
            <meshStandardMaterial {...mat('#cbd5e1', 0.25, 0.7)} />
          </mesh>
          {/* Left transducer acoustic mesh reaching Z = +7.5 */}
          <mesh position={[-12, 0, 7.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[6.4, 6.4, 0.2, 24]} />
            <meshStandardMaterial {...mat('#1e293b', 0.85, 0.2)} />
          </mesh>
          {/* Right ultrasonic transducer: Z [-5.5, 7.3] */}
          <mesh
            position={[12, 0, 0.9]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow={shadows}
            receiveShadow={shadows}
          >
            <cylinderGeometry args={[8, 8, 12.8, 28]} />
            <meshStandardMaterial {...mat('#cbd5e1', 0.25, 0.7)} />
          </mesh>
          {/* Right transducer acoustic mesh reaching Z = +7.5 */}
          <mesh position={[12, 0, 7.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[6.4, 6.4, 0.2, 24]} />
            <meshStandardMaterial {...mat('#1e293b', 0.85, 0.2)} />
          </mesh>
          {/* Quartz oscillator detail */}
          <mesh position={[0, 6.5, -4.5]} castShadow={shadows}>
            <boxGeometry args={[8, 3, 2]} />
            <meshStandardMaterial {...mat('#94a3b8', 0.25, 0.75)} />
          </mesh>
        </group>
      );

    default: {
      const { x, y, z } = definition.dimensions;
      return (
        <mesh castShadow={shadows} receiveShadow={shadows}>
          <boxGeometry args={[x, y, z]} />
          <meshStandardMaterial {...mat('#64748b', 0.5, 0.1)} />
        </mesh>
      );
    }
  }
}
