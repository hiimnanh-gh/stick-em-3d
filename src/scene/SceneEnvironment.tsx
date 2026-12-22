import { Grid, OrbitControls } from '@react-three/drei';

/**
 * Reference grid plane and OrbitControls for camera rotation and zoom.
 */
export function SceneEnvironment() {
  return (
    <>
      <Grid
        position={[0, 0, 0]}
        args={[20, 20]}
        cellSize={1}
        cellThickness={0.6}
        cellColor="#334155"
        sectionSize={5}
        sectionThickness={1.2}
        sectionColor="#475569"
        fadeDistance={35}
        fadeStrength={1}
        infiniteGrid
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={2}
        maxDistance={40}
        maxPolarAngle={Math.PI / 2 - 0.02}
      />
    </>
  );
}
