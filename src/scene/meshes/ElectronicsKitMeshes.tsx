import type { PartDefinition } from '../../core/schema/types';
import { buildPartMaterial, type PartGhostMode } from './meshMaterials';

interface ElectronicsMeshProps {
  definition: PartDefinition;
  selected: boolean;
  ghostMode?: PartGhostMode;
}

/**
 * ESP32 controller module: matte black enclosure, white top PCB, dual black header rows,
 * central lower circular buzzer/button, side USB port, and rear mounting sockets.
 */
export function ControllerEsp32Mesh({
  definition,
  selected,
  ghostMode,
}: ElectronicsMeshProps) {
  const shadows = !ghostMode;
  const { x: w, y: h, z: d } = definition.dimensions;

  const baseH = h * 0.62;
  const pcbH = h * 0.1;
  const headerH = h - baseH - pcbH;

  const baseY = -h / 2 + baseH / 2;
  const pcbY = -h / 2 + baseH + pcbH / 2;
  const headerY = h / 2 - headerH / 2;
  const headerZOffset = d * 0.34;
  const headerLen = w * 0.78;
  const headerDepth = Math.max(2.5, d * 0.1);

  const caseMat = buildPartMaterial('#1e293b', 0.68, 0.08, selected, ghostMode);
  const pcbMat = buildPartMaterial('#f1f5f9', 0.42, 0.06, selected, ghostMode);
  const headerMat = buildPartMaterial('#0f172a', 0.55, 0.12, selected, ghostMode);
  const metalMat = buildPartMaterial('#94a3b8', 0.28, 0.75, selected, ghostMode);
  const pinMat = buildPartMaterial('#eab308', 0.3, 0.7, selected, ghostMode);

  return (
    <group>
      {/* Matte black bottom plastic housing */}
      <mesh position={[0, baseY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w, baseH, d]} />
        <meshStandardMaterial {...caseMat} />
      </mesh>

      {/* White top PCB surface */}
      <mesh position={[0, pcbY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w * 0.94, pcbH, d * 0.9]} />
        <meshStandardMaterial {...pcbMat} />
      </mesh>

      {/* Two parallel black pin header rows reaching y = +h/2 */}
      <mesh position={[0, headerY, -headerZOffset]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[headerLen, headerH, headerDepth]} />
        <meshStandardMaterial {...headerMat} />
      </mesh>
      <mesh position={[0, headerY, headerZOffset]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[headerLen, headerH, headerDepth]} />
        <meshStandardMaterial {...headerMat} />
      </mesh>
      {/* Subtle metallic pin strips flush with header top */}
      <mesh position={[0, headerY + headerH * 0.35, -headerZOffset]}>
        <boxGeometry args={[headerLen * 0.92, headerH * 0.3, headerDepth * 0.35]} />
        <meshStandardMaterial {...pinMat} />
      </mesh>
      <mesh position={[0, headerY + headerH * 0.35, headerZOffset]}>
        <boxGeometry args={[headerLen * 0.92, headerH * 0.3, headerDepth * 0.35]} />
        <meshStandardMaterial {...pinMat} />
      </mesh>

      {/* ESP32 metallic RF shield module */}
      <mesh
        position={[-w * 0.14, pcbY + pcbH / 2 + headerH * 0.25, 0]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <boxGeometry args={[w * 0.28, headerH * 0.5, d * 0.36]} />
        <meshStandardMaterial {...metalMat} />
      </mesh>

      {/* Circular black buzzer / push-button detail at lower center */}
      <mesh
        position={[w * 0.14, pcbY + pcbH / 2 + headerH * 0.32, d * 0.08]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[Math.min(w, d) * 0.11, Math.min(w, d) * 0.11, headerH * 0.64, 20]} />
        <meshStandardMaterial {...headerMat} />
      </mesh>

      {/* Side USB port flush on -X face */}
      <mesh position={[-w / 2 + 1.2, baseY + baseH * 0.12, 0]}>
        <boxGeometry args={[2.4, baseH * 0.42, d * 0.22]} />
        <meshStandardMaterial {...metalMat} />
      </mesh>

      {/* Rear mounting lugs aligned with snapPoints */}
      {definition.snapPoints.map((snap) => (
        <mesh
          key={snap.id}
          position={[snap.localPosition.x, -h / 2 + baseH * 0.25, snap.localPosition.z + 1]}
        >
          <boxGeometry args={[6, baseH * 0.5, 2]} />
          <meshStandardMaterial {...headerMat} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * SERK01 Micro Servo encased in its signature red snap-fit housing,
 * with side stick sockets at ±X and a red horn/adapter atop the +Y output shaft.
 */
export function ServoHousingRedMesh({
  definition,
  selected,
  ghostMode,
}: ElectronicsMeshProps) {
  const shadows = !ghostMode;
  const { x: w, y: h, z: d } = definition.dimensions;

  const shaftSnap = definition.snapPoints.find((s) => s.id === 'shaft');
  const shaftX = shaftSnap ? shaftSnap.localPosition.x : w * 0.15;

  const housingH = h * 0.72;
  const housingY = -h / 2 + housingH / 2;
  const innerBodyW = w * 0.62;
  const innerBodyH = housingH * 0.84;

  const domeH = h * 0.14;
  const domeY = -h / 2 + housingH + domeH / 2;
  const domeR = Math.min(d * 0.36, w * 0.18);

  const hornH = h - housingH - domeH;
  const hornY = h / 2 - hornH / 2;
  const hornR = Math.min(d * 0.28, w * 0.14);

  const socketR = Math.min(d * 0.34, housingH * 0.26);
  const sideBossLen = (w - innerBodyW) / 2;

  const redHousingMat = buildPartMaterial('#dc2626', 0.4, 0.1, selected, ghostMode);
  const redAccentMat = buildPartMaterial('#b91c1c', 0.38, 0.14, selected, ghostMode);
  const servoCoreMat = buildPartMaterial('#1e3a8a', 0.42, 0.15, selected, ghostMode);
  const darkMat = buildPartMaterial('#0f172a', 0.82, 0.06, false, ghostMode);
  const shaftMetalMat = buildPartMaterial('#e2e8f0', 0.28, 0.6, selected, ghostMode);

  return (
    <group>
      {/* Red outer servo cradle frame (bottom tray, top collar, left/right pillars) */}
      <mesh
        position={[0, -h / 2 + housingH * 0.12, 0]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <boxGeometry args={[w * 0.86, housingH * 0.24, d]} />
        <meshStandardMaterial {...redHousingMat} />
      </mesh>
      <mesh
        position={[0, -h / 2 + housingH * 0.88, 0]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <boxGeometry args={[w * 0.86, housingH * 0.24, d]} />
        <meshStandardMaterial {...redHousingMat} />
      </mesh>
      <mesh position={[-w * 0.35, housingY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w * 0.16, housingH, d]} />
        <meshStandardMaterial {...redHousingMat} />
      </mesh>
      <mesh position={[w * 0.35, housingY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w * 0.16, housingH, d]} />
        <meshStandardMaterial {...redHousingMat} />
      </mesh>

      {/* Inner MG90 servo core visible inside the red cradle window */}
      <mesh position={[0, housingY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[innerBodyW, innerBodyH, d * 0.86]} />
        <meshStandardMaterial {...servoCoreMat} />
      </mesh>

      {/* Side stick-socket bosses at -X and +X touching exact ±w/2 */}
      <mesh
        position={[-w / 2 + sideBossLen / 2, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[socketR, socketR, sideBossLen, 18]} />
        <meshStandardMaterial {...redAccentMat} />
      </mesh>
      <mesh position={[-w / 2 + 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[socketR * 0.56, socketR * 0.56, 1, 16]} />
        <meshStandardMaterial {...darkMat} />
      </mesh>

      <mesh
        position={[w / 2 - sideBossLen / 2, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[socketR, socketR, sideBossLen, 18]} />
        <meshStandardMaterial {...redAccentMat} />
      </mesh>
      <mesh position={[w / 2 - 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[socketR * 0.56, socketR * 0.56, 1, 16]} />
        <meshStandardMaterial {...darkMat} />
      </mesh>

      {/* Servo gearbox dome at shaftX */}
      <mesh position={[shaftX, domeY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[domeR, domeR, domeH, 20]} />
        <meshStandardMaterial {...servoCoreMat} />
      </mesh>

      {/* Red output horn / stick-adapter cap reaching exact y = +h/2 */}
      <mesh position={[shaftX, hornY - 0.04, 0]} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[hornR, hornR * 0.85, Math.max(0.5, hornH - 0.08), 20]} />
        <meshStandardMaterial {...redHousingMat} />
      </mesh>
      {/* Center spline screw detail */}
      <mesh position={[shaftX, hornY, 0]}>
        <cylinderGeometry args={[hornR * 0.35, hornR * 0.35, hornH, 14]} />
        <meshStandardMaterial {...shaftMetalMat} />
      </mesh>
    </group>
  );
}

/**
 * Matte black power bank pack with softly stepped edges and a horizontal seam groove
 * approximately one-third from the bottom.
 */
export function PowerBankMesh({
  definition,
  selected,
  ghostMode,
}: ElectronicsMeshProps) {
  const shadows = !ghostMode;
  const { x: w, y: h, z: d } = definition.dimensions;

  const bevelH = Math.min(1.6, h * 0.08);
  const grooveH = Math.max(1.2, h * 0.06);
  const lowerH = h * 0.33 - bevelH - grooveH / 2;
  const upperH = h - bevelH * 2 - grooveH - lowerH;

  const bottomCapY = -h / 2 + bevelH / 2;
  const lowerY = -h / 2 + bevelH + lowerH / 2;
  const grooveY = -h / 2 + bevelH + lowerH + grooveH / 2;
  const upperY = grooveY + grooveH / 2 + upperH / 2;
  const topCapY = h / 2 - bevelH / 2;

  const bodyMat = buildPartMaterial('#1f2937', 0.65, 0.1, selected, ghostMode);
  const capMat = buildPartMaterial('#18202c', 0.62, 0.12, selected, ghostMode);
  const grooveMat = buildPartMaterial('#090d16', 0.85, 0.05, false, ghostMode);
  const portMat = buildPartMaterial('#94a3b8', 0.3, 0.7, selected, ghostMode);
  const ledMat = buildPartMaterial('#38bdf8', 0.25, 0.1, selected, ghostMode);

  return (
    <group>
      {/* Softly beveled bottom plate reaching y = -h/2 */}
      <mesh position={[0, bottomCapY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w * 0.97, bevelH, d * 0.96]} />
        <meshStandardMaterial {...capMat} />
      </mesh>

      {/* Lower shell (~1/3 height) */}
      <mesh position={[0, lowerY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w, lowerH, d]} />
        <meshStandardMaterial {...bodyMat} />
      </mesh>

      {/* Recessed horizontal seam groove around 1/3 height from bottom */}
      <mesh position={[0, grooveY, 0]}>
        <boxGeometry args={[w * 0.985, grooveH, d * 0.985]} />
        <meshStandardMaterial {...grooveMat} />
      </mesh>

      {/* Upper shell (~2/3 height) */}
      <mesh position={[0, upperY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w, upperH, d]} />
        <meshStandardMaterial {...bodyMat} />
      </mesh>

      {/* Softly beveled top plate reaching y = +h/2 */}
      <mesh position={[0, topCapY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w * 0.97, bevelH, d * 0.96]} />
        <meshStandardMaterial {...capMat} />
      </mesh>

      {/* Subtle status LED strip on top */}
      <mesh position={[w * 0.32, h / 2 - 0.15, 0]}>
        <boxGeometry args={[w * 0.12, 0.3, d * 0.08]} />
        <meshStandardMaterial {...ledMat} />
      </mesh>

      {/* USB output port detail on +X face */}
      <mesh position={[w / 2 - 0.5, upperY, 0]}>
        <boxGeometry args={[1, upperH * 0.35, d * 0.24]} />
        <meshStandardMaterial {...portMat} />
      </mesh>
    </group>
  );
}

/**
 * Red horizontal power bank holder bar with two perpendicular retaining clip prongs
 * positioned at `left_clip` / `right_clip` and a stick socket on -X.
 */
export function PowerBankHolderMesh({
  definition,
  selected,
  ghostMode,
}: ElectronicsMeshProps) {
  const shadows = !ghostMode;
  const { x: w, y: h, z: d } = definition.dimensions;

  const baseBarH = Math.max(3.5, h * 0.32);
  const baseBarY = -h / 2 + baseBarH / 2;
  const prongH = h - baseBarH;
  const prongY = -h / 2 + baseBarH + prongH / 2;
  const prongThickX = Math.max(4, w * 0.06);

  const clipSnaps = definition.snapPoints.filter((s) => s.id.includes('clip'));
  const socketR = Math.min(h * 0.36, d * 0.26);
  const socketLen = Math.max(8, w * 0.12);

  const redMat = buildPartMaterial('#dc2626', 0.42, 0.1, selected, ghostMode);
  const redDarkMat = buildPartMaterial('#b91c1c', 0.38, 0.14, selected, ghostMode);
  const boreMat = buildPartMaterial('#0f172a', 0.85, 0.05, false, ghostMode);

  return (
    <group>
      {/* Horizontal red spine bar */}
      <mesh position={[0, baseBarY, 0]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w, baseBarH, d * 0.62]} />
        <meshStandardMaterial {...redMat} />
      </mesh>

      {/* Two perpendicular retaining clips at clip snap coordinates */}
      {clipSnaps.map((snap) => (
        <group key={snap.id} position={[snap.localPosition.x, 0, 0]}>
          {/* Main upright prong reaching y = +h/2 and spanning Z [-d/2, +d/2] */}
          <mesh position={[0, prongY, 0]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[prongThickX, prongH, d]} />
            <meshStandardMaterial {...redMat} />
          </mesh>
          {/* Side retention lips hugging power bank */}
          <mesh position={[0, h / 2 - 1.2, -d / 2 + 1.5]} castShadow={shadows}>
            <boxGeometry args={[prongThickX * 1.4, 2.4, 3]} />
            <meshStandardMaterial {...redDarkMat} />
          </mesh>
          <mesh position={[0, h / 2 - 1.2, d / 2 - 1.5]} castShadow={shadows}>
            <boxGeometry args={[prongThickX * 1.4, 2.4, 3]} />
            <meshStandardMaterial {...redDarkMat} />
          </mesh>
        </group>
      ))}

      {/* Stick socket barrel on -X reaching x = -w/2 */}
      <mesh
        position={[-w / 2 + socketLen / 2, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow={shadows}
        receiveShadow={shadows}
      >
        <cylinderGeometry args={[socketR, socketR, socketLen - 0.08, 18]} />
        <meshStandardMaterial {...redDarkMat} />
      </mesh>
      <mesh position={[-w / 2 + 0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[socketR * 0.56, socketR * 0.56, 1.2, 16]} />
        <meshStandardMaterial {...boreMat} />
      </mesh>
    </group>
  );
}

/**
 * Legacy HC-SR04 ultrasonic sensor mesh retained for backward compatibility with Sprint 2 JSON files.
 */
export function LegacyUltrasonicSensorMesh({
  definition,
  selected,
  ghostMode,
}: ElectronicsMeshProps) {
  const shadows = !ghostMode;
  const { x: w, y: h, z: d } = definition.dimensions;
  const pcbThick = Math.min(2, d * 0.14);
  const pcbZ = -d / 2 + pcbThick / 2;
  const transducerLen = d - pcbThick - 0.2;
  const transducerZ = -d / 2 + pcbThick + transducerLen / 2;
  const transducerR = Math.min(h * 0.4, w * 0.18);
  const transducerX = w * 0.27;

  const pcbMat = buildPartMaterial('#0284c7', 0.45, 0.15, selected, ghostMode);
  const metalMat = buildPartMaterial('#cbd5e1', 0.25, 0.7, selected, ghostMode);
  const darkMat = buildPartMaterial('#1e293b', 0.85, 0.2, false, ghostMode);
  const padMat = buildPartMaterial('#facc15', 0.3, 0.6, selected, ghostMode);

  return (
    <group>
      <mesh position={[0, 0, pcbZ]} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[w, h, pcbThick]} />
        <meshStandardMaterial {...pcbMat} />
      </mesh>
      <mesh position={[-w * 0.42, h * 0.35, pcbZ]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.4, 1.4, pcbThick, 14]} />
        <meshStandardMaterial {...padMat} />
      </mesh>
      <mesh position={[w * 0.42, h * 0.35, pcbZ]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.4, 1.4, pcbThick, 14]} />
        <meshStandardMaterial {...padMat} />
      </mesh>
      {[-transducerX, transducerX].map((tx) => (
        <group key={tx}>
          <mesh
            position={[tx, 0, transducerZ]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow={shadows}
            receiveShadow={shadows}
          >
            <cylinderGeometry args={[transducerR, transducerR, transducerLen, 22]} />
            <meshStandardMaterial {...metalMat} />
          </mesh>
          <mesh position={[tx, 0, d / 2 - 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[transducerR * 0.8, transducerR * 0.8, 0.2, 20]} />
            <meshStandardMaterial {...darkMat} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
