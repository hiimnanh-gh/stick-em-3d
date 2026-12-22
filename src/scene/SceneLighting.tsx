/**
 * Balanced Nordic Matte 3-point lighting configured for millimeter scale (1 unit = 1 mm)
 * on the #B5BDC6 backdrop: softened ~12% to prevent glare while preserving clear edge fill
 * on dark plastics (wheel, power_bank, dark connectors).
 */
export function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#EAEFF5', '#9CA4AE', 0.55]} />
      <directionalLight
        position={[180, 280, 180]}
        intensity={0.96}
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
      <directionalLight position={[-160, 140, -140]} intensity={0.42} color="#DCE3EB" />
    </>
  );
}
