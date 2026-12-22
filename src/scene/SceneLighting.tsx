/**
 * Basic 3D scene lighting setup for clear shape readability.
 */
export function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <hemisphereLight args={['#cbd5e1', '#1e293b', 0.45]} />
      <directionalLight
        position={[8, 12, 8]}
        intensity={1.25}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
    </>
  );
}
