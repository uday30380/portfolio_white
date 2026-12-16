import React from 'react';
import { X, Sliders, Check, RotateCcw, Eye, Train, Maximize, Globe } from 'lucide-react';
import { CAMERA_PRESETS } from '../../utils/worldCameraConfig';

const PRESET_ICONS = {
    near: Train,
    wide: Maximize,
    cab: Eye,
    orbit: Globe,
};

const SliderRow = ({ label, valueDisplay, min, max, step, value, onChange, disabled }) => (
    <div className={`space-y-1 ${disabled ? 'opacity-45 pointer-events-none' : ''}`}>
        <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#F1DDB5]/88">{label}</span>
            <span className="font-mono text-[11px] font-semibold text-[#F4CF57] tabular-nums">
                {valueDisplay}
            </span>
        </div>
        <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            disabled={disabled}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#F1DDB5]/18 accent-[#F4CF57]"
        />
    </div>
);

const WorldSettingsModal = ({
    isOpen,
    settings,
    onUpdateSettings,
    onSaveSettings,
    onResetSettings,
    onClose,
}) => {
    if (!isOpen) return null;

    const applyPreset = (preset) => {
        onUpdateSettings({
            ...settings,
            preset: preset.id,
            cameraMode: preset.cameraMode,
            camDistance: preset.camDistance,
            camFov: preset.camFov,
            camPitchOffset: preset.camPitchOffset,
            camYawOffset: preset.camYawOffset,
        });
    };

    const isOrbit = settings.cameraMode === 'orbit';
    const isCab = settings.cameraMode === 'cab';

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="3D Camera & Animation Settings"
            className="pointer-events-none fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center sm:justify-end sm:p-6"
        >
            <div className="pointer-events-auto w-full max-w-[390px] overflow-hidden rounded-[26px] border border-[#FFFAF0]/20 bg-[#19162D]/82 text-[#F1DDB5] shadow-[0_24px_60px_rgba(12,10,24,0.85),inset_0_1px_0_rgba(255,250,240,0.22)] backdrop-blur-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#F1DDB5]/14 px-4 py-3.5">
                    <div className="flex items-center gap-2">
                        <Sliders size={16} className="text-[#F4CF57]" />
                        <h2 className="text-sm font-semibold tracking-tight text-[#F1DDB5]">
                            3D Camera & Settings
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close settings"
                        className="rounded-full p-1.5 text-[#F1DDB5]/75 hover:bg-[#F1DDB5]/15 hover:text-[#F1DDB5]"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="max-h-[65dvh] space-y-4 overflow-y-auto px-4 py-3.5">
                    {/* Quick Camera Views */}
                    <div className="space-y-2">
                        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F1DDB5]/68">
                            Camera Views
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {CAMERA_PRESETS.map((preset) => {
                                const Icon = PRESET_ICONS[preset.id] || Train;
                                const active =
                                    settings.cameraMode === preset.cameraMode &&
                                    (preset.cameraMode !== 'follow' || settings.preset === preset.id);
                                return (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => applyPreset(preset)}
                                        className={`flex items-center gap-2 rounded-[14px] border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                                            active
                                                ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D]'
                                                : 'border-[#F1DDB5]/18 bg-[#F1DDB5]/8 text-[#F1DDB5] hover:bg-[#F1DDB5]/16'
                                        }`}
                                    >
                                        <Icon size={14} className={active ? 'text-[#19162D]' : 'text-[#F4CF57]'} />
                                        <span>{preset.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Live Camera Adjustment Sliders */}
                    <div className="space-y-3 rounded-[18px] border border-[#F1DDB5]/14 bg-[#F1DDB5]/5 p-3.5">
                        <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4CF57]">
                                Live Camera Controls
                            </span>
                            <span className="text-[10px] text-[#F1DDB5]/60">
                                {isOrbit ? 'Drag screen to orbit' : isCab ? 'Engine Cab look' : 'Updates live'}
                            </span>
                        </div>

                        <SliderRow
                            label="Near ↔ Far Distance"
                            min={1.2}
                            max={10.5}
                            step={0.1}
                            value={settings.camDistance}
                            valueDisplay={`${settings.camDistance.toFixed(1)}m`}
                            disabled={isCab || isOrbit}
                            onChange={(val) =>
                                onUpdateSettings({ ...settings, preset: 'custom', camDistance: val })
                            }
                        />

                        <SliderRow
                            label="Long Width (Field of View)"
                            min={36}
                            max={80}
                            step={1}
                            value={settings.camFov}
                            valueDisplay={`${Math.round(settings.camFov)}°`}
                            disabled={isOrbit}
                            onChange={(val) =>
                                onUpdateSettings({ ...settings, preset: 'custom', camFov: val })
                            }
                        />

                        <SliderRow
                            label="Camera Height (Pitch)"
                            min={-0.12}
                            max={1.18}
                            step={0.02}
                            value={settings.camPitchOffset}
                            valueDisplay={`${Math.round((settings.camPitchOffset * 180) / Math.PI)}°`}
                            disabled={isOrbit}
                            onChange={(val) =>
                                onUpdateSettings({ ...settings, preset: 'custom', camPitchOffset: val })
                            }
                        />

                        <SliderRow
                            label="Camera Angle (Yaw)"
                            min={-3.14}
                            max={3.14}
                            step={0.04}
                            value={settings.camYawOffset}
                            valueDisplay={`${Math.round((settings.camYawOffset * 180) / Math.PI)}°`}
                            disabled={isOrbit}
                            onChange={(val) =>
                                onUpdateSettings({ ...settings, preset: 'custom', camYawOffset: val })
                            }
                        />

                        <SliderRow
                            label="Train & Camera Smoothness"
                            min={0.5}
                            max={1.6}
                            step={0.05}
                            value={settings.smoothness}
                            valueDisplay={`${Math.round(settings.smoothness * 100)}%`}
                            onChange={(val) =>
                                onUpdateSettings({ ...settings, smoothness: val })
                            }
                        />
                    </div>
                </div>

                {/* Action Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-[#F1DDB5]/14 bg-[#19162D]/60 px-4 py-3">
                    <button
                        type="button"
                        onClick={onResetSettings}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/22 bg-[#F1DDB5]/8 px-3.5 py-2 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/16"
                    >
                        <RotateCcw size={13} />
                        <span>Reset</span>
                    </button>

                    <button
                        type="button"
                        onClick={onSaveSettings}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F4CF57] px-4 py-2 text-xs font-bold text-[#19162D] shadow-md transition-transform hover:brightness-105 active:scale-[0.98]"
                    >
                        <Check size={14} />
                        <span>Save Camera Settings</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default WorldSettingsModal;
