export type PartGhostMode = 'valid' | 'invalid' | 'dimmed';

export interface PartMaterialProps {
  color: string;
  emissive: string;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  transparent: boolean;
  opacity: number;
  depthWrite: boolean;
}

/**
 * Shared material builder ensuring consistent selection highlight and
 * translucent ghostMode rendering ('valid' | 'invalid' | 'dimmed') across all 22 SERK01 parts.
 */
export function buildPartMaterial(
  baseColor: string,
  roughness: number,
  metalness: number,
  selected: boolean,
  ghostMode?: PartGhostMode
): PartMaterialProps {
  if (ghostMode === 'valid') {
    return {
      color: '#10b981',
      emissive: '#34d399',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    };
  }
  if (ghostMode === 'invalid') {
    return {
      color: '#ef4444',
      emissive: '#f87171',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    };
  }
  if (ghostMode === 'dimmed') {
    return {
      color: baseColor,
      emissive: selected ? '#38bdf8' : '#000000',
      emissiveIntensity: selected ? 0.15 : 0,
      roughness,
      metalness,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    };
  }
  return {
    color: baseColor,
    emissive: selected ? '#38bdf8' : '#000000',
    emissiveIntensity: selected ? 0.22 : 0,
    roughness,
    metalness,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  };
}
