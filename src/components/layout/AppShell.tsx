import { TopBar } from './TopBar';
import { PartLibrary } from './PartLibrary';
import { Inspector } from './Inspector';
import { BottomDock } from './BottomDock';
import { Viewport3D } from '../../scene/Viewport3D';
import { useGlobalShortcuts } from './useGlobalShortcuts';

/**
 * Full-viewport (100vh) application shell with 5 distinct Nordic Matte workspace regions.
 */
export function AppShell() {
  useGlobalShortcuts();

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#D6D2C9] text-[#1E1C18] select-none">
      <TopBar />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <PartLibrary />
        <Viewport3D />
        <Inspector />
      </div>

      <BottomDock />
    </div>
  );
}
