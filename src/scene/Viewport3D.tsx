import { Canvas } from '@react-three/fiber';
import { getPartDefinition, useAssemblyStore } from '../store';
import { SceneLighting } from './SceneLighting';
import { SceneEnvironment } from './SceneEnvironment';
import { PlacedPartObject } from './PlacedPartObject';

/**
 * Center 3D viewport hosting the React Three Fiber Canvas (1 unit = 1 mm).
 */
export function Viewport3D() {
  const { parts, selectedInstanceId, showSnapPoints, selectPart } = useAssemblyStore();

  return (
    <main className="flex-1 min-w-0 min-h-0 relative bg-slate-950">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [180, 140, 180], fov: 45, near: 1, far: 5000 }}
        onPointerMissed={() => selectPart(null)}
      >
        <color attach="background" args={['#090d16']} />
        <SceneLighting />
        <SceneEnvironment />

        {parts.map((part) => {
          const definition = getPartDefinition(part.partId);
          if (!definition) return null;
          return (
            <PlacedPartObject
              key={part.instanceId}
              part={part}
              definition={definition}
              selected={part.instanceId === selectedInstanceId}
              showSnapPoints={showSnapPoints}
              onSelect={selectPart}
            />
          );
        })}
      </Canvas>

      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-md border border-slate-800/90 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-sm">
        <span className="font-semibold text-indigo-300">Viewport3D</span>
        <span className="text-slate-600">•</span>
        <span className="text-slate-400">Orbit: Left-drag · Pan: Right-drag · Zoom: Scroll</span>
      </div>
    </main>
  );
}
