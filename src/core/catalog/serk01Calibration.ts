/** Provisional millimetres. Replace estimates after checking the indicated surfaces with calipers. */
export const SERK01_PROVISIONAL_CALIBRATION = {
  ck: {
    stickDiameterMm: 5, // Measure across the wood grain at several points.
    stickLengthsMm: { peg: 30, quarter: 45, half: 90, full: 180 }, // End to end.
    connectorOuterDiameterMm: 10, // Outside rim of a tube.
    connectorArmLengthMm: 14, // Branch intersection to socket lip.
    wideArmLengthMm: 20, // Same measurement on the wide T.
    axleDiameterMm: 4, // Smooth shaft OD.
    axleLengthMm: 60, // Tip to tip.
    wheelDiameterMm: 42, // Across tread.
    wheelThicknessMm: 8, // Between outer axial faces.
    wheelHubDiameterMm: 10, // Outside hub, excluding tread.
    wheelInsertLengthMm: 16, // Includes flange.
    insertFlangeDiameterMm: 10, // Across flange.
    insertShaftDiameterMm: 4, // Across insertion shaft.
    cardboardClipSize: { x: 20, y: 12, z: 16 }, // Overall jaw envelope.
  },
  ek: {
    controllerSize: { x: 70, y: 20, z: 50 }, // Include header height.
    servoSize: { x: 38, y: 34, z: 18 }, // Red housing including MG90 output shaft.
    shaftOffsetXMm: 6, // Shaft centre relative to housing centre.
    powerBankSize: { x: 90, y: 22, z: 60 }, // Full pack envelope.
    holderSize: { x: 96, y: 16, z: 24 }, // Include both retaining clips.
    powerMountSpacingMm: 60, // Centre-to-centre pitch, shared by pack and holder.
    controllerMountSpacingMm: 50, // Rear frame mount centre pitch.
  },
} as const;
