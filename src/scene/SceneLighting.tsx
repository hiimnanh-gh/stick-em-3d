/**
 * Basic 3D scene lighting configured for millimeter scale (1 unit = 1 mm).
 */
export function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#cbd5e1', '#1e293b', 0.5]} />
      <directionalLight
        position={[180, 260, 180]}
        intensity={1.3}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-250}
        shadow-camera-right={250}
        shadow-camera-top={250}
        shadow-camera-bottom={-250}
        shadow-camera-near={10}
        shadow-camera-far={1000}
      />
    </>
  );
}
