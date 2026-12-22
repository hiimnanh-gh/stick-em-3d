import { useCallback, useState } from 'react';
import { TopBar } from './TopBar';
import { PartLibrary } from './PartLibrary';
import { Inspector } from './Inspector';
import { BottomDock } from './BottomDock';
import { Viewport3D } from '../../scene/Viewport3D';
import { useGlobalShortcuts } from './useGlobalShortcuts';

export type MobilePanel = 'none' | 'library' | 'inspector';

/**
 * Full-viewport (100dvh) responsive Nordic Matte application shell:
 * - Desktop (>= 1024px): fixed 3-column layout (PartLibrary | Viewport3D | Inspector).
 * - iPad (768px - 1023px): full center Viewport3D + single overlay side Drawer.
 * - Phone (< 768px): full Viewport3D + single Bottom Sheet (max 62dvh).
 */
export function AppShell() {
  useGlobalShortcuts();
  const [activeMobilePanel, setActiveMobilePanel] = useState<MobilePanel>('none');

  const closePanel = useCallback(() => {
    setActiveMobilePanel('none');
  }, []);

  const toggleLibrary = useCallback(() => {
    setActiveMobilePanel((prev) => (prev === 'library' ? 'none' : 'library'));
  }, []);

  const toggleInspector = useCallback(() => {
    setActiveMobilePanel((prev) => (prev === 'inspector' ? 'none' : 'inspector'));
  }, []);

  const openInspector = useCallback(() => {
    setActiveMobilePanel('inspector');
  }, []);

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#D6D2C9] text-[#1E1C18] select-none">
      <TopBar
        activePanel={activeMobilePanel}
        onToggleLibrary={toggleLibrary}
        onToggleInspector={toggleInspector}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {activeMobilePanel !== 'none' && (
          <div
            aria-hidden="true"
            onClick={closePanel}
            className="absolute inset-0 z-20 bg-[#1E1C18]/25 backdrop-blur-[1px] lg:hidden"
          />
        )}

        <PartLibrary
          isOpen={activeMobilePanel === 'library'}
          onClose={closePanel}
          onPartAdded={closePanel}
        />

        <Viewport3D onOpenInspector={openInspector} />

        <Inspector isOpen={activeMobilePanel === 'inspector'} onClose={closePanel} />
      </div>

      <BottomDock />
    </div>
  );
}
