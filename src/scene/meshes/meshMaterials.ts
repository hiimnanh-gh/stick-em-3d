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
 * Shared material builder ensuring crisp selection highlight and high-contrast
 * translucent ghostMode rendering ('valid' | 'invalid' | 'dimmed') on the #DCE1E6 studio backdrop.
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
      color: '#1F7A5A',
      emissive: '#2A926D',
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.08,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    };
  }
  if (ghostMode === 'invalid') {
    return {
      color: '#C53030',
      emissive: '#E04848',
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.08,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    };
  }
  if (ghostMode === 'dimmed') {
    return {
      color: baseColor,
      emissive: selected ? '#1D5FA7' : '#000000',
      emissiveIntensity: selected ? 0.12 : 0,
      roughness,
      metalness,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    };
  }
  return {
    color: baseColor,
    emissive: selected ? '#1D5FA7' : '#000000',
    emissiveIntensity: selected ? 0.16 : 0,
    roughness,
    metalness,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  };
}
