export const SETTINGS_STORAGE_KEY = 'uk_world3d_cam_v1';

export const DEFAULT_CAMERA_SETTINGS = {
    preset: 'near',
    cameraMode: 'follow', // 'follow' | 'cab' | 'orbit'
    camDistance: 3.1,
    camFov: 56,
    camPitchOffset: 0.28,
    camYawOffset: 0.42,
    smoothness: 1.0,
};

export const CAMERA_PRESETS = [
    {
        id: 'near',
        label: 'Near Train',
        cameraMode: 'follow',
        camDistance: 2.25,
        camFov: 52,
        camPitchOffset: 0.24,
        camYawOffset: 0.36,
    },
    {
        id: 'wide',
        label: 'Long Width',
        cameraMode: 'follow',
        camDistance: 4.85,
        camFov: 72,
        camPitchOffset: 0.32,
        camYawOffset: 0.54,
    },
    {
        id: 'cab',
        label: 'Inside Engine',
        cameraMode: 'cab',
        camDistance: 2.25,
        camFov: 68,
        camPitchOffset: 0.04,
        camYawOffset: 0.0,
    },
    {
        id: 'orbit',
        label: 'Planet Orbit',
        cameraMode: 'orbit',
        camDistance: 6.4,
        camFov: 46,
        camPitchOffset: 0.38,
        camYawOffset: 0.48,
    },
];
