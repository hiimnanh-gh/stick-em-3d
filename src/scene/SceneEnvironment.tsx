import { Grid, OrbitControls } from '@react-three/drei';
import { useAssemblyStore } from '../store';

/**
 * Nordic Matte reference grid (10 mm minor cells, 50 mm major sections),
 * 40 mm origin AxesHelper, and OrbitControls that automatically lock while dragging a part.
 */
export function SceneEnvironment() {
  const { isDragging } = useAssemblyStore();

  return (
    <>
      <Grid
        position={[0, 0, 0]}
        args={[500, 500]}
        cellSize={10}
        cellThickness={0.65}
        cellColor="#9EA7B2"
        sectionSize={50}
        sectionThickness={1.25}
        sectionColor="#7B8694"
        fadeDistance={750}
        fadeStrength={1.2}
        infiniteGrid
      />

      <axesHelper args={[40]} position={[0, 0.1, 0]} />

      <OrbitControls
        makeDefault
        enabled={!isDragging}
        enableDamping
        dampingFactor={0.08}
        minDistance={20}
        maxDistance={1500}
        maxPolarAngle={Math.PI / 2 - 0.02}
      />
    </>
  );
}
