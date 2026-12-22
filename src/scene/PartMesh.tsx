import type { PartDefinition } from '../core/schema/types';
import {
  AxleMesh,
  CardboardClipMesh,
  ConnectorMesh,
  StickMesh,
  WheelInsertMesh,
  WheelMesh,
} from './meshes/ConnectorKitMeshes';
import {
  ControllerEsp32Mesh,
  LegacyUltrasonicSensorMesh,
  PowerBankHolderMesh,
  PowerBankMesh,
  ServoHousingRedMesh,
} from './meshes/ElectronicsKitMeshes';
import { buildPartMaterial, type PartGhostMode } from './meshes/meshMaterials';

export type { PartGhostMode };

interface PartMeshProps {
  definition: PartDefinition;
  selected: boolean;
  ghostMode?: PartGhostMode;
}

/**
 * Parametric 3D mesh dispatcher for all 22 SERK01 parts (CK + EK) and legacy fallback parts.
 *
 * Technical contract:
 * - Every mesh is centered symmetrically around local origin (0, 0, 0).
 * - Outer bounding box stays within `definition.dimensions` (1 Three.js unit = 1 mm).
 * - All dimensions and socket positions are read directly from `geometrySpec`, `dimensions`,
 *   and `snapPoints` so updates to `serk01Calibration.ts` propagate automatically.
 */
export function PartMesh({ definition, selected, ghostMode }: PartMeshProps) {
  const spec = definition.geometrySpec;

  if (spec) {
    switch (spec.kind) {
      case 'stick':
        return <StickMesh spec={spec} selected={selected} ghostMode={ghostMode} />;
      case 'connector':
        return (
          <ConnectorMesh
            definition={definition}
            spec={spec}
            selected={selected}
            ghostMode={ghostMode}
          />
        );
      case 'axle':
        return <AxleMesh spec={spec} selected={selected} ghostMode={ghostMode} />;
      case 'wheel':
        return <WheelMesh spec={spec} selected={selected} ghostMode={ghostMode} />;
      case 'wheel_insert':
        return <WheelInsertMesh spec={spec} selected={selected} ghostMode={ghostMode} />;
      case 'cardboard_clip':
        return <CardboardClipMesh spec={spec} selected={selected} ghostMode={ghostMode} />;
      case 'controller_esp32':
        return (
          <ControllerEsp32Mesh definition={definition} selected={selected} ghostMode={ghostMode} />
        );
      case 'servo_housing_red':
        return (
          <ServoHousingRedMesh definition={definition} selected={selected} ghostMode={ghostMode} />
        );
      case 'power_bank':
        return <PowerBankMesh definition={definition} selected={selected} ghostMode={ghostMode} />;
      case 'power_bank_holder':
        return (
          <PowerBankHolderMesh definition={definition} selected={selected} ghostMode={ghostMode} />
        );
      case 'legacy_box':
        break;
    }
  }

  if (definition.id === 'sensor_ultrasonic') {
    return (
      <LegacyUltrasonicSensorMesh
        definition={definition}
        selected={selected}
        ghostMode={ghostMode}
      />
    );
  }

  const shadows = !ghostMode;
  const { x, y, z } = definition.dimensions;
  const fallbackMat = buildPartMaterial('#64748b', 0.5, 0.1, selected, ghostMode);

  return (
    <mesh castShadow={shadows} receiveShadow={shadows}>
      <boxGeometry args={[x, y, z]} />
      <meshStandardMaterial {...fallbackMat} />
    </mesh>
  );
}
