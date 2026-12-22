import type { PartDefinition } from './types';

// Each part's origin is at the centre of its bounding box.
export const sampleCatalog: readonly PartDefinition[] = [
  {
    id: 'stick_short',
    name: 'Short Stick',
    category: 'stick',
    dimensions: { x: 50, y: 8, z: 8 },
    snapPoints: [
      {
        id: 'left_end',
        localPosition: { x: -25, y: 0, z: 0 },
        localDirection: { x: -1, y: 0, z: 0 },
        socketType: 'male',
      },
      {
        id: 'right_end',
        localPosition: { x: 25, y: 0, z: 0 },
        localDirection: { x: 1, y: 0, z: 0 },
        socketType: 'male',
      },
    ],
  },
  {
    id: 'connector_90',
    name: '90° Connector',
    category: 'connector',
    dimensions: { x: 20, y: 20, z: 12 },
    snapPoints: [
      {
        id: 'x_socket',
        localPosition: { x: 10, y: 0, z: 0 },
        localDirection: { x: 1, y: 0, z: 0 },
        socketType: 'female',
      },
      {
        id: 'y_socket',
        localPosition: { x: 0, y: 10, z: 0 },
        localDirection: { x: 0, y: 1, z: 0 },
        socketType: 'female',
      },
    ],
  },
  {
    id: 'servo_micro',
    name: 'Micro Servo',
    category: 'actuator',
    dimensions: { x: 32, y: 29, z: 12 },
    snapPoints: [
      {
        id: 'shaft',
        localPosition: { x: 6, y: 14.5, z: 0 },
        localDirection: { x: 0, y: 1, z: 0 },
        socketType: 'male',
      },
      {
        id: 'left_mount',
        localPosition: { x: -14, y: 3, z: 0 },
        localDirection: { x: 0, y: 1, z: 0 },
        socketType: 'female',
      },
      {
        id: 'right_mount',
        localPosition: { x: 14, y: 3, z: 0 },
        localDirection: { x: 0, y: 1, z: 0 },
        socketType: 'female',
      },
    ],
  },
  {
    id: 'sensor_ultrasonic',
    name: 'Ultrasonic Sensor',
    category: 'sensor',
    dimensions: { x: 45, y: 20, z: 15 },
    snapPoints: [
      {
        id: 'left_mount',
        localPosition: { x: -19, y: 7, z: -7.5 },
        localDirection: { x: 0, y: 0, z: -1 },
        socketType: 'female',
      },
      {
        id: 'right_mount',
        localPosition: { x: 19, y: 7, z: -7.5 },
        localDirection: { x: 0, y: 0, z: -1 },
        socketType: 'female',
      },
    ],
  },
];
