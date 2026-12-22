import * as THREE from 'three';
import type { Vec3 } from '../core/schema/types';

export type DragMode = 'xz' | 'y';

export const DRAG_THRESHOLD_PX = 4;
const POSITION_EPSILON_MM = 1e-3;

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const FALLBACK_FORWARD = new THREE.Vector3(0, 0, 1);

const scratchNdc = new THREE.Vector2();
const scratchPlane = new THREE.Plane();
const scratchNormal = new THREE.Vector3();
const scratchAnchor = new THREE.Vector3();

/**
 * Updates `raycaster` from browser client coordinates relative to the WebGL canvas.
 */
export function setRayFromClientPoint(
  raycaster: THREE.Raycaster,
  clientX: number,
  clientY: number,
  domElement: HTMLElement,
  camera: THREE.Camera
): THREE.Ray | null {
  const rect = domElement.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  scratchNdc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
  raycaster.setFromCamera(scratchNdc, camera);
  return raycaster.ray;
}

/**
 * Intersects a ray with the horizontal XZ plane at `y = planeY`.
 */
export function intersectHorizontalPlane(
  ray: THREE.Ray,
  planeY: number,
  target: THREE.Vector3
): THREE.Vector3 | null {
  scratchPlane.set(WORLD_UP, -planeY);
  return ray.intersectPlane(scratchPlane, target);
}

/**
 * Intersects a ray with a vertical plane passing through `origin` and facing the camera
 * horizontally, enabling smooth vertical (Y-axis) dragging with Shift.
 */
export function intersectVerticalCameraPlane(
  ray: THREE.Ray,
  origin: Vec3,
  camera: THREE.Camera,
  target: THREE.Vector3
): THREE.Vector3 | null {
  camera.getWorldDirection(scratchNormal);
  scratchNormal.y = 0;

  if (scratchNormal.lengthSq() < 1e-6) {
    scratchNormal.copy(FALLBACK_FORWARD);
  } else {
    scratchNormal.normalize();
  }

  scratchAnchor.set(origin.x, origin.y, origin.z);
  scratchPlane.setFromNormalAndCoplanarPoint(scratchNormal, scratchAnchor);
  return ray.intersectPlane(scratchPlane, target);
}

export function hasPositionChanged(a: Vec3, b: Vec3, epsilon = POSITION_EPSILON_MM): boolean {
  return (
    Math.abs(a.x - b.x) > epsilon ||
    Math.abs(a.y - b.y) > epsilon ||
    Math.abs(a.z - b.z) > epsilon
  );
}
