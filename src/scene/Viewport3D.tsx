import { Canvas } from '@react-three/fiber';
import { SceneLighting } from './SceneLighting';
import { SceneEnvironment } from './SceneEnvironment';

/**
 * Center 3D viewport hosting the React Three Fiber Canvas.
 */
export function Viewport3D() {
  return (
    <main className="flex-1 min-w-0 min-h-0 relative bg-slate-950">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [6, 5, 6], fov: 45, near: 0.1, far: 200 }}
      >
        <color attach="background" args={['#090d16']} />
        <SceneLighting />
        <SceneEnvironment />
      </Canvas>

      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-md border border-slate-800/90 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-sm">
        <span className="font-semibold text-indigo-300">Viewport3D</span>
        <span className="text-slate-600">•</span>
        <span className="text-slate-400">Orbit: Left-drag · Pan: Right-drag · Zoom: Scroll</span>
      </div>
    </main>
  );
}
