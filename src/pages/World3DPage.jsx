import React, { useState, useRef, useEffect, useCallback, useMemo, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import {
    ArrowLeft,
    Gamepad2,
    Globe,
    Train,
    Eye,
    Volume2,
    VolumeX,
    Sparkles,
    Trophy,
    Coins,
    Gauge,
    Flame,
    RotateCcw,
    ChevronUp,
    ChevronDown,
    Bell,
    MapPin,
    FileText,
    BookOpen,
} from 'lucide-react';
import SEO from '../components/public/SEO';
import SpaceBackdrop from '../components/world/SpaceBackdrop';
import GlobeTerrain from '../components/world/GlobeTerrain';
import HeroTrain from '../components/world/HeroTrain';
import TrackCollectibles from '../components/world/TrackCollectibles';
import StationOverlayCard from '../components/world/StationOverlayCard';
import SplitFlapBoard from '../components/world/SplitFlapBoard';
import HeroWelcomeCard from '../components/world/HeroWelcomeCard';
import {
    GLOBE_RADIUS,
    TRACK_RADIUS,
    STATIONS,
    TRACK_GEMS,
    getTrackFrame,
    normalizeU,
    shortestDeltaU,
} from '../utils/worldGeometry';
import { buildWorldTextures } from '../utils/realisticTextures';
import { worldAudio } from '../utils/worldAudio';

const WORLD_UP = new THREE.Vector3(0, 1, 0);

// Internal 60 FPS Simulation & 4-Mode Camera Rig inside Three.js Canvas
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
    const { camera, size } = useThree();
    const cameraUpRef = useRef(new THREE.Vector3(0, 1, 0));
    const lookAtRef = useRef(new THREE.Vector3());
    const initializedCam = useRef(false);
    const dockedLockRef = useRef(0);

    const tmpDesiredCam = useRef(new THREE.Vector3());
    const tmpHoriz = useRef(new THREE.Vector3());
    const tmpLookTarget = useRef(new THREE.Vector3());
    const tmpRight = useRef(new THREE.Vector3());

    useFrame((_, delta) => {
        const dt = Math.min(delta, 0.05);
        const sim = simRef.current;

        if (sim.hornTimer > 0) {
            sim.hornTimer = Math.max(0, sim.hornTimer - dt);
        }

        if (showHeroWelcome) {
            // Scenic continuous gentle cruise while viewing the Hero Glass Welcome Card
            sim.speed = THREE.MathUtils.lerp(sim.speed, 0.016, Math.min(1, dt * 3));
            sim.u = normalizeU(sim.u + sim.speed * dt);
        } else if (!gameMode) {
            // AUTO-TOUR MODE
            if (sim.autoMoving && sim.targetU !== null) {
                const diff = shortestDeltaU(sim.u, sim.targetU);
                if (Math.abs(diff) < 0.0014) {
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
                    const maxCruise = 0.056;
                    const desiredSpeed =
                        Math.sign(diff) * Math.min(maxCruise, Math.max(0.012, Math.abs(diff) * 2.5));
                    sim.speed = THREE.MathUtils.lerp(sim.speed, desiredSpeed, Math.min(1, dt * 5));
                    sim.u = normalizeU(sim.u + sim.speed * dt);
                }
            } else {
                sim.speed = THREE.MathUtils.lerp(sim.speed, 0, Math.min(1, dt * 6));
            }
        } else {
            // GAME MODE (Manual Arcade Throttle + Collectibles + Docking)
            if (sim.autoMoving && sim.targetU !== null) {
                const diff = shortestDeltaU(sim.u, sim.targetU);
                if (Math.abs(diff) < 0.0014) {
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
                        Math.sign(diff) * Math.min(0.048, Math.max(0.014, Math.abs(diff) * 3.0));
                    sim.speed = THREE.MathUtils.lerp(sim.speed, desiredSpeed, Math.min(1, dt * 6));
                    sim.u = normalizeU(sim.u + sim.speed * dt);
                }
            } else {
                const ctrl = controlsRef.current;
                const boost = Boolean(ctrl.boost);
                sim.turboActive = boost && ctrl.throttle;

                let accel = 0;
                if (ctrl.throttle) {
                    accel = boost ? 0.115 : 0.072;
                } else if (ctrl.brake) {
                    accel = sim.speed > 0.004 ? -0.14 : -0.062;
                }

                if (accel !== 0) {
                    sim.speed += accel * dt;
                } else {
                    sim.speed *= Math.exp(-1.25 * dt);
                    if (Math.abs(sim.speed) < 0.0005) sim.speed = 0;
                }

                const maxFwd = boost ? 0.095 : 0.066;
                sim.speed = THREE.MathUtils.clamp(sim.speed, -0.048, maxFwd);
                sim.u = normalizeU(sim.u + sim.speed * dt);

                // Check collectible medallions
                for (let i = 0; i < TRACK_GEMS.length; i++) {
                    const gem = TRACK_GEMS[i];
                    if (!collectedGemsRef.current.has(gem.id)) {
                        if (Math.abs(shortestDeltaU(sim.u, gem.u)) < 0.015) {
                            onCollectGem(gem);
                        }
                    }
                }

                // Station zone proximity & clean stop docking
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
                    Math.abs(sim.speed) < 0.0065 &&
                    !ctrl.throttle &&
                    !ctrl.brake
                ) {
                    dockedLockRef.current = nearestIdx;
                    onDockGameStation(nearestIdx);
                }

                onProximityChange(nearestIdx, inZone);
            }
        }

        // Chug sound only when Hero overlay is closed
        if (!showHeroWelcome) {
            worldAudio.updateChug(Math.min(1, Math.abs(sim.speed) / 0.068), dt);
        }

        sim.lastHudTick += dt;
        if (sim.lastHudTick > 0.085) {
            sim.lastHudTick = 0;
            onHudUpdate(sim.u, Math.round(Math.abs(sim.speed) * 2400), sim.autoMoving);
        }

        // CAMERA MODES: 'hero' (framing), 'follow', 'cab', 'orbit'
        const frame = getTrackFrame(sim.u, TRACK_RADIUS);
        const isDesktop = size.width >= 768;

        if (showHeroWelcome) {
            // Frame sunlit planet cleanly on the right beside the frosted Hero Card (desktop) or high above (mobile)
            cameraUpRef.current.lerp(WORLD_UP, Math.min(1, dt * 4)).normalize();
            camera.up.copy(cameraUpRef.current);

            const desired = isDesktop
                ? tmpDesiredCam.current.set(16.5, 5.0, 14.5)
                : tmpDesiredCam.current.set(16.0, 4.5, 19.5);
            camera.position.lerp(desired, Math.min(1, dt * 3.5));

            // Shift camera aim left so planet shifts visibly toward the right side of screen!
            const lookTarget = isDesktop
                ? tmpLookTarget.current.set(-4.2, -0.4, 0)
                : tmpLookTarget.current.set(0, -3.6, 0);
            lookAtRef.current.lerp(lookTarget, Math.min(1, dt * 3.8));
            camera.lookAt(lookAtRef.current);
        } else if (cameraMode === 'cab') {
            // FIRST-PERSON LOCOMOTIVE CAB VIEW riding right above boiler looking down the curved rails ahead!
            cameraUpRef.current.lerp(frame.up, Math.min(1, dt * 7)).normalize();
            camera.up.copy(cameraUpRef.current);

            const cabPos = tmpDesiredCam.current
                .copy(frame.position)
                .addScaledVector(frame.up, 0.56)
                .addScaledVector(frame.fwd, -0.02);

            camera.position.lerp(cabPos, Math.min(1, dt * 10));

            const cabLook = tmpLookTarget.current
                .copy(frame.position)
                .addScaledVector(frame.up, 0.24)
                .addScaledVector(frame.fwd, 3.8);

            lookAtRef.current.lerp(cabLook, Math.min(1, dt * 10));
            camera.lookAt(lookAtRef.current);
        } else if (cameraMode === 'follow') {
            if (!initializedCam.current) {
                cameraUpRef.current.copy(frame.up);
                lookAtRef.current.copy(frame.position);
                initializedCam.current = true;
            } else {
                cameraUpRef.current.lerp(frame.up, Math.min(1, dt * 4.5)).normalize();
            }
            camera.up.copy(cameraUpRef.current);

            const yaw = sim.camYawOffset;
            const pitch = sim.camPitchOffset;
            // Pull back slightly further if right-hand dock is open on desktop
            const dist = sim.camDistance + (cardOpen && isDesktop ? 1.4 : 0);

            const horiz = tmpHoriz.current
                .copy(frame.fwd)
                .multiplyScalar(-Math.cos(yaw))
                .addScaledVector(frame.right, Math.sin(yaw))
                .normalize();

            const camOffsetDir = horiz
                .multiplyScalar(Math.cos(pitch))
                .addScaledVector(frame.up, Math.sin(pitch))
                .normalize();

            const desired = tmpDesiredCam.current
                .copy(frame.position)
                .addScaledVector(frame.up, 0.38)
                .addScaledVector(camOffsetDir, dist);

            if (desired.length() < GLOBE_RADIUS + 1.25) {
                desired.normalize().multiplyScalar(GLOBE_RADIUS + 1.25);
            }

            camera.position.lerp(desired, Math.min(1, dt * 5.2));

            // Slightly offset aim when desktop card is open on right so train/planet stay framed cleanly to left!
            const lookTarget = tmpLookTarget.current
                .copy(frame.position)
                .addScaledVector(frame.up, 0.35)
                .addScaledVector(frame.fwd, 0.65);

            if (cardOpen && isDesktop) {
                tmpRight.current.crossVectors(frame.fwd, frame.up).normalize();
                lookTarget.addScaledVector(tmpRight.current, 1.35);
            }

            lookAtRef.current.lerp(lookTarget, Math.min(1, dt * 6.8));
            camera.lookAt(lookAtRef.current);
        } else {
            // 'orbit' Free Globe Mode restores world UP
            cameraUpRef.current.lerp(WORLD_UP, Math.min(1, dt * 4)).normalize();
            camera.up.copy(cameraUpRef.current);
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
                        Your browser or hardware acceleration currently disabled WebGL. Try enabling hardware acceleration or return to the main portfolio.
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
    const [cameraMode, setCameraMode] = useState('follow'); // 'follow' | 'cab' | 'orbit'
    const [muted, setMuted] = useState(false);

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
    const [score, setScore] = useState(0);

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
        hornTimer: 0,
        turboActive: false,
        camYawOffset: 0.48,
        camPitchOffset: 0.38,
        camDistance: typeof window !== 'undefined' && window.innerWidth < 768 ? 8.6 : 6.4,
        lastHudTick: 0,
    });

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

    const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0 });

    const showFloatingNotice = useCallback((msg, duration = 2600) => {
        setToastMsg(msg);
        setTimeout(() => {
            setToastMsg((prev) => (prev === msg ? null : prev));
        }, duration);
    }, []);

    const driveToStation = useCallback(
        (idx) => {
            worldAudio.unlock();
            setShowHeroWelcome(false);
            const target = STATIONS[idx];
            if (!target) return;

            if (Math.abs(shortestDeltaU(simRef.current.u, target.u)) < 0.008 && !simRef.current.autoMoving) {
                setActiveStationIdx(idx);
                setVisitedStations((prev) => new Set(prev).add(idx));
                setCardOpen(true);
                worldAudio.playStationBell();
                return;
            }

            worldAudio.playHorn();
            simRef.current.hornTimer = 0.7;
            simRef.current.targetU = target.u;
            simRef.current.pendingStationIdx = idx;
            simRef.current.autoMoving = true;
            setActiveStationIdx(idx);
            setCardOpen(false);
            showFloatingNotice(`Express bound for ${target.name} (${target.section})...`, 2000);
        },
        [showFloatingNotice]
    );

    const handleArriveAutoStation = useCallback(
        (idx) => {
            const st = STATIONS[idx];
            worldAudio.playStationBell();
            setActiveStationIdx(idx);
            setVisitedStations((prev) => new Set(prev).add(idx));
            setCardOpen(true);
            setBurstEvent({ u: st.u, color: '#F4CF57', time: performance.now() });
            showFloatingNotice(`Now arriving: ${st.name} — ${st.section}`, 2200);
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
                setScore((s) => s + 250);
                worldAudio.playVictory();
                showFloatingNotice(`Station Unlocked: ${st.section}! +250 pts`, 2800);
            } else {
                worldAudio.playStationBell();
                showFloatingNotice(`Docked at ${st.name}`, 2000);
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
            setScore((s) => s + 100);
            worldAudio.playCoin();
            setBurstEvent({ u: gem.u, color: '#F4CF57', time: performance.now() });

            if (next.size === TRACK_GEMS.length) {
                worldAudio.playVictory();
                setScore((s) => s + 500);
                showFloatingNotice('All 18 Gold Medallions Collected! +500 Bonus!', 3600);
            }
        },
        [showFloatingNotice]
    );

    const handleExploreFromHero = useCallback(() => {
        worldAudio.unlock();
        setShowHeroWelcome(false);
        setGameMode(false);
        setCameraMode('follow');
        // Drive cleanly to Home or next station (About) to show immediate train motion!
        driveToStation(1);
    }, [driveToStation]);

    const handleStartGameFromHero = useCallback(() => {
        worldAudio.unlock();
        setShowHeroWelcome(false);
        setGameMode(true);
        setCameraMode('follow');
        setCardOpen(false);
        simRef.current.autoMoving = false;
        simRef.current.speed = 0;
        worldAudio.playHorn();
        showFloatingNotice('Game Mode Active! Use W/S or Pedals to drive, collect coins & stop at stations!', 3600);
    }, [showFloatingNotice]);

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
        worldAudio.playVictory();
        setMailFlights((prev) => [...prev, { id: flightId }]);
        showFloatingNotice('Air-Mail Postcard launched from Signal Overlook!', 3200);
        setTimeout(() => {
            setMailFlights((prev) => prev.filter((f) => f.id !== flightId));
        }, 4200);
    }, [showFloatingNotice]);

    const triggerDockAssist = useCallback(() => {
        if (!inZone) return;
        worldAudio.unlock();
        const st = STATIONS[nearestIdx];
        simRef.current.targetU = st.u;
        simRef.current.pendingStationIdx = nearestIdx;
        simRef.current.autoMoving = true;
    }, [inZone, nearestIdx]);

    const triggerHorn = useCallback(() => {
        worldAudio.unlock();
        worldAudio.playHorn();
        simRef.current.hornTimer = 0.75;
    }, []);

    const cycleCameraMode = useCallback(() => {
        const order = ['follow', 'cab', 'orbit'];
        setCameraMode((cur) => {
            const next = order[(order.indexOf(cur) + 1) % order.length];
            const labels = {
                follow: 'Train Follow Cam',
                cab: 'Driver Cab View (First Person)',
                orbit: 'Free Globe Orbit Cam',
            };
            showFloatingNotice(labels[next], 1800);
            return next;
        });
    }, [showFloatingNotice]);

    const handleResetJourney = useCallback(() => {
        worldAudio.unlock();
        simRef.current.u = STATIONS[0].u;
        simRef.current.speed = 0;
        simRef.current.autoMoving = false;
        simRef.current.targetU = null;
        setActiveStationIdx(0);
        setCardOpen(false);
        setShowHeroWelcome(true);
        setGameMode(false);
        setCameraMode('follow');
        setVisitedStations(new Set([0]));
        setCollectedGems(new Set());
        setScore(0);
    }, []);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

            if (e.code === 'KeyW' || e.code === 'ArrowUp') {
                if (gameMode) {
                    e.preventDefault();
                    worldAudio.unlock();
                    simRef.current.autoMoving = false;
                    controlsRef.current.throttle = true;
                }
            } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
                if (gameMode) {
                    e.preventDefault();
                    worldAudio.unlock();
                    simRef.current.autoMoving = false;
                    controlsRef.current.brake = true;
                }
            } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                controlsRef.current.boost = true;
            } else if (e.code === 'Space') {
                e.preventDefault();
                triggerHorn();
                if (gameMode) controlsRef.current.boost = true;
            } else if (e.code === 'KeyE' || e.code === 'Enter') {
                if (gameMode && inZone) {
                    e.preventDefault();
                    triggerDockAssist();
                }
            }
        };

        const onKeyUp = (e) => {
            if (e.code === 'KeyW' || e.code === 'ArrowUp') {
                controlsRef.current.throttle = false;
            } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
                controlsRef.current.brake = false;
            } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                controlsRef.current.boost = false;
            } else if (e.code === 'Space') {
                controlsRef.current.boost = false;
            }
        };

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, [gameMode, inZone, triggerDockAssist, triggerHorn]);

    const toggleGameMode = () => {
        worldAudio.unlock();
        setShowHeroWelcome(false);
        const nextMode = !gameMode;
        setGameMode(nextMode);
        simRef.current.autoMoving = false;
        simRef.current.speed = 0;
        controlsRef.current = { throttle: false, brake: false, boost: false };

        if (nextMode) {
            setCardOpen(false);
            if (cameraMode === 'orbit') setCameraMode('follow');
            showFloatingNotice('Game Mode Active! Use W/S or Pedals to drive, collect Coins & unlock Lanterns!', 3600);
        } else {
            showFloatingNotice('Auto-Tour Mode — Use the Split-Flap Board or Station Dock!', 2400);
        }
    };

    const toggleMute = () => {
        const nextMuted = !muted;
        setMuted(nextMuted);
        worldAudio.setMuted(nextMuted);
    };

    const handlePointerDown = (e) => {
        if (cameraMode !== 'follow' || showHeroWelcome) return;
        dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
    };

    const handlePointerMove = (e) => {
        if (!dragRef.current.dragging || cameraMode !== 'follow' || showHeroWelcome) return;
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;

        simRef.current.camYawOffset -= dx * 0.008;
        simRef.current.camPitchOffset = THREE.MathUtils.clamp(
            simRef.current.camPitchOffset + dy * 0.006,
            0.14,
            1.28
        );
    };

    const handlePointerUp = () => {
        dragRef.current.dragging = false;
    };

    const handleWheel = (e) => {
        if (cameraMode !== 'follow' || showHeroWelcome) return;
        simRef.current.camDistance = THREE.MathUtils.clamp(
            simRef.current.camDistance + e.deltaY * 0.004,
            3.8,
            13.5
        );
    };

    const handleProximityChange = useCallback((idx, zone) => {
        setNearestIdx((prev) => (prev === idx ? prev : idx));
        setInZone((prev) => (prev === zone ? prev : zone));
    }, []);

    const handleHudUpdate = useCallback((_, speedVal, movingFlag) => {
        setHudSpeed(speedVal);
        setIsMoving(movingFlag || speedVal > 2);
    }, []);

    const allStationsComplete = visitedStations.size === STATIONS.length;
    const allGemsComplete = collectedGems.size === TRACK_GEMS.length;
    const isMasterConductor = allStationsComplete && allGemsComplete;

    return (
        <div className="relative h-screen w-screen overflow-hidden bg-[#19162D] text-[#F1DDB5] select-none">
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
                            {/* Non-blocking HDR Reflections for metal & turquoise water */}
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

                            {/* Sunlit Miniature Earth, Turquoise Ocean, Clouds, Tracks, Trees & Stations */}
                            <GlobeTerrain
                                textures={textures}
                                activeStationIndex={activeStationIdx}
                                visitedStations={visitedStations}
                                onSelectStation={handleStationButton}
                                mailFlights={mailFlights}
                            />

                            {/* Crimson Heritage Steam Express & Textured Volumetric Steam */}
                            <HeroTrain simRef={simRef} textures={textures} />

                            {/* Game Mode Brushed Gold Medallion Collectibles & Bursts */}
                            <TrackCollectibles
                                gameMode={gameMode}
                                collectedGems={collectedGems}
                                burstEvent={burstEvent}
                            />

                            {/* 4-Mode Camera & Physics Controller */}
                            <WorldSimulation
                                simRef={simRef}
                                controlsRef={controlsRef}
                                showHeroWelcome={showHeroWelcome}
                                gameMode={gameMode}
                                cameraMode={cameraMode}
                                cardOpen={cardOpen}
                                collectedGemsRef={collectedGemsRef}
                                onArriveAutoStation={handleArriveAutoStation}
                                onDockGameStation={handleDockGameStation}
                                onCollectGem={handleCollectGem}
                                onHudUpdate={handleHudUpdate}
                                onProximityChange={handleProximityChange}
                            />

                            {cameraMode === 'orbit' && !showHeroWelcome && (
                                <OrbitControls
                                    makeDefault
                                    enablePan={false}
                                    minDistance={11.5}
                                    maxDistance={32}
                                    enableDamping
                                    dampingFactor={0.07}
                                />
                            )}
                        </Suspense>
                    </Canvas>
                </WebGLErrorBoundary>
            </div>

            {/* TOP-LEFT CORNER PILL: RETURN TO PORTFOLIO */}
            <Link
                to="/"
                className="fixed left-3 top-3 sm:left-5 sm:top-4 z-50 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-[#F1DDB5] backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45),inset_0_1px_0_rgba(255,250,240,0.2)] transition-transform hover:-translate-y-0.5 hover:bg-[#1C1A3D]/85"
            >
                <ArrowLeft size={15} />
                <span className="hidden sm:inline">Portfolio</span>
            </Link>

            {/* TOP-CENTER MECHANICAL SPLIT-FLAP DEPARTURE BOARD (Visible once Hero Card dismissed) */}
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

            {/* TOP-RIGHT CORNER PILL: SOUND, TEXT VIEW & RESUME */}
            <div className="fixed right-3 top-3 sm:right-5 sm:top-4 z-50 flex items-center gap-2">
                <Link
                    to="/3d-world/text"
                    title="Accessible Text Reader View"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 px-3.5 text-xs sm:text-sm font-medium text-[#F1DDB5] backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45),inset_0_1px_0_rgba(255,250,240,0.2)] transition-transform hover:-translate-y-0.5 hover:bg-[#1C1A3D]/85"
                >
                    <BookOpen size={14} className="text-[#F4CF57]" />
                    <span className="hidden sm:inline">Text View</span>
                </Link>
                <button
                    type="button"
                    onClick={toggleMute}
                    title={muted ? 'Unmute Sound FX' : 'Mute Sound FX'}
                    className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 text-[#F1DDB5] backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45),inset_0_1px_0_rgba(255,250,240,0.2)] transition-colors hover:bg-[#1C1A3D]/90"
                >
                    {muted ? <VolumeX size={16} className="text-[#EE8AA8]" /> : <Volume2 size={16} className="text-[#F4CF57]" />}
                </button>
                <Link
                    to="/resume"
                    className="hidden sm:inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 px-4 text-xs sm:text-sm font-medium text-[#F1DDB5] backdrop-blur-xl shadow-[0_12px_30px_rgba(25,22,45,0.45),inset_0_1px_0_rgba(255,250,240,0.2)] transition-transform hover:-translate-y-0.5"
                >
                    <FileText size={14} className="text-[#F4CF57]" />
                    <span>Resume</span>
                </Link>
            </div>

            {/* OPENING FROSTED GLASS HERO WELCOME CARD (mirrors og-image centerpiece!) */}
            {showHeroWelcome && (
                <HeroWelcomeCard
                    onExploreWorld={handleExploreFromHero}
                    onStartGameMode={handleStartGameFromHero}
                />
            )}

            {/* FLOATING ANNOUNCEMENT / ARRIVAL TOAST */}
            {toastMsg && !showHeroWelcome && (
                <div className="pointer-events-none fixed left-1/2 top-24 z-40 -translate-x-1/2">
                    <div className="flex items-center gap-2 rounded-full border border-[#F4CF57]/40 bg-[#1C1A3D]/90 px-4 py-2 text-xs font-semibold text-[#F1DDB5] shadow-[0_8px_30px_rgba(25,22,45,0.65)] backdrop-blur-xl whitespace-nowrap">
                        <Sparkles size={13} className="text-[#F4CF57]" />
                        <span>{toastMsg}</span>
                    </div>
                </div>
            )}

            {/* MASTER CONDUCTOR ACHIEVEMENT BADGE */}
            {isMasterConductor && (
                <div className="pointer-events-none fixed left-5 top-16 z-40 hidden sm:flex items-center gap-2 rounded-full border border-[#F4CF57]/50 bg-[#1C1A3D]/85 px-3.5 py-1.5 text-xs font-bold text-[#F4CF57] backdrop-blur-md">
                    <Trophy size={14} />
                    <span>Master Planet Conductor!</span>
                </div>
            )}

            {/* GAME MODE TELEMETRY & DRIVING PAD */}
            {gameMode && !showHeroWelcome && (
                <div className={`fixed left-3 top-20 z-40 flex-col gap-2 sm:left-5 sm:top-20 ${cardOpen ? 'hidden sm:flex' : 'flex'}`}>
                    {/* Telemetry Score Pill */}
                    <div className="flex items-center gap-2.5 rounded-full border border-[#FFFAF0]/16 bg-[#1C1A3D]/80 px-3.5 py-1.5 text-[11px] font-semibold backdrop-blur-xl shadow-lg">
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
                        <span className="hidden sm:inline font-mono text-[#F1DDB5]/80 tabular-nums">
                            · {score} pts
                        </span>
                    </div>

                    {/* Docking Zone Prompt */}
                    {inZone && (
                        <button
                            type="button"
                            onClick={triggerDockAssist}
                            className="flex items-center gap-2 rounded-full border border-[#F4CF57]/55 bg-[#D2563E]/90 px-4 py-2 text-xs font-bold text-[#FFFAF0] shadow-lg backdrop-blur-md animate-pulse hover:bg-[#D2563E]"
                        >
                            <MapPin size={14} />
                            <span>At {STATIONS[nearestIdx]?.name} · Press E to Dock</span>
                        </button>
                    )}

                    {/* Arcade Throttle / Brake / Turbo / Whistle Pad */}
                    <div className="flex items-center gap-1.5 rounded-[22px] border border-[#FFFAF0]/16 bg-[#1C1A3D]/78 p-1.5 shadow-xl backdrop-blur-xl">
                        <button
                            type="button"
                            onMouseDown={() => { worldAudio.unlock(); simRef.current.autoMoving = false; controlsRef.current.throttle = true; }}
                            onMouseUp={() => { controlsRef.current.throttle = false; }}
                            onMouseLeave={() => { controlsRef.current.throttle = false; }}
                            onTouchStart={(e) => { e.preventDefault(); worldAudio.unlock(); simRef.current.autoMoving = false; controlsRef.current.throttle = true; }}
                            onTouchEnd={() => { controlsRef.current.throttle = false; }}
                            className="flex flex-col items-center justify-center rounded-[14px] bg-[#D2563E] px-3 py-2 text-[#FFFAF0] active:scale-95 hover:brightness-110"
                            title="Hold W or Up Arrow"
                        >
                            <ChevronUp size={16} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Drive</span>
                        </button>

                        <button
                            type="button"
                            onMouseDown={() => { worldAudio.unlock(); simRef.current.autoMoving = false; controlsRef.current.brake = true; }}
                            onMouseUp={() => { controlsRef.current.brake = false; }}
                            onMouseLeave={() => { controlsRef.current.brake = false; }}
                            onTouchStart={(e) => { e.preventDefault(); worldAudio.unlock(); simRef.current.autoMoving = false; controlsRef.current.brake = true; }}
                            onTouchEnd={() => { controlsRef.current.brake = false; }}
                            className="flex flex-col items-center justify-center rounded-[14px] border border-[#F1DDB5]/20 bg-[#F1DDB5]/10 px-3 py-2 text-[#F1DDB5] active:scale-95 hover:bg-[#F1DDB5]/20"
                            title="Hold S or Down Arrow"
                        >
                            <ChevronDown size={16} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Brake</span>
                        </button>

                        <button
                            type="button"
                            onMouseDown={() => { worldAudio.unlock(); controlsRef.current.boost = true; controlsRef.current.throttle = true; }}
                            onMouseUp={() => { controlsRef.current.boost = false; controlsRef.current.throttle = false; }}
                            onMouseLeave={() => { controlsRef.current.boost = false; controlsRef.current.throttle = false; }}
                            onTouchStart={(e) => { e.preventDefault(); worldAudio.unlock(); controlsRef.current.boost = true; controlsRef.current.throttle = true; }}
                            onTouchEnd={() => { controlsRef.current.boost = false; controlsRef.current.throttle = false; }}
                            className="flex flex-col items-center justify-center rounded-[14px] border border-[#F4CF57]/40 bg-[#F4CF57]/18 px-2.5 py-2 text-[#F4CF57] active:scale-95 hover:bg-[#F4CF57]/30"
                            title="Hold Shift for Turbo Boost"
                        >
                            <Flame size={15} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Turbo</span>
                        </button>

                        <button
                            type="button"
                            onClick={triggerHorn}
                            className="flex flex-col items-center justify-center rounded-[14px] border border-[#F1DDB5]/20 bg-[#F1DDB5]/10 px-2.5 py-2 text-[#F1DDB5] active:scale-95 hover:bg-[#F1DDB5]/20"
                            title="Press Space for Train Whistle"
                        >
                            <Bell size={15} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Horn</span>
                        </button>
                    </div>
                </div>
            )}

            {/* STATION DETAILS DRAWER (Right Dock on Desktop, Bottom Sheet on Mobile) */}
            {!showHeroWelcome && (
                <StationOverlayCard
                    stationIndex={activeStationIdx}
                    isOpen={cardOpen}
                    onClose={() => setCardOpen(false)}
                    onReopen={() => setCardOpen(true)}
                    onPrevStation={handlePrevStation}
                    onNextStation={handleNextStation}
                    onPostcardSent={handlePostcardSent}
                    gameMode={gameMode}
                    isStationInDockRange={inZone && nearestIdx === activeStationIdx}
                    isVisited={visitedStations.has(activeStationIdx)}
                />
            )}

            {/* BOTTOM FROSTED STATION DOCK BAR (Visible once Hero Card dismissed) */}
            {!showHeroWelcome && (
                <nav
                    aria-label="Planet Stations & Controls"
                    className="pointer-events-auto fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1.5 sm:gap-2 rounded-[32px] border border-[#FFFAF0]/16 bg-[#1C1A3D]/68 px-2.5 py-2 shadow-[0_16px_40px_rgba(25,22,45,0.65),inset_0_1px_0_rgba(255,250,240,0.22)] backdrop-blur-xl sm:bottom-5"
                >
                    {/* Station Circular Stop Buttons with Connected Rail Hairline & Golden Visited Lantern Dots */}
                    <div className="relative flex items-center gap-1.5 sm:gap-2 overflow-x-auto px-1">
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-5 right-5 top-1/2 h-[1px] bg-[#F1DDB5]/18"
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
                                    className={`relative z-10 flex h-10 w-10 sm:h-11 sm:w-auto sm:px-3.5 shrink-0 items-center justify-center gap-1.5 rounded-full font-mono text-xs font-semibold transition-all duration-200 ${
                                        active
                                            ? 'bg-[#F1DDB5] text-[#19162D] shadow-[0_6px_16px_rgba(25,22,45,0.6)]'
                                            : 'bg-[#F1DDB5]/10 text-[#F1DDB5] hover:bg-[#F1DDB5]/20 hover:-translate-y-0.5'
                                    }`}
                                >
                                    <span>{st.code}</span>
                                    <span className="hidden md:inline font-sans text-xs">{st.section}</span>

                                    {/* Glowing Lantern Dot when Station has been visited/docked */}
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

                    {/* Vertical Divider */}
                    <div className="h-6 w-px bg-[#F1DDB5]/20 shrink-0 mx-0.5" aria-hidden="true" />

                    {/* Camera Cycle (Train Follow / Driver Cab / Free Orbit) */}
                    <button
                        type="button"
                        onClick={cycleCameraMode}
                        title={`Camera: ${cameraMode} (Click to switch)`}
                        className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border transition-all ${
                            cameraMode === 'cab'
                                ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D]'
                                : cameraMode === 'orbit'
                                    ? 'border-[#3FA39C] bg-[#3FA39C] text-[#FFFAF0]'
                                    : 'border-[#F1DDB5]/22 text-[#F1DDB5] hover:bg-[#F1DDB5]/15'
                        }`}
                    >
                        {cameraMode === 'cab' ? <Eye size={16} /> : cameraMode === 'orbit' ? <Globe size={16} /> : <Train size={16} />}
                    </button>

                    {/* Game Mode Toggle */}
                    <button
                        type="button"
                        onClick={toggleGameMode}
                        title={gameMode ? 'Exit Game Mode' : 'Play Express Driver Game Mode'}
                        className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border transition-all ${
                            gameMode
                                ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D]'
                                : 'border-[#F1DDB5]/22 text-[#F1DDB5] hover:bg-[#F1DDB5]/15'
                        }`}
                    >
                        <Gamepad2 size={16} />
                    </button>

                    {/* Train Horn */}
                    <button
                        type="button"
                        onClick={triggerHorn}
                        title="Sound Train Whistle (Space)"
                        className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F1DDB5]/22 text-[#F1DDB5] transition-all hover:bg-[#F1DDB5]/15 active:scale-95"
                    >
                        <Bell size={16} />
                    </button>

                    {/* Reset / Re-open Welcome Card */}
                    <button
                        type="button"
                        onClick={handleResetJourney}
                        title="Reset Journey & View Welcome Card"
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-[#F1DDB5]/22 text-[#F1DDB5]/80 transition-all hover:bg-[#F1DDB5]/15 hover:-rotate-45"
                    >
                        <RotateCcw size={15} />
                    </button>
                </nav>
            )}
        </div>
    );
};

export default World3DPage;
