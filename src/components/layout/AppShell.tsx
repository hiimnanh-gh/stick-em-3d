import { useCallback, useState } from 'react';
import { TopBar } from './TopBar';
import { PartLibrary } from './PartLibrary';
import { Inspector } from './Inspector';
import { BottomDock } from './BottomDock';
import { MobileFloatingTopHud } from './MobileFloatingTopHud';
import { Viewport3D } from '../../scene/Viewport3D';
import { useGlobalShortcuts } from './useGlobalShortcuts';

export type MobilePanel = 'none' | 'library' | 'inspector';

/**
 * Full-viewport (100dvh) responsive Nordic Matte application shell:
 * - Desktop (>= 1024px): unchanged fixed 3-column studio (TopBar + Library|Viewport|Inspector + BottomDock).
 * - Phone & iPad (< 1024px): edge-to-edge 100% 3D viewport with minimalist floating pills,
 *   contextual bottom pill, and single overlay Drawer (iPad) / Bottom Sheet (Phone).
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

  const openInspector = useCallback(() => {
    setActiveMobilePanel('inspector');
  }, []);

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#D6D2C9] text-[#1E1C18] select-none">
      {/* Desktop fixed TopBar (hidden on < 1024px) */}
      <TopBar />

      {/* Mobile / iPad Floating Top Pills (hidden on >= 1024px) */}
      <MobileFloatingTopHud activePanel={activeMobilePanel} onToggleLibrary={toggleLibrary} />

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

      {/* Desktop fixed BottomDock (hidden on < 1024px; status toast stays active on all viewports) */}
      <BottomDock />
    </div>
  );
}
