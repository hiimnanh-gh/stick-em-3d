import { Grid, OrbitControls } from '@react-three/drei';

/**
 * Reference grid plane (10 mm minor cells, 50 mm major sections)
 * and OrbitControls tuned for millimeter-scale parts.
 */
export function SceneEnvironment() {
  return (
    <>
      <Grid
        position={[0, 0, 0]}
        args={[500, 500]}
        cellSize={10}
        cellThickness={0.6}
        cellColor="#334155"
        sectionSize={50}
        sectionThickness={1.2}
        sectionColor="#475569"
        fadeDistance={800}
        fadeStrength={1}
        infiniteGrid
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={20}
        maxDistance={1500}
        maxPolarAngle={Math.PI / 2 - 0.02}
      />
    </>
  );
}
