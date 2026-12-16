import React, { useState, useRef, useEffect, useCallback, useMemo, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import {
    ArrowLeft,
    Gamepad2,
    Globe,
    Train,
    Eye,
    Sparkles,
    Trophy,
    Coins,
    Gauge,
    Flame,
    RotateCcw,
    MapPin,
    FileText,
    BookOpen,
    Sliders,
    ArrowUp,
    OctagonAlert,
} from 'lucide-react';
import SEO from '../components/public/SEO';
import SpaceBackdrop from '../components/world/SpaceBackdrop';
import GlobeTerrain from '../components/world/GlobeTerrain';
import HeroTrain from '../components/world/HeroTrain';
import TrackCollectibles from '../components/world/TrackCollectibles';
import StationOverlayCard from '../components/world/StationOverlayCard';
import SplitFlapBoard from '../components/world/SplitFlapBoard';
import HeroWelcomeCard from '../components/world/HeroWelcomeCard';
import WorldSettingsModal from '../components/world/WorldSettingsModal';
import {
    SETTINGS_STORAGE_KEY,
    DEFAULT_CAMERA_SETTINGS,
    CAMERA_PRESETS,
} from '../utils/worldCameraConfig';
import {
    GLOBE_RADIUS,
    TRACK_RADIUS,
    TUNNEL_RANGE,
    STATIONS,
    TRACK_GEMS,
    getTrackFrame,
    normalizeU,
    shortestDeltaU,
} from '../utils/worldGeometry';
import { buildWorldTextures } from '../utils/realisticTextures';

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function loadSavedCameraSettings() {
    if (typeof window === 'undefined') return DEFAULT_CAMERA_SETTINGS;
    try {
        const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!raw) return DEFAULT_CAMERA_SETTINGS;
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_CAMERA_SETTINGS, ...parsed };
    } catch {
        return DEFAULT_CAMERA_SETTINGS;
    }
}

// Internal 60 FPS Smooth Train Simulation & Cave-Aware 4-Mode Camera Rig
const WorldSimulation = ({
    simRef,
    controlsRef,
    showHeroWelcome,
    gameMode,
    cameraMode,
    cardOpen,
    collectedGemsRef,
    onArriveAutoStation,
    onDockGameStation,
    onCollectGem,
    onHudUpdate,
    onProximityChange,
}) => {
    const cameraUpRef = useRef(new THREE.Vector3(0, 1, 0));
    const lookAtRef = useRef(new THREE.Vector3());
    const initializedCam = useRef(false);
    const dockedLockRef = useRef(0);

    const tmpDesiredCam = useRef(new THREE.Vector3());
    const tmpHoriz = useRef(new THREE.Vector3());
    const tmpLookTarget = useRef(new THREE.Vector3());
    const tmpRight = useRef(new THREE.Vector3());
    const tmpCabLookDir = useRef(new THREE.Vector3());

    useFrame((state, delta) => {
        const { camera, size } = state;
        const dt = Math.min(delta, 0.05);
        const sim = simRef.current;
        const smoothK = THREE.MathUtils.clamp(sim.smoothness || 1.0, 0.5, 1.6);

        if (showHeroWelcome) {
            // Silky gentle orbital showcase while greeting card is displayed
            sim.speed = THREE.MathUtils.lerp(sim.speed, 0.014, 1 - Math.exp(-3.2 * dt));
            sim.u = normalizeU(sim.u + sim.speed * dt);
        } else if (!gameMode) {
            // AUTO-TOUR MODE (Silky smooth departure and station approach)
            if (sim.autoMoving && sim.targetU !== null) {
                const diff = shortestDeltaU(sim.u, sim.targetU);
                if (Math.abs(diff) < 0.0012) {
                    sim.u = normalizeU(sim.targetU);
                    sim.speed = 0;
                    sim.autoMoving = false;
                    sim.targetU = null;
                    if (sim.pendingStationIdx !== null) {
                        const arrived = sim.pendingStationIdx;
                        sim.pendingStationIdx = null;
                        dockedLockRef.current = arrived;
                        onArriveAutoStation(arrived);
                    }
                } else {
                    const maxCruise = 0.055;
                    const desiredSpeed =
                        Math.sign(diff) * Math.min(maxCruise, Math.max(0.009, Math.abs(diff) * 2.35));
                    sim.speed = THREE.MathUtils.lerp(sim.speed, desiredSpeed, 1 - Math.exp(-4.5 * dt));
                    sim.u = normalizeU(sim.u + sim.speed * dt);
                }
            } else {
                sim.speed = THREE.MathUtils.lerp(sim.speed, 0, 1 - Math.exp(-5.0 * dt));
            }
        } else {
            // GAME MODE (Fluid Throttle / Brake Physics + Coins + Docking)
            if (sim.autoMoving && sim.targetU !== null) {
                const diff = shortestDeltaU(sim.u, sim.targetU);
                if (Math.abs(diff) < 0.0012) {
                    sim.u = normalizeU(sim.targetU);
                    sim.speed = 0;
                    sim.autoMoving = false;
                    sim.targetU = null;
                    if (sim.pendingStationIdx !== null) {
                        const docked = sim.pendingStationIdx;
                        sim.pendingStationIdx = null;
                        dockedLockRef.current = docked;
                        onDockGameStation(docked);
                    }
                } else {
                    const desiredSpeed =
                        Math.sign(diff) * Math.min(0.048, Math.max(0.011, Math.abs(diff) * 2.8));
                    sim.speed = THREE.MathUtils.lerp(sim.speed, desiredSpeed, 1 - Math.exp(-5.2 * dt));
                    sim.u = normalizeU(sim.u + sim.speed * dt);
                }
            } else {
                const ctrl = controlsRef.current;
                const boost = Boolean(ctrl.boost);
                sim.turboActive = boost && ctrl.throttle;

                if (ctrl.throttle) {
                    const targetTop = boost ? 0.094 : 0.064;
                    sim.speed = THREE.MathUtils.lerp(
                        sim.speed,
                        targetTop,
                        1 - Math.exp(-(boost ? 3.8 : 2.8) * dt)
                    );
                } else if (ctrl.brake) {
                    if (sim.speed > 0.002) {
                        sim.speed = THREE.MathUtils.lerp(sim.speed, 0, 1 - Math.exp(-6.2 * dt));
                    } else {
                        sim.speed = THREE.MathUtils.lerp(sim.speed, -0.042, 1 - Math.exp(-2.8 * dt));
                    }
                } else {
                    sim.speed *= Math.exp(-1.15 * dt);
                    if (Math.abs(sim.speed) < 0.0004) sim.speed = 0;
                }

                sim.u = normalizeU(sim.u + sim.speed * dt);

                // Collect gold track medallions
                for (let i = 0; i < TRACK_GEMS.length; i++) {
                    const gem = TRACK_GEMS[i];
                    if (!collectedGemsRef.current.has(gem.id)) {
                        if (Math.abs(shortestDeltaU(sim.u, gem.u)) < 0.016) {
                            onCollectGem(gem);
                        }
                    }
                }

                // Station proximity detection & clean stop docking
                let nearestIdx = 0;
                let nearestDist = 999;
                for (let i = 0; i < STATIONS.length; i++) {
                    const d = Math.abs(shortestDeltaU(sim.u, STATIONS[i].u));
                    if (d < nearestDist) {
                        nearestDist = d;
                        nearestIdx = i;
                    }
                }

                const inZone = nearestDist < 0.025;
                if (
                    dockedLockRef.current !== null &&
                    Math.abs(shortestDeltaU(sim.u, STATIONS[dockedLockRef.current].u)) > 0.036
                ) {
                    dockedLockRef.current = null;
                }

                if (
                    inZone &&
                    dockedLockRef.current !== nearestIdx &&
                    Math.abs(sim.speed) < 0.0055 &&
                    !ctrl.throttle &&
                    !ctrl.brake
                ) {
                    dockedLockRef.current = nearestIdx;
                    onDockGameStation(nearestIdx);
                }

                onProximityChange(nearestIdx, inZone);
            }
        }

        // Throttled HUD updates
        sim.lastHudTick += dt;
        if (sim.lastHudTick > 0.09) {
            sim.lastHudTick = 0;
            onHudUpdate(sim.u, Math.round(Math.abs(sim.speed) * 2400), sim.autoMoving);
        }

        // Cave / Tunnel immersion blend (smooth 0..1 when train & trailing camera travel inside cavern)
        const leadIn = 0.016;
        const trailOut = 0.034;
        const inCaveSpan = sim.u >= TUNNEL_RANGE.start - leadIn && sim.u <= TUNNEL_RANGE.end + trailOut;
        let caveTarget = 0;
        if (inCaveSpan) {
            const enterProg = (sim.u - (TUNNEL_RANGE.start - leadIn)) / 0.016;
            const exitProg = (TUNNEL_RANGE.end + trailOut - sim.u) / 0.018;
            caveTarget = THREE.MathUtils.clamp(Math.min(enterProg, exitProg), 0, 1);
        }
        sim.tunnelBlend = THREE.MathUtils.lerp(sim.tunnelBlend || 0, caveTarget, 1 - Math.exp(-5.0 * dt));
        const caveT = sim.tunnelBlend;

        const frame = getTrackFrame(sim.u, TRACK_RADIUS);
        const isDesktop = size.width >= 768;

        // Smooth Dynamic Camera Framing, Inside-Engine Cab View, and Cave Entry
        if (showHeroWelcome) {
            cameraUpRef.current.lerp(WORLD_UP, 1 - Math.exp(-4.0 * dt)).normalize();
            camera.up.copy(cameraUpRef.current);

            const desired = isDesktop
                ? tmpDesiredCam.current.set(16.5, 5.0, 14.5)
                : tmpDesiredCam.current.set(16.0, 4.5, 19.5);
            camera.position.lerp(desired, 1 - Math.exp(-3.6 * dt));

            const lookTarget = isDesktop
                ? tmpLookTarget.current.set(-4.2, -0.4, 0)
                : tmpLookTarget.current.set(0, -3.6, 0);
            lookAtRef.current.lerp(lookTarget, 1 - Math.exp(-4.0 * dt));
            camera.lookAt(lookAtRef.current);

            if (Math.abs(camera.fov - 44) > 0.05 || Math.abs(camera.near - 0.1) > 0.005) {
                camera.fov = THREE.MathUtils.lerp(camera.fov, 44, 1 - Math.exp(-4.0 * dt));
                camera.near = THREE.MathUtils.lerp(camera.near, 0.1, 1 - Math.exp(-4.0 * dt));
                camera.updateProjectionMatrix();
            }
        } else if (cameraMode === 'cab') {
            // INSIDE ENGINE CAB VIEW (Seated inside open locomotive footplate looking over boiler & stack!)
            cameraUpRef.current.lerp(frame.up, 1 - Math.exp(-7.5 * smoothK * dt)).normalize();
            camera.up.copy(cameraUpRef.current);

            const cabPos = tmpDesiredCam.current
                .copy(frame.position)
                .addScaledVector(frame.up, 0.39)
                .addScaledVector(frame.fwd, -0.175);

            camera.position.lerp(cabPos, 1 - Math.exp(-12.0 * smoothK * dt));

            // Allow gentle look-around yaw/pitch from driver seat
            const glanceYaw = THREE.MathUtils.clamp(sim.camYawOffset - DEFAULT_CAMERA_SETTINGS.camYawOffset, -0.95, 0.95);
            const glancePitch = THREE.MathUtils.clamp(sim.camPitchOffset - DEFAULT_CAMERA_SETTINGS.camPitchOffset, -0.25, 0.45);

            tmpCabLookDir.current
                .copy(frame.fwd)
                .addScaledVector(frame.right, Math.sin(glanceYaw) * 0.85)
                .addScaledVector(frame.up, glancePitch * 0.65 - 0.04)
                .normalize();

            const cabLook = tmpLookTarget.current
                .copy(cabPos)
                .addScaledVector(tmpCabLookDir.current, 3.8);

            lookAtRef.current.lerp(cabLook, 1 - Math.exp(-12.0 * smoothK * dt));
            camera.lookAt(lookAtRef.current);

            const targetFov = THREE.MathUtils.clamp(sim.camFov || 68, 44, 82);
            if (Math.abs(camera.fov - targetFov) > 0.05 || Math.abs(camera.near - 0.035) > 0.004) {
                camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6.0 * dt));
                camera.near = THREE.MathUtils.lerp(camera.near, 0.035, 1 - Math.exp(-8.0 * dt));
                camera.updateProjectionMatrix();
            }
        } else if (cameraMode === 'follow') {
            if (!initializedCam.current) {
                cameraUpRef.current.copy(frame.up);
                lookAtRef.current.copy(frame.position);
                initializedCam.current = true;
            } else {
                cameraUpRef.current.lerp(frame.up, 1 - Math.exp(-5.0 * smoothK * dt)).normalize();
            }
            camera.up.copy(cameraUpRef.current);

            // Blend seamlessly INTO the hollow cave bore behind the train when passing through TUNNEL_RANGE!
            const baseDist = (sim.camDistance || 3.1) + (cardOpen && isDesktop ? 1.15 : 0);
            const baseYaw = sim.camYawOffset ?? 0.42;
            const basePitch = sim.camPitchOffset ?? 0.28;
            const baseFov = sim.camFov || 56;

            const effDist = THREE.MathUtils.lerp(baseDist, 1.15, caveT);
            const effYaw = THREE.MathUtils.lerp(baseYaw, 0.05, caveT);
            const effPitch = THREE.MathUtils.lerp(basePitch, 0.16, caveT);
            const effFov = THREE.MathUtils.lerp(baseFov, Math.max(baseFov, 70), caveT);

            const horiz = tmpHoriz.current
                .copy(frame.fwd)
                .multiplyScalar(-Math.cos(effYaw))
                .addScaledVector(frame.right, Math.sin(effYaw))
                .normalize();

            const camOffsetDir = horiz
                .multiplyScalar(Math.cos(effPitch))
                .addScaledVector(frame.up, Math.sin(effPitch))
                .normalize();

            const camAnchorLift = THREE.MathUtils.lerp(0.32, 0.34, caveT);
            const desired = tmpDesiredCam.current
                .copy(frame.position)
                .addScaledVector(frame.up, camAnchorLift)
                .addScaledVector(camOffsetDir, effDist);

            // Allow low cave interior passage (minRadius lowers inside cavern instead of bumping into mountain roof)
            const minSafeRadius = THREE.MathUtils.lerp(GLOBE_RADIUS + 0.46, TRACK_RADIUS + 0.34, caveT);
            if (desired.length() < minSafeRadius) {
                desired.normalize().multiplyScalar(minSafeRadius);
            }

            camera.position.lerp(desired, 1 - Math.exp(-5.8 * smoothK * dt));

            const lookTarget = tmpLookTarget.current
                .copy(frame.position)
                .addScaledVector(frame.up, THREE.MathUtils.lerp(0.30, 0.28, caveT))
                .addScaledVector(frame.fwd, THREE.MathUtils.lerp(0.55, 1.15, caveT));

            if (cardOpen && isDesktop && caveT < 0.2) {
                tmpRight.current.crossVectors(frame.fwd, frame.up).normalize();
                lookTarget.addScaledVector(tmpRight.current, 1.25 * (1 - caveT));
            }

            lookAtRef.current.lerp(lookTarget, 1 - Math.exp(-7.2 * smoothK * dt));
            camera.lookAt(lookAtRef.current);

            const targetNear = THREE.MathUtils.lerp(0.1, 0.035, caveT);
            if (Math.abs(camera.fov - effFov) > 0.05 || Math.abs(camera.near - targetNear) > 0.004) {
                camera.fov = THREE.MathUtils.lerp(camera.fov, effFov, 1 - Math.exp(-5.5 * dt));
                camera.near = THREE.MathUtils.lerp(camera.near, targetNear, 1 - Math.exp(-6.0 * dt));
                camera.updateProjectionMatrix();
            }
        } else {
            // 'orbit' Free Planet Exploration
            cameraUpRef.current.lerp(WORLD_UP, 1 - Math.exp(-4.5 * dt)).normalize();
            camera.up.copy(cameraUpRef.current);
            const orbitFov = sim.camFov || 46;
            if (Math.abs(camera.fov - orbitFov) > 0.05 || Math.abs(camera.near - 0.1) > 0.005) {
                camera.fov = THREE.MathUtils.lerp(camera.fov, orbitFov, 1 - Math.exp(-5.0 * dt));
                camera.near = THREE.MathUtils.lerp(camera.near, 0.1, 1 - Math.exp(-5.0 * dt));
                camera.updateProjectionMatrix();
            }
        }
    });

    return null;
};

class WebGLErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() {
        return { hasError: true };
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#19162D] p-6 text-center text-[#F1DDB5]">
                    <Globe size={48} className="mb-4 text-[#F4CF57]" />
                    <h2 className="text-xl font-semibold">3D WebGL Renderer Unavailable</h2>
                    <p className="mt-2 max-w-md text-sm text-[#F1DDB5]/75">
                        Your browser or hardware settings disabled WebGL. Try enabling hardware acceleration or return to the main portfolio.
                    </p>
                    <Link
                        to="/"
                        className="mt-6 rounded-full bg-[#F1DDB5] px-5 py-2.5 text-sm font-semibold text-[#19162D] hover:bg-[#FFFAF0]"
                    >
                        Return to Portfolio
                    </Link>
                </div>
            );
        }
        return this.props.children;
    }
}

const World3DPage = () => {
    const [showHeroWelcome, setShowHeroWelcome] = useState(true);
    const [gameMode, setGameMode] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [cameraSettings, setCameraSettings] = useState(loadSavedCameraSettings);
    const [pedalState, setPedalState] = useState({ throttle: false, brake: false, boost: false });

    const textures = useMemo(() => buildWorldTextures(), []);
    useEffect(() => {
        return () => {
            Object.values(textures).forEach((tex) => tex?.dispose?.());
        };
    }, [textures]);

    const [activeStationIdx, setActiveStationIdx] = useState(0);
    const [cardOpen, setCardOpen] = useState(false);
    const [visitedStations, setVisitedStations] = useState(() => new Set([0]));
    const [collectedGems, setCollectedGems] = useState(() => new Set());

    const [hudSpeed, setHudSpeed] = useState(0);
    const [isMoving, setIsMoving] = useState(false);
    const [nearestIdx, setNearestIdx] = useState(0);
    const [inZone, setInZone] = useState(true);
    const [toastMsg, setToastMsg] = useState(null);
    const [burstEvent, setBurstEvent] = useState(null);
    const [mailFlights, setMailFlights] = useState([]);

    const simRef = useRef({
        u: STATIONS[0].u,
        speed: 0,
        targetU: null,
        pendingStationIdx: null,
        autoMoving: false,
        turboActive: false,
        tunnelBlend: 0,
        camYawOffset: cameraSettings.camYawOffset,
        camPitchOffset: cameraSettings.camPitchOffset,
        camDistance: cameraSettings.camDistance,
        camFov: cameraSettings.camFov,
        smoothness: cameraSettings.smoothness,
        lastHudTick: 0,
    });

    // Sync live camera settings into simulation loop immediately
    useEffect(() => {
        simRef.current.camDistance = cameraSettings.camDistance;
        simRef.current.camFov = cameraSettings.camFov;
        simRef.current.camPitchOffset = cameraSettings.camPitchOffset;
        simRef.current.camYawOffset = cameraSettings.camYawOffset;
        simRef.current.smoothness = cameraSettings.smoothness;
    }, [cameraSettings]);

    const controlsRef = useRef({
        throttle: false,
        brake: false,
        boost: false,
    });

    const collectedGemsRef = useRef(collectedGems);
    const visitedStationsRef = useRef(visitedStations);

    useEffect(() => {
        collectedGemsRef.current = collectedGems;
    }, [collectedGems]);

    useEffect(() => {
        visitedStationsRef.current = visitedStations;
    }, [visitedStations]);

    const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0, moved: false });

    const showFloatingNotice = useCallback((msg, duration = 2400) => {
        setToastMsg(msg);
        setTimeout(() => {
            setToastMsg((prev) => (prev === msg ? null : prev));
        }, duration);
    }, []);

    const handleSaveCameraSettings = useCallback(() => {
        try {
            window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(cameraSettings));
            setSettingsOpen(false);
            showFloatingNotice('Camera settings saved!', 2200);
        } catch {
            showFloatingNotice('Settings applied for this session.', 2000);
        }
    }, [cameraSettings, showFloatingNotice]);

    const handleResetCameraSettings = useCallback(() => {
        setCameraSettings(DEFAULT_CAMERA_SETTINGS);
        try {
            window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
        } catch {
            // ignore storage errors
        }
        showFloatingNotice('Reset to default camera.', 1800);
    }, [showFloatingNotice]);

    const setControlFlag = useCallback((key, active) => {
        if (active) {
            simRef.current.autoMoving = false;
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
                setCardOpen(false);
            }
        }
        controlsRef.current[key] = active;
        setPedalState((prev) => (prev[key] === active ? prev : { ...prev, [key]: active }));
    }, []);

    const driveToStation = useCallback(
        (idx) => {
            setShowHeroWelcome(false);
            const target = STATIONS[idx];
            if (!target) return;

            if (Math.abs(shortestDeltaU(simRef.current.u, target.u)) < 0.008 && !simRef.current.autoMoving) {
                setActiveStationIdx(idx);
                setVisitedStations((prev) => new Set(prev).add(idx));
                setCardOpen(true);
                return;
            }

            simRef.current.targetU = target.u;
            simRef.current.pendingStationIdx = idx;
            simRef.current.autoMoving = true;
            setActiveStationIdx(idx);
            setCardOpen(false);
            showFloatingNotice(`Express bound for ${target.name} (${target.section})...`, 1800);
        },
        [showFloatingNotice]
    );

    const handleArriveAutoStation = useCallback(
        (idx) => {
            const st = STATIONS[idx];
            setActiveStationIdx(idx);
            setVisitedStations((prev) => new Set(prev).add(idx));
            setCardOpen(true);
            setBurstEvent({ u: st.u, color: '#F4CF57', time: performance.now() });
            showFloatingNotice(`Arrived: ${st.name} — ${st.section}`, 2000);
        },
        [showFloatingNotice]
    );

    const handleDockGameStation = useCallback(
        (idx) => {
            const st = STATIONS[idx];
            setActiveStationIdx(idx);
            setCardOpen(true);
            setBurstEvent({ u: st.u, color: '#F4CF57', time: performance.now() });

            if (!visitedStationsRef.current.has(idx)) {
                const nextVisited = new Set(visitedStationsRef.current);
                nextVisited.add(idx);
                setVisitedStations(nextVisited);
                showFloatingNotice(`Unlocked ${st.section} Station!`, 2400);
            } else {
                showFloatingNotice(`Docked at ${st.name}`, 1800);
            }
        },
        [showFloatingNotice]
    );

    const handleCollectGem = useCallback(
        (gem) => {
            const next = new Set(collectedGemsRef.current);
            if (next.has(gem.id)) return;
            next.add(gem.id);
            collectedGemsRef.current = next;
            setCollectedGems(next);
            setBurstEvent({ u: gem.u, color: '#F4CF57', time: performance.now() });

            if (next.size === TRACK_GEMS.length) {
                showFloatingNotice('All 18 Coins Collected!', 3200);
            }
        },
        [showFloatingNotice]
    );

    const handleExploreFromHero = useCallback(() => {
        setShowHeroWelcome(false);
        setGameMode(false);
        driveToStation(1);
    }, [driveToStation]);

    const handleStartGameFromHero = useCallback(() => {
        setShowHeroWelcome(false);
        setGameMode(true);
        if (cameraSettings.cameraMode === 'orbit') {
            setCameraSettings((prev) => ({ ...prev, preset: 'near', cameraMode: 'follow', camDistance: 2.6, camFov: 56 }));
        }
        setCardOpen(false);
        simRef.current.autoMoving = false;
        simRef.current.speed = 0;
        showFloatingNotice('Drive with Accelerator & Brake · Collect all Coins!', 2800);
    }, [cameraSettings.cameraMode, showFloatingNotice]);

    const handleStationButton = useCallback(
        (idx) => {
            driveToStation(idx);
        },
        [driveToStation]
    );

    const handleNextStation = useCallback(() => {
        const nextIdx = (activeStationIdx + 1) % STATIONS.length;
        driveToStation(nextIdx);
    }, [activeStationIdx, driveToStation]);

    const handlePrevStation = useCallback(() => {
        const prevIdx = (activeStationIdx - 1 + STATIONS.length) % STATIONS.length;
        driveToStation(prevIdx);
    }, [activeStationIdx, driveToStation]);

    const handlePostcardSent = useCallback(() => {
        const flightId = Date.now() + Math.random();
        setMailFlights((prev) => [...prev, { id: flightId }]);
        showFloatingNotice('Air-Mail Postcard launched from Signal Overlook!', 3000);
        setTimeout(() => {
            setMailFlights((prev) => prev.filter((f) => f.id !== flightId));
        }, 4200);
    }, [showFloatingNotice]);

    const triggerDockAssist = useCallback(() => {
        if (!inZone) return;
        const st = STATIONS[nearestIdx];
        simRef.current.targetU = st.u;
        simRef.current.pendingStationIdx = nearestIdx;
        simRef.current.autoMoving = true;
    }, [inZone, nearestIdx]);

    const cycleCameraPreset = useCallback(() => {
        const currentKey =
            cameraSettings.cameraMode === 'follow'
                ? cameraSettings.preset === 'wide'
                    ? 'wide'
                    : 'near'
                : cameraSettings.cameraMode === 'cab'
                    ? 'cab'
                    : 'orbit';

        const order = ['near', 'wide', 'cab', 'orbit'];
        const nextId = order[(order.indexOf(currentKey) + 1) % order.length];
        const preset = CAMERA_PRESETS.find((p) => p.id === nextId) || CAMERA_PRESETS[0];

        setCameraSettings((prev) => ({
            ...prev,
            preset: preset.id,
            cameraMode: preset.cameraMode,
            camDistance: preset.camDistance,
            camFov: preset.camFov,
            camPitchOffset: preset.camPitchOffset,
            camYawOffset: preset.camYawOffset,
        }));
        showFloatingNotice(`Camera: ${preset.label}`, 1600);
    }, [cameraSettings.cameraMode, cameraSettings.preset, showFloatingNotice]);

    const handleResetJourney = useCallback(() => {
        simRef.current.u = STATIONS[0].u;
        simRef.current.speed = 0;
        simRef.current.autoMoving = false;
        simRef.current.targetU = null;
        setActiveStationIdx(0);
        setCardOpen(false);
        setShowHeroWelcome(true);
        setGameMode(false);
        setVisitedStations(new Set([0]));
        setCollectedGems(new Set());
        setControlFlag('throttle', false);
        setControlFlag('brake', false);
        setControlFlag('boost', false);
    }, [setControlFlag]);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

            if (e.code === 'KeyW' || e.code === 'ArrowUp') {
                if (gameMode) {
                    e.preventDefault();
                    setControlFlag('throttle', true);
                }
            } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
                if (gameMode) {
                    e.preventDefault();
                    setControlFlag('brake', true);
                }
            } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') {
                if (gameMode) {
                    e.preventDefault();
                    setControlFlag('boost', true);
                }
            } else if (e.code === 'KeyE' || e.code === 'Enter') {
                if (gameMode && inZone) {
                    e.preventDefault();
                    triggerDockAssist();
                }
            } else if (e.code === 'KeyC') {
                cycleCameraPreset();
            }
        };

        const onKeyUp = (e) => {
            if (e.code === 'KeyW' || e.code === 'ArrowUp') {
                setControlFlag('throttle', false);
            } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
                setControlFlag('brake', false);
            } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') {
                setControlFlag('boost', false);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, [gameMode, inZone, triggerDockAssist, cycleCameraPreset, setControlFlag]);

    const toggleGameMode = () => {
        setShowHeroWelcome(false);
        const nextMode = !gameMode;
        setGameMode(nextMode);
        simRef.current.autoMoving = false;
        simRef.current.speed = 0;
        setControlFlag('throttle', false);
        setControlFlag('brake', false);
        setControlFlag('boost', false);

        if (nextMode) {
            setCardOpen(false);
            if (cameraSettings.cameraMode === 'orbit') {
                setCameraSettings((prev) => ({ ...prev, preset: 'near', cameraMode: 'follow', camDistance: 2.6 }));
            }
            showFloatingNotice('Game Mode Active! Use Accelerator & Brake to drive & collect coins.', 2800);
        } else {
            showFloatingNotice('Auto-Tour Mode — Tap any station on the Split-Flap Board!', 2200);
        }
    };

    const handlePointerDown = (e) => {
        if ((cameraSettings.cameraMode !== 'follow' && cameraSettings.cameraMode !== 'cab') || showHeroWelcome) {
            return;
        }
        dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    };

    const handlePointerMove = (e) => {
        if (!dragRef.current.dragging || showHeroWelcome) return;
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 1.5) dragRef.current.moved = true;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;

        simRef.current.camYawOffset = THREE.MathUtils.clamp(
            simRef.current.camYawOffset - dx * 0.008,
            -Math.PI,
            Math.PI
        );
        simRef.current.camPitchOffset = THREE.MathUtils.clamp(
            simRef.current.camPitchOffset + dy * 0.006,
            -0.12,
            1.18
        );
    };

    const handlePointerUp = () => {
        if (dragRef.current.dragging && dragRef.current.moved) {
            const yaw = Number(simRef.current.camYawOffset.toFixed(2));
            const pitch = Number(simRef.current.camPitchOffset.toFixed(2));
            setCameraSettings((prev) => ({
                ...prev,
                preset: 'custom',
                camYawOffset: yaw,
                camPitchOffset: pitch,
            }));
        }
        dragRef.current.dragging = false;
        dragRef.current.moved = false;
    };

    const handleWheel = (e) => {
        if (cameraSettings.cameraMode !== 'follow' || showHeroWelcome) return;
        const nextDist = THREE.MathUtils.clamp(
            simRef.current.camDistance + e.deltaY * 0.004,
            1.2,
            10.5
        );
        simRef.current.camDistance = nextDist;
        setCameraSettings((prev) => ({
            ...prev,
            preset: 'custom',
            camDistance: Number(nextDist.toFixed(2)),
        }));
    };

    const handleProximityChange = useCallback((idx, zone) => {
        setNearestIdx((prev) => (prev === idx ? prev : idx));
        setInZone((prev) => (prev === zone ? prev : zone));
    }, []);

    const handleHudUpdate = useCallback((_, speedVal, movingFlag) => {
        setHudSpeed(speedVal);
        setIsMoving(movingFlag || speedVal > 2);
    }, []);

    return (
        <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#19162D] text-[#F1DDB5] select-none">
            <SEO
                pageTitle="3D Planet Express | Uday Kiran Vempati"
                pageDescription="Explore Uday Kiran Vempati's interactive 3D miniature globe world — ride the express train from station to station across Home, About, Projects, Skills, Honors & Contact."
            />

            {/* FULLSCREEN 3D WORLD CANVAS */}
            <div
                className="h-full w-full"
                style={{ touchAction: 'none' }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onWheel={handleWheel}
            >
                <WebGLErrorBoundary>
                    <Canvas
                        shadows
                        dpr={typeof window !== 'undefined' && window.innerWidth < 768 ? [1, 1.35] : [1, 1.75]}
                        camera={{ position: [16.5, 5.0, 14.5], fov: 44, near: 0.1, far: 250 }}
                        gl={{
                            antialias: true,
                            powerPreference: 'high-performance',
                            toneMapping: THREE.ACESFilmicToneMapping,
                            toneMappingExposure: 1.08,
                        }}
                    >
                        <Suspense fallback={null}>
                            {/* Non-blocking HDR Reflections for steel rails, brass dome & turquoise ocean */}
                            <Suspense fallback={null}>
                                <Environment files="/assets/potsdamer_platz_1k.hdr" environmentIntensity={0.32} />
                            </Suspense>

                            {/* Warm Twilight Sunset Lighting Rig */}
                            <ambientLight intensity={0.46} color="#E9D5FF" />
                            <hemisphereLight skyColor="#FFD8A8" groundColor="#4A2547" intensity={0.62} />
                            <directionalLight
                                position={[24, 16, 20]}
                                intensity={2.05}
                                color="#FFF3D6"
                                castShadow
                                shadow-mapSize-width={1024}
                                shadow-mapSize-height={1024}
                            />
                            <directionalLight
                                position={[-22, -10, -18]}
                                intensity={0.65}
                                color="#EE8AA8"
                            />

                            {/* Cosmic Twilight Sky Dome, Sunset Halo, Stars & Cratered Moon */}
                            <SpaceBackdrop textures={textures} />

                            {/* Miniature Planet, Turquoise Ocean, Hollow Cave Tunnel, Realistic Tracks & Stations */}
                            <GlobeTerrain
                                textures={textures}
                                activeStationIndex={activeStationIdx}
                                visitedStations={visitedStations}
                                onSelectStation={handleStationButton}
                                mailFlights={mailFlights}
                            />

                            {/* Crimson Heritage Steam Express & Open Cab Interior */}
                            <HeroTrain simRef={simRef} textures={textures} />

                            {/* Game Mode Gold Medallion Coins */}
                            <TrackCollectibles
                                gameMode={gameMode}
                                collectedGems={collectedGems}
                                burstEvent={burstEvent}
                            />

                            {/* Smooth Physics, Cave-Entry Rig & Multi-Mode Camera */}
                            <WorldSimulation
                                simRef={simRef}
                                controlsRef={controlsRef}
                                showHeroWelcome={showHeroWelcome}
                                gameMode={gameMode}
                                cameraMode={cameraSettings.cameraMode}
                                cardOpen={cardOpen}
                                collectedGemsRef={collectedGemsRef}
                                onArriveAutoStation={handleArriveAutoStation}
                                onDockGameStation={handleDockGameStation}
                                onCollectGem={handleCollectGem}
                                onHudUpdate={handleHudUpdate}
                                onProximityChange={handleProximityChange}
                            />

                            {cameraSettings.cameraMode === 'orbit' && !showHeroWelcome && (
                                <OrbitControls
                                    makeDefault
                                    enablePan={false}
                                    minDistance={9.8}
                                    maxDistance={32}
                                    enableDamping
                                    dampingFactor={0.07}
                                />
                            )}
                        </Suspense>
                    </Canvas>
                </WebGLErrorBoundary>
            </div>

            {/* TOP-LEFT PILL: PORTFOLIO */}
            <Link
                to="/"
                className="fixed left-3 top-3 sm:left-5 sm:top-4 z-50 inline-flex h-[40px] sm:min-h-[42px] items-center gap-1.5 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 px-3 sm:px-4 text-xs sm:text-sm font-medium text-[#F1DDB5] backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45),inset_0_1px_0_rgba(255,250,240,0.2)] transition-transform hover:-translate-y-0.5"
            >
                <ArrowLeft size={15} />
                <span>Portfolio</span>
            </Link>

            {/* TOP-CENTER MECHANICAL SPLIT-FLAP DEPARTURE BOARD */}
            {!showHeroWelcome && (
                <SplitFlapBoard
                    stationIndex={activeStationIdx}
                    isMoving={isMoving}
                    gameMode={gameMode}
                    onPrev={handlePrevStation}
                    onNext={handleNextStation}
                    onToggleCard={() => setCardOpen((o) => !o)}
                />
            )}

            {/* TOP-RIGHT PILL: CAMERA SETTINGS, TEXT VIEW & RESUME (Zero Sound Buttons!) */}
            <div className="fixed right-3 top-3 sm:right-5 sm:top-4 z-50 flex items-center gap-1.5 sm:gap-2">
                {!showHeroWelcome && (
                    <button
                        type="button"
                        onClick={() => setSettingsOpen((o) => !o)}
                        title="Camera & 3D Settings"
                        aria-label="Open 3D camera settings"
                        className={`inline-flex h-[40px] sm:min-h-[42px] items-center gap-1.5 rounded-full border px-3 sm:px-3.5 text-xs font-semibold backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45)] transition-all ${
                            settingsOpen
                                ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D]'
                                : 'border-[#FFFAF0]/16 bg-[#1C1A3D]/68 text-[#F1DDB5] hover:bg-[#1C1A3D]/90'
                        }`}
                    >
                        <Sliders size={14} className={settingsOpen ? 'text-[#19162D]' : 'text-[#F4CF57]'} />
                        <span>Settings</span>
                    </button>
                )}

                <Link
                    to="/3d-world/text"
                    title="Accessible Text Reader View"
                    className="inline-flex h-[40px] sm:min-h-[42px] items-center gap-1.5 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 px-3 sm:px-3.5 text-xs font-medium text-[#F1DDB5] backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45)] transition-transform hover:-translate-y-0.5"
                >
                    <BookOpen size={14} className="text-[#F4CF57]" />
                    <span className="hidden sm:inline">Text</span>
                </Link>

                <Link
                    to="/resume"
                    className="hidden md:inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 px-4 text-xs sm:text-sm font-medium text-[#F1DDB5] backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45)] transition-transform hover:-translate-y-0.5"
                >
                    <FileText size={14} className="text-[#F4CF57]" />
                    <span>Resume</span>
                </Link>
            </div>

            {/* OPENING FROSTED GLASS HERO WELCOME CARD */}
            {showHeroWelcome && (
                <HeroWelcomeCard
                    onExploreWorld={handleExploreFromHero}
                    onStartGameMode={handleStartGameFromHero}
                />
            )}

            {/* SLIM CENTERED GAME TELEMETRY STRIP (Replaces Left Side HUD Clutter) */}
            {gameMode && !showHeroWelcome && (
                <div className="pointer-events-none fixed left-1/2 top-[120px] sm:top-[84px] z-35 -translate-x-1/2">
                    <div className="flex items-center gap-3 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/78 px-3.5 py-1 text-[11px] font-semibold backdrop-blur-xl shadow-lg">
                        <span className="flex items-center gap-1 text-[#F1DDB5] tabular-nums">
                            <Gauge size={13} className="text-[#F4CF57]" />
                            {hudSpeed} km/h
                        </span>
                        <span className="h-3 w-px bg-[#F1DDB5]/20" />
                        <span className="flex items-center gap-1 text-[#F4CF57] tabular-nums">
                            <Coins size={12} />
                            {collectedGems.size}/{TRACK_GEMS.length}
                        </span>
                        <span className="h-3 w-px bg-[#F1DDB5]/20" />
                        <span className="flex items-center gap-1 text-[#9CC45A] tabular-nums">
                            <Trophy size={12} />
                            {visitedStations.size}/{STATIONS.length}
                        </span>
                    </div>
                </div>
            )}

            {/* CENTERED ARRIVAL / STATUS NOTICE */}
            {toastMsg && !showHeroWelcome && (
                <div className="pointer-events-none fixed left-1/2 top-[154px] sm:top-[118px] z-40 -translate-x-1/2">
                    <div className="flex items-center gap-2 rounded-full border border-[#F4CF57]/40 bg-[#1C1A3D]/90 px-4 py-1.5 text-xs font-semibold text-[#F1DDB5] shadow-[0_8px_30px_rgba(25,22,45,0.65)] backdrop-blur-xl whitespace-nowrap">
                        <Sparkles size={13} className="text-[#F4CF57]" />
                        <span>{toastMsg}</span>
                    </div>
                </div>
            )}

            {/* CENTERED STATION DOCK PROMPT IN GAME MODE */}
            {gameMode && !showHeroWelcome && inZone && !cardOpen && (
                <div className="fixed bottom-[144px] sm:bottom-24 left-1/2 z-40 -translate-x-1/2">
                    <button
                        type="button"
                        onClick={triggerDockAssist}
                        className="flex items-center gap-2 rounded-full border border-[#F4CF57]/70 bg-[#D2563E]/95 px-4 py-2 text-xs font-bold text-[#FFFAF0] shadow-xl backdrop-blur-md animate-pulse whitespace-nowrap hover:brightness-110 active:scale-95"
                    >
                        <MapPin size={14} />
                        <span>At {STATIONS[nearestIdx]?.name} · Open Station</span>
                    </button>
                </div>
            )}

            {/* MOBILE & TOUCH BOTTOM GAME CONTROLLERS: BRAKE (Left Thumb) & ACCELERATOR + TURBO (Right Thumb) */}
            {gameMode && !showHeroWelcome && !cardOpen && (
                <>
                    {/* Bottom-Left Pedal: BRAKE / REVERSE */}
                    <button
                        type="button"
                        style={{ touchAction: 'none' }}
                        onPointerDown={(e) => {
                            e.preventDefault();
                            e.currentTarget.setPointerCapture?.(e.pointerId);
                            setControlFlag('brake', true);
                        }}
                        onPointerUp={() => setControlFlag('brake', false)}
                        onPointerCancel={() => setControlFlag('brake', false)}
                        onLostPointerCapture={() => setControlFlag('brake', false)}
                        onContextMenu={(e) => e.preventDefault()}
                        className={`fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-45 flex min-h-[60px] min-w-[108px] sm:min-w-[126px] items-center justify-center gap-2 rounded-[22px] border px-4 py-2.5 shadow-[0_12px_32px_rgba(15,12,28,0.65)] backdrop-blur-xl transition-all select-none ${
                            pedalState.brake
                                ? 'scale-95 border-[#EE8AA8] bg-[#C2577A] text-[#FFFAF0]'
                                : 'border-[#FFFAF0]/20 bg-[#1C1A3D]/82 text-[#F1DDB5] hover:bg-[#1C1A3D]'
                        }`}
                        title="Hold S / Down Arrow to Brake or Reverse"
                    >
                        <OctagonAlert size={18} className={pedalState.brake ? 'text-[#FFFAF0]' : 'text-[#EE8AA8]'} />
                        <div className="text-left leading-tight">
                            <div className="text-xs font-bold uppercase tracking-wider">Brake</div>
                            <div className="text-[10px] opacity-75">Stop / Rev</div>
                        </div>
                    </button>

                    {/* Bottom-Right Pedals: TURBO & ACCELERATOR */}
                    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-45 flex items-end gap-2">
                        <button
                            type="button"
                            style={{ touchAction: 'none' }}
                            onPointerDown={(e) => {
                                e.preventDefault();
                                e.currentTarget.setPointerCapture?.(e.pointerId);
                                setControlFlag('boost', true);
                                setControlFlag('throttle', true);
                            }}
                            onPointerUp={() => {
                                setControlFlag('boost', false);
                                setControlFlag('throttle', false);
                            }}
                            onPointerCancel={() => {
                                setControlFlag('boost', false);
                                setControlFlag('throttle', false);
                            }}
                            onLostPointerCapture={() => {
                                setControlFlag('boost', false);
                                setControlFlag('throttle', false);
                            }}
                            onContextMenu={(e) => e.preventDefault()}
                            className={`flex min-h-[54px] flex-col items-center justify-center rounded-[18px] border px-3 py-2 shadow-xl backdrop-blur-xl transition-all select-none ${
                                pedalState.boost
                                    ? 'scale-95 border-[#FFFAF0] bg-[#F4CF57] text-[#19162D]'
                                    : 'border-[#F4CF57]/40 bg-[#1C1A3D]/82 text-[#F4CF57] hover:bg-[#F4CF57]/20'
                            }`}
                            title="Hold Shift for Turbo Speed"
                        >
                            <Flame size={16} />
                            <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider">Turbo</span>
                        </button>

                        <button
                            type="button"
                            style={{ touchAction: 'none' }}
                            onPointerDown={(e) => {
                                e.preventDefault();
                                e.currentTarget.setPointerCapture?.(e.pointerId);
                                setControlFlag('throttle', true);
                            }}
                            onPointerUp={() => setControlFlag('throttle', false)}
                            onPointerCancel={() => setControlFlag('throttle', false)}
                            onLostPointerCapture={() => setControlFlag('throttle', false)}
                            onContextMenu={(e) => e.preventDefault()}
                            className={`flex min-h-[60px] min-w-[120px] sm:min-w-[140px] items-center justify-center gap-2 rounded-[22px] border px-4 py-2.5 shadow-[0_12px_32px_rgba(15,12,28,0.65)] backdrop-blur-xl transition-all select-none ${
                                pedalState.throttle
                                    ? 'scale-95 border-[#FFFAF0] bg-[#D2563E] text-[#FFFAF0]'
                                    : 'border-[#D2563E]/65 bg-[#D2563E]/90 text-[#FFFAF0] hover:bg-[#D2563E]'
                            }`}
                            title="Hold W / Up Arrow to Accelerate"
                        >
                            <ArrowUp size={20} strokeWidth={2.5} />
                            <div className="text-left leading-tight">
                                <div className="text-xs font-bold uppercase tracking-wider">Accelerator</div>
                                <div className="text-[10px] opacity-85">Hold to Drive</div>
                            </div>
                        </button>
                    </div>
                </>
            )}

            {/* STATION DETAILS DRAWER (Only opens when user stops at or selects a station) */}
            {!showHeroWelcome && (
                <StationOverlayCard
                    stationIndex={activeStationIdx}
                    isOpen={cardOpen}
                    onClose={() => setCardOpen(false)}
                    onPrevStation={handlePrevStation}
                    onNextStation={handleNextStation}
                    onPostcardSent={handlePostcardSent}
                    gameMode={gameMode}
                    isStationInDockRange={inZone && nearestIdx === activeStationIdx}
                    isVisited={visitedStations.has(activeStationIdx)}
                />
            )}

            {/* CAMERA SETTINGS MODAL */}
            <WorldSettingsModal
                isOpen={settingsOpen}
                settings={cameraSettings}
                onUpdateSettings={setCameraSettings}
                onSaveSettings={handleSaveCameraSettings}
                onResetSettings={handleResetCameraSettings}
                onClose={() => setSettingsOpen(false)}
            />

            {/* BOTTOM FROSTED STATION & CAMERA DOCK (Raised cleanly above mobile pedals when in Game Mode!) */}
            {!showHeroWelcome && (
                <nav
                    aria-label="Planet Stations & Camera Controls"
                    className={`pointer-events-auto fixed left-1/2 z-40 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 sm:gap-2 rounded-[28px] sm:rounded-[32px] border border-[#FFFAF0]/16 bg-[#1C1A3D]/72 px-2 py-1.5 sm:px-3 sm:py-2 shadow-[0_16px_40px_rgba(25,22,45,0.65),inset_0_1px_0_rgba(255,250,240,0.22)] backdrop-blur-xl transition-all ${
                        gameMode && !cardOpen ? 'bottom-[78px] sm:bottom-5' : 'bottom-3 sm:bottom-5'
                    }`}
                >
                    {/* Station Circular Stop Buttons */}
                    <div className="relative flex items-center gap-1 sm:gap-1.5 overflow-x-auto px-0.5">
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-4 right-4 top-1/2 h-[1px] bg-[#F1DDB5]/18"
                        />
                        {STATIONS.map((st) => {
                            const active = activeStationIdx === st.index;
                            const visited = visitedStations.has(st.index);
                            return (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => handleStationButton(st.index)}
                                    title={`${st.code}: ${st.section} — ${st.name}`}
                                    aria-current={active ? 'location' : undefined}
                                    className={`relative z-10 flex h-9 w-9 sm:h-11 sm:w-auto sm:px-3.5 shrink-0 items-center justify-center gap-1.5 rounded-full font-mono text-[11px] sm:text-xs font-semibold transition-all duration-200 ${
                                        active
                                            ? 'bg-[#F1DDB5] text-[#19162D] shadow-[0_6px_16px_rgba(25,22,45,0.6)]'
                                            : 'bg-[#F1DDB5]/10 text-[#F1DDB5] hover:bg-[#F1DDB5]/20'
                                    }`}
                                >
                                    <span>{st.code}</span>
                                    <span className="hidden lg:inline font-sans text-xs">{st.section}</span>

                                    {visited && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#FFB347] shadow-[0_0_8px_#FFB347]"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="h-6 w-px bg-[#F1DDB5]/20 shrink-0 mx-0.5" aria-hidden="true" />

                    {/* Quick Camera Preset Cycle (Near / Long Width / Inside Engine / Orbit) */}
                    <button
                        type="button"
                        onClick={cycleCameraPreset}
                        title={`Switch Camera (Current: ${cameraSettings.cameraMode === 'cab' ? 'Inside Engine' : cameraSettings.cameraMode === 'orbit' ? 'Orbit' : cameraSettings.preset === 'wide' ? 'Long Width' : 'Near Train'})`}
                        className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border transition-all ${
                            cameraSettings.cameraMode === 'cab'
                                ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D]'
                                : cameraSettings.cameraMode === 'orbit'
                                    ? 'border-[#3FA39C] bg-[#3FA39C] text-[#FFFAF0]'
                                    : 'border-[#F1DDB5]/22 text-[#F1DDB5] hover:bg-[#F1DDB5]/15'
                        }`}
                    >
                        {cameraSettings.cameraMode === 'cab' ? (
                            <Eye size={16} />
                        ) : cameraSettings.cameraMode === 'orbit' ? (
                            <Globe size={16} />
                        ) : (
                            <Train size={16} />
                        )}
                    </button>

                    {/* Game Mode Toggle */}
                    <button
                        type="button"
                        onClick={toggleGameMode}
                        title={gameMode ? 'Switch to Auto-Tour Mode' : 'Play Express Game Mode'}
                        className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border transition-all ${
                            gameMode
                                ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D]'
                                : 'border-[#F1DDB5]/22 text-[#F1DDB5] hover:bg-[#F1DDB5]/15'
                        }`}
                    >
                        <Gamepad2 size={16} />
                    </button>

                    {/* Reset / Re-open Welcome Card */}
                    <button
                        type="button"
                        onClick={handleResetJourney}
                        title="Reset Journey"
                        className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-[#F1DDB5]/22 text-[#F1DDB5]/80 transition-all hover:bg-[#F1DDB5]/15"
                    >
                        <RotateCcw size={15} />
                    </button>
                </nav>
            )}
        </div>
    );
};

export default World3DPage;
