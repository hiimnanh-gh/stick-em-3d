import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { PartDefinition, PartGeometrySpec } from '../../core/schema/types';
import { buildPartMaterial, type PartGhostMode } from './meshMaterials';

const UP_Y = new THREE.Vector3(0, 1, 0);

interface BaseMeshProps {
  selected: boolean;
  ghostMode?: PartGhostMode;
}

type StickSpec = Extract<PartGeometrySpec, { kind: 'stick' }>;
type ConnectorSpec = Extract<PartGeometrySpec, { kind: 'connector' }>;
type AxleSpec = Extract<PartGeometrySpec, { kind: 'axle' }>;
type WheelSpec = Extract<PartGeometrySpec, { kind: 'wheel' }>;
type WheelInsertSpec = Extract<PartGeometrySpec, { kind: 'wheel_insert' }>;
type CardboardClipSpec = Extract<PartGeometrySpec, { kind: 'cardboard_clip' }>;

/**
 * Cylindrical wooden craft stick along the X axis with chamfered darker wood tips
 * touching exact ±lengthMm/2.
 */
export function StickMesh({
  spec,
  selected,
  ghostMode,
}: BaseMeshProps & { spec: StickSpec }) {
  const shadows = !ghostMode;
  const r = spec.diameterMm / 2;
  const tipLen = Math.min(2.5, spec.lengthMm * 0.12);
  const bodyLen = Math.max(1, spec.lengthMm - tipLen * 2);
  const tipOffsetX = (spec.lengthMm - tipLen) / 2;

  const woodMain = buildPartMaterial('#d9a066', 0.68, 0.04, selected, ghostMode);
  const woodTip = buildPartMaterial('#b0743b', 0.62, 0.06, selected, ghostMode);

  return (
    <group>
      {/* Main cylindrical shaft along X */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[r, r, bodyLen, 20]} />
        <meshStandardMaterial {...woodMain} />
      </mesh>
      {/* Left chamfered end touching x = -lengthMm/2 */}
      <mesh
        position={[-tipOffsetX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[r * 0.82, r, tipLen, 20]} />
        <meshStandardMaterial {...woodTip} />
      </mesh>
      {/* Right chamfered end touching x = +lengthMm/2 */}
      <mesh
        position={[tipOffsetX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[r, r * 0.82, tipLen, 20]} />
        <meshStandardMaterial {...woodTip} />
      </mesh>
    </group>
  );
}

interface ArmTransform {
  id: string;
  midpoint: [number, number, number];
  tip: [number, number, number];
  quaternion: THREE.Quaternion;
  length: number;
  dir: THREE.Vector3;
}

/**
 * Parametric connector mesh for all 10 SERK01 connector geometries:
 * Reconstructs hub center directly from `snapPoints` so asymmetric connectors
 * align 1:1 with the centered OBB `definition.dimensions` and socket lips.
 */
export function ConnectorMesh({
  definition,
  spec,
  selected,
  ghostMode,
}: BaseMeshProps & { definition: PartDefinition; spec: ConnectorSpec }) {
  const shadows = !ghostMode;
  const r = spec.outerDiameterMm / 2;
  const boreR = r * 0.56;

  // Neutral industrial polymer palette (not color-coded by angle per SERK01 convention).
  const bodyHex =
    spec.style === 'wide_t'
      ? '#526072'
      : spec.style === 'clip_180'
        ? '#5b6878'
        : spec.style === 'capsule_360'
          ? '#6d7b8c'
          : '#64748b';
  const accentHex = '#475569';
  const boreHex = '#0f172a';

  const bodyMat = buildPartMaterial(bodyHex, 0.46, 0.1, selected, ghostMode);
  const accentMat = buildPartMaterial(accentHex, 0.42, 0.14, selected, ghostMode);
  const boreMat = buildPartMaterial(boreHex, 0.85, 0.05, false, ghostMode);

  const { hub, arms, sideClipPos, wideWebGeometry } = useMemo(() => {
    const femaleSnaps = definition.snapPoints.filter((s) => s.socketType === 'female');
    const hubVec = new THREE.Vector3(0, 0, 0);

    if (femaleSnaps.length > 0) {
      for (const s of femaleSnaps) {
        const dir = new THREE.Vector3(
          s.localDirection.x,
          s.localDirection.y,
          s.localDirection.z
        ).normalize();
        hubVec.x += s.localPosition.x - dir.x * spec.armLengthMm;
        hubVec.y += s.localPosition.y - dir.y * spec.armLengthMm;
        hubVec.z += s.localPosition.z - dir.z * spec.armLengthMm;
      }
      hubVec.divideScalar(femaleSnaps.length);
    }

    const builtArms: ArmTransform[] = femaleSnaps.map((s) => {
      const tipVec = new THREE.Vector3(s.localPosition.x, s.localPosition.y, s.localPosition.z);
      const span = tipVec.clone().sub(hubVec);
      const length = Math.max(0.5, span.length());
      const dir =
        span.lengthSq() > 1e-8
          ? span.clone().normalize()
          : new THREE.Vector3(s.localDirection.x, s.localDirection.y, s.localDirection.z).normalize();
      const mid = hubVec.clone().addScaledVector(dir, length / 2);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(UP_Y, dir);
      return {
        id: s.id,
        midpoint: [mid.x, mid.y, mid.z],
        tip: [tipVec.x, tipVec.y, tipVec.z],
        quaternion,
        length,
        dir,
      };
    });

    const universalSnap = definition.snapPoints.find((s) => s.socketType === 'universal');
    const clipPos: [number, number, number] | null = universalSnap
      ? [
          universalSnap.localPosition.x,
          universalSnap.localPosition.y,
          universalSnap.localPosition.z,
        ]
      : null;

    // Build flat triangular reinforcement web for 'wide_t' strictly inside branch convex hull.
    let webGeom: THREE.ExtrudeGeometry | null = null;
    if (spec.style === 'wide_t' && builtArms.length >= 3) {
      const webReach = spec.armLengthMm * 0.62;
      const webThickness = spec.outerDiameterMm * 0.45;
      const pts = builtArms.map(
        (arm) => new THREE.Vector2(hubVec.x + arm.dir.x * webReach, hubVec.y + arm.dir.y * webReach)
      );
      pts.sort(
        (a, b) =>
          Math.atan2(a.y - hubVec.y, a.x - hubVec.x) - Math.atan2(b.y - hubVec.y, b.x - hubVec.x)
      );
      const shape = new THREE.Shape(pts);
      webGeom = new THREE.ExtrudeGeometry(shape, {
        depth: webThickness,
        bevelEnabled: false,
      });
      webGeom.translate(0, 0, -webThickness / 2);
    }

    return {
      hub: [hubVec.x, hubVec.y, hubVec.z] as [number, number, number],
      arms: builtArms,
      sideClipPos: clipPos,
      wideWebGeometry: webGeom,
    };
  }, [definition.snapPoints, spec.armLengthMm, spec.outerDiameterMm, spec.style]);

  useEffect(() => {
    return () => {
      wideWebGeometry?.dispose();
    };
  }, [wideWebGeometry]);

  const bevelLen = Math.min(2.4, spec.armLengthMm * 0.22);

  return (
    <group>
      {/* Spherical central hub */}
      <mesh position={hub} castShadow={shadows} receiveShadow={shadows}>
        <sphereGeometry args={[r, 20, 16]} />
        <meshStandardMaterial {...bodyMat} />
      </mesh>

      {/* Wide-T reinforcement gusset web */}
      {wideWebGeometry && (
        <mesh geometry={wideWebGeometry} castShadow={shadows} receiveShadow={shadows}>
          <meshStandardMaterial {...accentMat} />
        </mesh>
      )}

      {/* Branch tubes ending cleanly at each snapPoint */}
      {arms.map((arm) => {
        if (spec.style === 'capsule_360') {
          const innerLen = Math.max(0.5, arm.length - bevelLen);
          const innerMid: [number, number, number] = [
            hub[0] + arm.dir.x * (innerLen / 2),
            hub[1] + arm.dir.y * (innerLen / 2),
            hub[2] + arm.dir.z * (innerLen / 2),
          ];
          const tipSectionMid: [number, number, number] = [
            hub[0] + arm.dir.x * (innerLen + bevelLen / 2),
            hub[1] + arm.dir.y * (innerLen + bevelLen / 2),
            hub[2] + arm.dir.z * (innerLen + bevelLen / 2),
          ];
          const boreCenter: [number, number, number] = [
            arm.tip[0] - arm.dir.x * 0.25,
            arm.tip[1] - arm.dir.y * 0.25,
            arm.tip[2] - arm.dir.z * 0.25,
          ];
          return (
            <group key={arm.id}>
              <mesh
                position={innerMid}
                quaternion={arm.quaternion}
                castShadow={shadows}
                receiveShadow={shadows}
              >
                <cylinderGeometry args={[r, r, innerLen, 20]} />
                <meshStandardMaterial {...bodyMat} />
              </mesh>
              <mesh
                position={tipSectionMid}
                quaternion={arm.quaternion}
                castShadow={shadows}
                receiveShadow={shadows}
              >
                <cylinderGeometry args={[r * 0.82, r, bevelLen, 20]} />
                <meshStandardMaterial {...accentMat} />
              </mesh>
              <mesh position={boreCenter} quaternion={arm.quaternion}>
                <cylinderGeometry args={[boreR, boreR, 0.5, 16]} />
                <meshStandardMaterial {...boreMat} />
              </mesh>
            </group>
          );
        }

        const outerLen = Math.max(0.5, arm.length - 0.08);
        const outerMid: [number, number, number] = [
          hub[0] + arm.dir.x * (outerLen / 2),
          hub[1] + arm.dir.y * (outerLen / 2),
          hub[2] + arm.dir.z * (outerLen / 2),
        ];
        const boreDepth = Math.min(2.2, arm.length * 0.4);
        const boreMid: [number, number, number] = [
          arm.tip[0] - arm.dir.x * (boreDepth / 2 + 0.04),
          arm.tip[1] - arm.dir.y * (boreDepth / 2 + 0.04),
          arm.tip[2] - arm.dir.z * (boreDepth / 2 + 0.04),
        ];

        return (
          <group key={arm.id}>
            {/* Open-ended outer sleeve reaching exact socket lip */}
            <mesh
              position={outerMid}
              quaternion={arm.quaternion}
              castShadow={shadows}
              receiveShadow={shadows}
            >
              <cylinderGeometry args={[r, r, outerLen, 20, 1, false]} />
              <meshStandardMaterial {...bodyMat} />
            </mesh>
            {/* Dark recessed socket bore flush with lip */}
            <mesh position={boreMid} quaternion={arm.quaternion}>
              <cylinderGeometry args={[boreR, boreR, boreDepth + 0.08, 16]} />
              <meshStandardMaterial {...boreMat} />
            </mesh>
          </group>
        );
      })}

      {/* Capsule center waist accent */}
      {spec.style === 'capsule_360' && (
        <mesh
          position={hub}
          rotation={[0, 0, Math.PI / 2]}
          castShadow={shadows}
          receiveShadow={shadows}
        >
          <cylinderGeometry args={[r * 0.99, r * 0.99, Math.min(3, spec.armLengthMm * 0.25), 20]} />
          <meshStandardMaterial {...accentMat} />
        </mesh>
      )}

      {/* Side clip jaws on +Z matching universal 'side_clip' snap without exceeding ±r */}
      {spec.style === 'clip_180' && sideClipPos && (
        <group position={[hub[0], hub[1], 0]}>
          <mesh
            position={[0, r * 0.48, r * 0.62]}
            castShadow={shadows}
            receiveShadow={shadows}
          >
            <boxGeometry args={[spec.armLengthMm * 0.72, r * 0.34, r * 0.76]} />
            <meshStandardMaterial {...accentMat} />
          </mesh>
          <mesh
            position={[0, -r * 0.48, r * 0.62]}
            castShadow={shadows}
            receiveShadow={shadows}
          >
            <boxGeometry args={[spec.armLengthMm * 0.72, r * 0.34, r * 0.76]} />
            <meshStandardMaterial {...accentMat} />
          </mesh>
          {/* Dark clip saddle channel at z = +r */}
          <mesh position={[0, 0, r * 0.85]}>
            <boxGeometry args={[spec.armLengthMm * 0.68, r * 0.56, r * 0.3]} />
            <meshStandardMaterial {...boreMat} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Slender metallic axle rod along the X axis.
 */
export function AxleMesh({
  spec,
  selected,
  ghostMode,
}: BaseMeshProps & { spec: AxleSpec }) {
  const shadows = !ghostMode;
  const r = spec.diameterMm / 2;
  const tipLen = Math.min(2, spec.lengthMm * 0.08);
  const bodyLen = Math.max(1, spec.lengthMm - tipLen * 2);
  const tipOffsetX = (spec.lengthMm - tipLen) / 2;

  const metalMat = buildPartMaterial('#94a3b8', 0.28, 0.78, selected, ghostMode);
  const tipMat = buildPartMaterial('#64748b', 0.35, 0.7, selected, ghostMode);

  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[r, r, bodyLen, 18]} />
        <meshStandardMaterial {...metalMat} />
      </mesh>
      <mesh
        position={[-tipOffsetX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[r * 0.85, r, tipLen, 18]} />
        <meshStandardMaterial {...tipMat} />
      </mesh>
      <mesh
        position={[tipOffsetX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[r, r * 0.85, tipLen, 18]} />
        <meshStandardMaterial {...tipMat} />
      </mesh>
    </group>
  );
}

/**
 * Black wheel with extruded hollow tire rim, 6 radial spokes, and central axle hub
 * aligned along the X axis matching `snapPoints`.
 */
export function WheelMesh({
  spec,
  selected,
  ghostMode,
}: BaseMeshProps & { spec: WheelSpec }) {
  const shadows = !ghostMode;
  const outerR = spec.diameterMm / 2;
  const hubR = spec.hubDiameterMm / 2;
  const innerRimR = Math.max(hubR + 1.2, outerR * 0.72);
  const spokeLen = innerRimR * 2;
  const spokeThick = Math.max(1.8, hubR * 0.42);
  const boreR = hubR * 0.46;

  const tireMat = buildPartMaterial('#1e293b', 0.72, 0.08, selected, ghostMode);
  const rimMat = buildPartMaterial('#334155', 0.45, 0.18, selected, ghostMode);
  const boreMat = buildPartMaterial('#090d16', 0.9, 0.05, false, ghostMode);

  const tireGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRimR, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: spec.thicknessMm,
      bevelEnabled: false,
      curveSegments: 24,
    });
    geom.translate(0, 0, -spec.thicknessMm / 2);
    geom.rotateY(Math.PI / 2);
    return geom;
  }, [outerR, innerRimR, spec.thicknessMm]);

  useEffect(() => {
    return () => {
      tireGeometry.dispose();
    };
  }, [tireGeometry]);

  const spokeAngles = [0, Math.PI / 3, (2 * Math.PI) / 3];

  return (
    <group>
      {/* Hollow outer black tire rim spanning X [-thickness/2, +thickness/2] */}
      <mesh geometry={tireGeometry} castShadow={shadows} receiveShadow={shadows}>
        <meshStandardMaterial {...tireMat} />
      </mesh>

      {/* 3 diametral bars forming 6 radial spokes */}
      {spokeAngles.map((angle) => (
        <mesh
          key={angle}
          rotation={[angle, 0, 0]}
          castShadow={shadows}
          receiveShadow={shadows}
        >
          <boxGeometry args={[spec.thicknessMm * 0.48, spokeLen, spokeThick]} />
          <meshStandardMaterial {...rimMat} />
        </mesh>
      ))}

      {/* Central axle hub along X */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[hubR, hubR, spec.thicknessMm - 0.08, 20]} />
        <meshStandardMaterial {...rimMat} />
      </mesh>

      {/* Dark center axle bore */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[boreR, boreR, spec.thicknessMm, 16]} />
        <meshStandardMaterial {...boreMat} />
      </mesh>
    </group>
  );
}

/**
 * Coaxial T-shaped wheel insert bushing along X: wide flange at -X (universal)
 * and insertion shaft extending to +X (male).
 */
export function WheelInsertMesh({
  spec,
  selected,
  ghostMode,
}: BaseMeshProps & { spec: WheelInsertSpec }) {
  const shadows = !ghostMode;
  const flangeR = spec.flangeDiameterMm / 2;
  const shaftR = spec.shaftDiameterMm / 2;
  const flangeThick = Math.max(2.4, spec.lengthMm * 0.22);
  const shaftLen = Math.max(1, spec.lengthMm - flangeThick);

  const flangeX = -spec.lengthMm / 2 + flangeThick / 2;
  const shaftX = -spec.lengthMm / 2 + flangeThick + shaftLen / 2;

  const flangeMat = buildPartMaterial('#94a3b8', 0.38, 0.35, selected, ghostMode);
  const shaftMat = buildPartMaterial('#cbd5e1', 0.32, 0.45, selected, ghostMode);
  const boreMat = buildPartMaterial('#0f172a', 0.85, 0.05, false, ghostMode);

  return (
    <group>
      {/* Flange disc at -X */}
      <mesh
        position={[flangeX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[flangeR, flangeR, flangeThick, 20]} />
        <meshStandardMaterial {...flangeMat} />
      </mesh>
      {/* Socket bore hint on -X flange face */}
      <mesh position={[-spec.lengthMm / 2 + 0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[shaftR * 0.72, shaftR * 0.72, 0.4, 16]} />
        <meshStandardMaterial {...boreMat} />
      </mesh>
      {/* Coaxial shaft reaching +lengthMm/2 */}
      <mesh
        position={[shaftX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[shaftR, shaftR, shaftLen, 18]} />
        <meshStandardMaterial {...shaftMat} />
      </mesh>
    </group>
  );
}

/**
 * Flat π-shaped cardboard clip: stick socket on -X and two parallel clamping blades
 * reaching +Z (`jaw` snap).
 */
export function CardboardClipMesh({
  spec,
  selected,
  ghostMode,
}: BaseMeshProps & { spec: CardboardClipSpec }) {
  const shadows = !ghostMode;
  const { widthMm: w, heightMm: h, depthMm: d } = spec;

  const socketR = Math.min(h / 2, d * 0.32);
  const socketLen = w * 0.48;
  const socketCenterX = -w / 2 + socketLen / 2;

  const bladeThick = Math.max(1.8, h * 0.24);
  const bladeWidth = w * 0.64;
  const bladeCenterX = w / 2 - bladeWidth / 2;
  const bladeDepth = d * 0.76;
  const bladeCenterZ = d / 2 - bladeDepth / 2;

  const bridgeDepth = d - bladeDepth;
  const bridgeCenterZ = -d / 2 + bridgeDepth / 2;

  const bodyMat = buildPartMaterial('#475569', 0.45, 0.12, selected, ghostMode);
  const jawMat = buildPartMaterial('#64748b', 0.42, 0.14, selected, ghostMode);
  const boreMat = buildPartMaterial('#0f172a', 0.85, 0.05, false, ghostMode);

  return (
    <group>
      {/* Stick socket barrel on -X */}
      <mesh
        position={[socketCenterX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[socketR, socketR, socketLen - 0.08, 18]} />
        <meshStandardMaterial {...bodyMat} />
      </mesh>
      {/* Dark socket opening at x = -w/2 */}
      <mesh position={[-w / 2 + 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[socketR * 0.58, socketR * 0.58, 1, 16]} />
        <meshStandardMaterial {...boreMat} />
      </mesh>

      {/* Rear spine crossbar spanning Z [-d/2, -d/2 + bridgeDepth] */}
      <mesh
        position={[bladeCenterX, 0, bridgeCenterZ]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <boxGeometry args={[bladeWidth, h, bridgeDepth]} />
        <meshStandardMaterial {...bodyMat} />
      </mesh>

      {/* Upper clamping blade reaching Z = +d/2 */}
      <mesh
        position={[bladeCenterX, h / 2 - bladeThick / 2, bladeCenterZ]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <boxGeometry args={[bladeWidth, bladeThick, bladeDepth]} />
        <meshStandardMaterial {...jawMat} />
      </mesh>

      {/* Lower clamping blade reaching Z = +d/2 */}
      <mesh
        position={[bladeCenterX, -h / 2 + bladeThick / 2, bladeCenterZ]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <boxGeometry args={[bladeWidth, bladeThick, bladeDepth]} />
        <meshStandardMaterial {...jawMat} />
      </mesh>
    </group>
  );
}
