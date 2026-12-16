import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TRACK_RADIUS, getTrackFrame } from '../../utils/worldGeometry';

const SMOKE_COUNT = 24;

// Defined at module top-level (prevents React re-mount/static-components issues)
const WheelPair = ({ zPos, baseIdx, radius = 0.062, registerWheel }) => (
    <group position={[0, 0.044 + radius * 0.85, zPos]}>
        {/* Steel Flanged Wheels */}
        <mesh ref={registerWheel(baseIdx)} position={[-0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[radius, radius, 0.036, 14]} />
            <meshStandardMaterial color="#18181B" metalness={0.78} roughness={0.32} />
        </mesh>
        <mesh ref={registerWheel(baseIdx + 1)} position={[0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[radius, radius, 0.036, 14]} />
            <meshStandardMaterial color="#18181B" metalness={0.78} roughness={0.32} />
        </mesh>
        {/* Polished Steel Wheel Rim / Hub */}
        <mesh position={[-0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[radius * 0.42, radius * 0.42, 0.014, 10]} />
            <meshStandardMaterial color="#C99A3B" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[radius * 0.42, radius * 0.42, 0.014, 10]} />
            <meshStandardMaterial color="#C99A3B" metalness={0.85} roughness={0.22} />
        </mesh>
    </group>
);

const HeroTrain = ({ simRef, textures }) => {
    const locoRef = useRef();
    const tenderRef = useRef();
    const coach1Ref = useRef();
    const coach2Ref = useRef();
    const hornGlowRef = useRef();
    const wheelRefs = useRef([]);
    const smokeSpriteRefs = useRef([]);
    const rodLeftRef = useRef();
    const rodRightRef = useRef();

    const coupler1Ref = useRef();
    const coupler2Ref = useRef();
    const coupler3Ref = useRef();
    const locoBodyRef = useRef();
    const pistonLeftRef = useRef();
    const pistonRightRef = useRef();

    // Scratch vectors for zero-allocation per-frame coupler alignment
    const tmpPtARef = useRef(new THREE.Vector3());
    const tmpPtBRef = useRef(new THREE.Vector3());
    const tmpMidRef = useRef(new THREE.Vector3());
    const tmpUpRef = useRef(new THREE.Vector3());
    const tmpDirRef = useRef(new THREE.Vector3());
    const tmpMatRef = useRef(new THREE.Matrix4());

    // Smoke puff pool stored in mutable ref
    const smokePoolRef = useRef(
        Array.from({ length: SMOKE_COUNT }, (_, i) => ({
            pos: new THREE.Vector3(),
            vel: new THREE.Vector3(),
            age: (i / SMOKE_COUNT) * 1.4,
            maxAge: 1.45,
            active: false,
        }))
    );
    const smokeSpawnTimer = useRef(0);
    const smokeIdx = useRef(0);
    const wheelPhaseRef = useRef(0);
    const tmpStackLocalRef = useRef(new THREE.Vector3(0, 0.47, -0.18));
    const tmpStackWorldRef = useRef(new THREE.Vector3());

    useFrame((_, delta) => {
        const dt = Math.min(delta, 0.05);
        const sim = simRef.current;
        const trainU = sim.u;
        const speed = sim.speed;

        // Articulated Carriages following exact spherical track tangent frames
        const locoFrame = getTrackFrame(trainU, TRACK_RADIUS);
        const tenderFrame = getTrackFrame(trainU - 0.011, TRACK_RADIUS);
        const coach1Frame = getTrackFrame(trainU - 0.0218, TRACK_RADIUS);
        const coach2Frame = getTrackFrame(trainU - 0.0338, TRACK_RADIUS);

        if (locoRef.current) {
            locoRef.current.position.copy(locoFrame.position);
            locoRef.current.quaternion.copy(locoFrame.quaternion);
        }
        if (tenderRef.current) {
            tenderRef.current.position.copy(tenderFrame.position);
            tenderRef.current.quaternion.copy(tenderFrame.quaternion);
        }
        if (coach1Ref.current) {
            coach1Ref.current.position.copy(coach1Frame.position);
            coach1Ref.current.quaternion.copy(coach1Frame.quaternion);
        }
        if (coach2Ref.current) {
            coach2Ref.current.position.copy(coach2Frame.position);
            coach2Ref.current.quaternion.copy(coach2Frame.quaternion);
        }

        // Spin driving wheels & oscillate side connecting rods seamlessly
        const linearDelta = speed * 50.96 * dt;
        const wheelAngDelta = -(linearDelta / 0.065);
        wheelPhaseRef.current += wheelAngDelta;

        wheelRefs.current.forEach((w) => {
            if (w) w.rotation.x += wheelAngDelta;
        });

        const phase = wheelPhaseRef.current;
        const absSpeedRatio = Math.min(1, Math.abs(speed) / 0.032);
        const chuffBob = Math.abs(Math.sin(phase * 2)) * 0.0045 * absSpeedRatio;

        if (locoBodyRef.current) {
            locoBodyRef.current.position.y = chuffBob;
        }
        if (rodLeftRef.current) {
            rodLeftRef.current.position.y = 0.095 + Math.sin(phase) * 0.018;
            rodLeftRef.current.position.z = 0.02 + Math.cos(phase) * 0.018;
        }
        if (rodRightRef.current) {
            rodRightRef.current.position.y = 0.095 + Math.sin(phase + Math.PI) * 0.018;
            rodRightRef.current.position.z = 0.02 + Math.cos(phase + Math.PI) * 0.018;
        }
        if (pistonLeftRef.current) {
            pistonLeftRef.current.position.z = -0.145 + Math.cos(phase) * 0.022;
        }
        if (pistonRightRef.current) {
            pistonRightRef.current.position.z = -0.145 + Math.cos(phase + Math.PI) * 0.022;
        }

        // Align flexible mechanical drawbar couplers dynamically across track curvature
        const alignCoupler = (mesh, fA, zA, fB, zB) => {
            if (!mesh) return;
            tmpPtARef.current.set(0, 0.098, zA).applyQuaternion(fA.quaternion).add(fA.position);
            tmpPtBRef.current.set(0, 0.098, zB).applyQuaternion(fB.quaternion).add(fB.position);
            tmpMidRef.current.addVectors(tmpPtARef.current, tmpPtBRef.current).multiplyScalar(0.5);
            const span = tmpPtARef.current.distanceTo(tmpPtBRef.current);
            tmpDirRef.current.subVectors(tmpPtBRef.current, tmpPtARef.current).normalize();
            tmpUpRef.current.addVectors(fA.up, fB.up).normalize();
            tmpMatRef.current.lookAt(tmpPtBRef.current, tmpPtARef.current, tmpUpRef.current);
            mesh.position.copy(tmpMidRef.current);
            mesh.quaternion.setFromRotationMatrix(tmpMatRef.current);
            mesh.scale.set(1, 1, Math.max(0.05, span + 0.02));
        };
        alignCoupler(coupler1Ref.current, locoFrame, 0.31, tenderFrame, -0.17);
        alignCoupler(coupler2Ref.current, tenderFrame, 0.17, coach1Frame, -0.26);
        alignCoupler(coupler3Ref.current, coach1Frame, 0.26, coach2Frame, -0.26);

        // Locomotive warm tungsten headlight intensity (brighter during boost)
        if (hornGlowRef.current) {
            hornGlowRef.current.intensity = sim.turboActive ? 4.2 : 2.8;
        }

        // Update soft textured volumetric steam puffs rising radially out of chimney
        const smokePool = smokePoolRef.current;
        const absSpeed = Math.abs(speed);
        const spawnInterval = Math.max(0.045, 0.14 - absSpeed * 1.25);
        smokeSpawnTimer.current += dt;

        if (smokeSpawnTimer.current >= spawnInterval && locoRef.current) {
            smokeSpawnTimer.current = 0;
            const p = smokePool[smokeIdx.current];
            smokeIdx.current = (smokeIdx.current + 1) % SMOKE_COUNT;

            tmpStackWorldRef.current
                .copy(tmpStackLocalRef.current)
                .applyQuaternion(locoFrame.quaternion)
                .add(locoFrame.position);

            p.pos.copy(tmpStackWorldRef.current);
            p.vel.copy(locoFrame.up)
                .multiplyScalar(0.58 + Math.min(0.55, absSpeed * 5.5))
                .addScaledVector(locoFrame.fwd, -0.22 - absSpeed * 3.8)
                .addScaledVector(locoFrame.right, (((smokeIdx.current % 5) - 2) * 0.035));
            p.age = 0;
            p.maxAge = 1.25 + (smokeIdx.current % 4) * 0.15;
            p.active = true;
        }

        for (let i = 0; i < SMOKE_COUNT; i++) {
            const sprite = smokeSpriteRefs.current[i];
            const p = smokePool[i];
            if (!sprite) continue;

            if (!p.active) {
                sprite.visible = false;
                continue;
            }

            p.age += dt;
            if (p.age >= p.maxAge) {
                p.active = false;
                sprite.visible = false;
                continue;
            }

            p.pos.addScaledVector(p.vel, dt);
            const lifeT = p.age / p.maxAge;
            const scale = 0.14 + lifeT * 0.36;
            sprite.visible = true;
            sprite.position.copy(p.pos);
            sprite.scale.setScalar(scale);
            sprite.material.opacity = Math.max(0, (1 - Math.pow(lifeT, 1.5)) * 0.65);
        }
    });

    const registerWheel = (idx) => (el) => {
        wheelRefs.current[idx] = el;
    };

    const registerSmoke = (idx) => (el) => {
        smokeSpriteRefs.current[idx] = el;
    };

    return (
        <group>
            {/* 1. REALISTIC HERITAGE STEAM EXPRESS LOCOMOTIVE (-Z = Forward) */}
            <group ref={locoRef}>
                <group ref={locoBodyRef}>
                    {/* Steel Underframe Running Plate */}
                    <mesh position={[0, 0.125, 0]} castShadow>
                        <boxGeometry args={[0.32, 0.055, 0.64]} />
                        <meshStandardMaterial color="#18181B" metalness={0.6} roughness={0.45} />
                    </mesh>

                    {/* Twin Front Iron Buffer Beam & Buffers */}
                    <mesh position={[0, 0.12, -0.325]}>
                        <boxGeometry args={[0.34, 0.045, 0.03]} />
                        <meshStandardMaterial color="#D2563E" roughness={0.4} />
                    </mesh>
                    {[-0.105, 0.105].map((bx, i) => (
                        <mesh key={i} position={[bx, 0.12, -0.345]} rotation={[Math.PI / 2, 0, 0]}>
                            <cylinderGeometry args={[0.024, 0.016, 0.035, 10]} />
                            <meshStandardMaterial color="#3F3D56" metalness={0.8} roughness={0.28} />
                        </mesh>
                    ))}

                    {/* Outside Twin Steam Cylinder Chests */}
                    {[-0.175, 0.175].map((cx, i) => (
                        <mesh key={i} position={[cx, 0.115, -0.215]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                            <cylinderGeometry args={[0.044, 0.044, 0.11, 12]} />
                            <meshStandardMaterial color="#3F3D56" metalness={0.65} roughness={0.35} />
                        </mesh>
                    ))}

                    {/* Flared Steel Pilot Cowcatcher */}
                    <mesh position={[0, 0.092, -0.355]} rotation={[0.48, 0, 0]}>
                        <coneGeometry args={[0.135, 0.13, 4]} />
                        <meshStandardMaterial color="#27272A" metalness={0.6} roughness={0.4} />
                    </mesh>

                {/* Main Crimson Terracotta Express Boiler (matches vibrant diorama hero train!) */}
                <mesh position={[0, 0.245, -0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.125, 0.125, 0.38, 16]} />
                    <meshStandardMaterial color="#D2563E" metalness={0.35} roughness={0.35} envMapIntensity={1.1} />
                </mesh>

                {/* Front Indigo-Charcoal Smokebox Door */}
                <mesh position={[0, 0.245, -0.25]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.127, 0.127, 0.09, 16]} />
                    <meshStandardMaterial color="#3F3D56" metalness={0.65} roughness={0.38} />
                </mesh>

                {/* Golden Brass Boiler Bands */}
                <mesh position={[0, 0.245, -0.17]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.130, 0.130, 0.022, 16]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.9} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.245, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.130, 0.130, 0.022, 16]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.9} roughness={0.2} />
                </mesh>

                {/* Brass Steam Dome & Whistle */}
                <mesh position={[0, 0.385, -0.04]}>
                    <sphereGeometry args={[0.062, 12, 10]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.9} roughness={0.22} />
                </mesh>

                {/* Indigo-Charcoal Chimney with Brass Rim */}
                <mesh position={[0, 0.40, -0.18]}>
                    <cylinderGeometry args={[0.056, 0.038, 0.16, 12]} />
                    <meshStandardMaterial color="#3F3D56" metalness={0.7} roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.47, -0.18]}>
                    <cylinderGeometry args={[0.066, 0.054, 0.026, 12]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.9} roughness={0.2} />
                </mesh>

                {/* Brass Side Boiler Handrails */}
                {[-0.132, 0.132].map((hx, idx) => (
                    <mesh key={idx} position={[hx, 0.275, -0.07]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.008, 0.008, 0.34, 8]} />
                        <meshStandardMaterial color="#E3B04B" metalness={0.9} roughness={0.2} />
                    </mesh>
                ))}

                {/* Hollow Open-Interior Crimson Engineer Cab (supports true Inside Engine view!) */}
                {/* Lower Cab Firebox Bulkhead & Brass Control Console */}
                <mesh position={[0, 0.23, 0.145]} castShadow>
                    <boxGeometry args={[0.30, 0.16, 0.11]} />
                    <meshStandardMaterial color="#D2563E" metalness={0.25} roughness={0.42} />
                </mesh>
                {/* Warm Coals Firebox Glow inside Lower Cab */}
                <mesh position={[0, 0.23, 0.205]}>
                    <boxGeometry args={[0.10, 0.07, 0.015]} />
                    <meshStandardMaterial color="#FED7AA" emissive="#F97316" emissiveIntensity={1.9} />
                </mesh>
                {/* Brass Regulator & Throttle Levers */}
                <mesh position={[0.06, 0.325, 0.135]} rotation={[0.25, 0, 0]}>
                    <cylinderGeometry args={[0.006, 0.006, 0.06, 8]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.9} roughness={0.2} />
                </mesh>
                {/* Left & Right Cab Side Walls */}
                {[-0.142, 0.142].map((wx, idx) => (
                    <group key={idx} position={[wx, 0, 0]}>
                        <mesh position={[0, 0.285, 0.20]} castShadow>
                            <boxGeometry args={[0.026, 0.26, 0.22]} />
                            <meshStandardMaterial color="#D2563E" metalness={0.25} roughness={0.42} />
                        </mesh>
                        <mesh position={[0, 0.32, 0.20]}>
                            <boxGeometry args={[0.032, 0.085, 0.11]} />
                            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.1} />
                        </mesh>
                    </group>
                ))}
                {/* Front Spectacle Brass Porthole Mullions (frame outside view without blocking!) */}
                {[-0.11, 0.11].map((mx, idx) => (
                    <mesh key={idx} position={[mx, 0.365, 0.105]}>
                        <boxGeometry args={[0.04, 0.11, 0.025]} />
                        <meshStandardMaterial color="#D2563E" roughness={0.45} />
                    </mesh>
                ))}
                {/* Extended Curved Charcoal Cab Roof */}
                <mesh position={[0, 0.435, 0.20]} castShadow>
                    <boxGeometry args={[0.36, 0.035, 0.27]} />
                    <meshStandardMaterial color="#1C1917" roughness={0.55} />
                </mesh>

                {/* Warm Halogen Headlamp & Subtle Track Beam */}
                <mesh position={[0, 0.28, -0.30]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.042, 0.042, 0.04, 12]} />
                    <meshStandardMaterial color="#FEF3C7" emissive="#FBBF24" emissiveIntensity={2.6} />
                </mesh>
                <pointLight ref={hornGlowRef} position={[0, 0.35, -0.60]} distance={5.5} intensity={2.6} color="#FDBA74" />
                <mesh position={[0, 0.22, -0.88]} rotation={[-Math.PI / 2, 0, 0]}>
                    <coneGeometry args={[0.30, 1.15, 14, 1, true]} />
                    <meshBasicMaterial color="#FDE68A" transparent opacity={0.11} depthWrite={false} side={THREE.DoubleSide} />
                </mesh>

                {/* Animated Oscillating Steel Side Coupling Rods & Horizontal Pistons */}
                <mesh ref={rodLeftRef} position={[-0.165, 0.095, 0.02]}>
                    <boxGeometry args={[0.015, 0.022, 0.35]} />
                    <meshStandardMaterial color="#9CA3AF" metalness={0.85} roughness={0.22} />
                </mesh>
                <mesh ref={rodRightRef} position={[0.165, 0.095, 0.02]}>
                    <boxGeometry args={[0.015, 0.022, 0.35]} />
                    <meshStandardMaterial color="#9CA3AF" metalness={0.85} roughness={0.22} />
                </mesh>
                <mesh ref={pistonLeftRef} position={[-0.175, 0.112, -0.145]}>
                    <boxGeometry args={[0.022, 0.022, 0.14]} />
                    <meshStandardMaterial color="#E5E7EB" metalness={0.9} roughness={0.18} />
                </mesh>
                <mesh ref={pistonRightRef} position={[0.175, 0.112, -0.145]}>
                    <boxGeometry args={[0.022, 0.022, 0.14]} />
                    <meshStandardMaterial color="#E5E7EB" metalness={0.9} roughness={0.18} />
                </mesh>

                </group>
                {/* Wheels stay planted steadily on the rails below sprung locoBodyRef */}
                <WheelPair zPos={-0.19} baseIdx={0} radius={0.052} registerWheel={registerWheel} />
                <WheelPair zPos={0.02} baseIdx={2} radius={0.068} registerWheel={registerWheel} />
                <WheelPair zPos={0.20} baseIdx={4} radius={0.068} registerWheel={registerWheel} />
            </group>

            {/* 2. TIMBER COAL TENDER */}
            <group ref={tenderRef}>
                <mesh position={[0, 0.15, 0]} castShadow>
                    <boxGeometry args={[0.28, 0.16, 0.36]} />
                    <meshStandardMaterial color="#7A4A2E" metalness={0.2} roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.23, 0]}>
                    <boxGeometry args={[0.295, 0.025, 0.37]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.85} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.24, 0]}>
                    <dodecahedronGeometry args={[0.12, 1]} />
                    <meshStandardMaterial color="#27272A" roughness={0.95} />
                </mesh>
                <WheelPair zPos={-0.10} baseIdx={6} radius={0.052} registerWheel={registerWheel} />
                <WheelPair zPos={0.10} baseIdx={8} radius={0.052} registerWheel={registerWheel} />
            </group>

            {/* 3. HERITAGE TWILIGHT INDIGO & CREAM COACH 1 */}
            <group ref={coach1Ref}>
                <mesh position={[0, 0.10, 0]}>
                    <boxGeometry args={[0.29, 0.04, 0.54]} />
                    <meshStandardMaterial color="#18181B" metalness={0.5} />
                </mesh>
                <mesh position={[0, 0.23, 0]} castShadow>
                    <boxGeometry args={[0.28, 0.22, 0.52]} />
                    <meshStandardMaterial color="#3F3D56" roughness={0.35} metalness={0.25} />
                </mesh>
                {/* Warm Cream Window Belt */}
                <mesh position={[0, 0.25, 0]}>
                    <boxGeometry args={[0.284, 0.11, 0.522]} />
                    <meshStandardMaterial color="#F1DDB5" roughness={0.45} />
                </mesh>
                {/* Gold Trim */}
                <mesh position={[0, 0.16, 0]}>
                    <boxGeometry args={[0.288, 0.022, 0.525]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.85} roughness={0.25} />
                </mesh>
                {/* Terracotta Curved Roof */}
                <mesh position={[0, 0.355, 0]}>
                    <boxGeometry args={[0.31, 0.045, 0.54]} />
                    <meshStandardMaterial color="#D2563E" roughness={0.5} />
                </mesh>
                {/* Warm Golden Windows */}
                {[-0.16, 0, 0.16].map((wz, idx) => (
                    <mesh key={idx} position={[0, 0.25, wz]}>
                        <boxGeometry args={[0.292, 0.075, 0.095]} />
                        <meshStandardMaterial color="#FFFAF0" emissive="#F4CF57" emissiveIntensity={1.6} />
                    </mesh>
                ))}
                <WheelPair zPos={-0.16} baseIdx={10} radius={0.05} registerWheel={registerWheel} />
                <WheelPair zPos={0.16} baseIdx={12} radius={0.05} registerWheel={registerWheel} />
            </group>

            {/* 4. HERITAGE TEAL & CREAM OBSERVATION COACH 2 */}
            <group ref={coach2Ref}>
                <mesh position={[0, 0.10, 0]}>
                    <boxGeometry args={[0.29, 0.04, 0.54]} />
                    <meshStandardMaterial color="#18181B" metalness={0.5} />
                </mesh>
                <mesh position={[0, 0.23, 0]} castShadow>
                    <boxGeometry args={[0.28, 0.22, 0.52]} />
                    <meshStandardMaterial color="#23606E" roughness={0.35} metalness={0.2} />
                </mesh>
                <mesh position={[0, 0.25, 0]}>
                    <boxGeometry args={[0.284, 0.11, 0.522]} />
                    <meshStandardMaterial color="#F1DDB5" roughness={0.45} />
                </mesh>
                <mesh position={[0, 0.16, 0]}>
                    <boxGeometry args={[0.288, 0.022, 0.525]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.85} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.355, 0]}>
                    <boxGeometry args={[0.31, 0.045, 0.54]} />
                    <meshStandardMaterial color="#D2563E" roughness={0.5} />
                </mesh>
                {[-0.16, 0, 0.16].map((wz, idx) => (
                    <mesh key={idx} position={[0, 0.25, wz]}>
                        <boxGeometry args={[0.292, 0.075, 0.095]} />
                        <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.4} />
                    </mesh>
                ))}
                {/* Twin Brass-Mounted Red Marker Tail Lamps */}
                <mesh position={[-0.08, 0.22, 0.27]}>
                    <sphereGeometry args={[0.022, 8, 8]} />
                    <meshStandardMaterial color="#F87171" emissive="#DC2626" emissiveIntensity={2.0} />
                </mesh>
                <mesh position={[0.08, 0.22, 0.27]}>
                    <sphereGeometry args={[0.022, 8, 8]} />
                    <meshStandardMaterial color="#F87171" emissive="#DC2626" emissiveIntensity={2.0} />
                </mesh>
                <WheelPair zPos={-0.16} baseIdx={14} radius={0.05} registerWheel={registerWheel} />
                <WheelPair zPos={0.16} baseIdx={16} radius={0.05} registerWheel={registerWheel} />
            </group>

            {/* Articulated Iron & Brass Coupler Drawbars between carriages */}
            <mesh ref={coupler1Ref}>
                <boxGeometry args={[0.055, 0.028, 1]} />
                <meshStandardMaterial color="#27272A" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh ref={coupler2Ref}>
                <boxGeometry args={[0.075, 0.04, 1]} />
                <meshStandardMaterial color="#18181B" metalness={0.5} roughness={0.65} />
            </mesh>
            <mesh ref={coupler3Ref}>
                <boxGeometry args={[0.095, 0.09, 1]} />
                <meshStandardMaterial color="#27272A" roughness={0.85} />
            </mesh>

            {/* VOLUMETRIC SOFT TEXTURED STEAM BILLOW SPRITES */}
            {Array.from({ length: SMOKE_COUNT }).map((_, i) => (
                <sprite key={i} ref={registerSmoke(i)} visible={false}>
                    <spriteMaterial
                        map={textures?.smokeSprite}
                        color="#CBD5E1"
                        transparent
                        opacity={0.55}
                        depthWrite={false}
                    />
                </sprite>
            ))}
        </group>
    );
};

export default React.memo(HeroTrain);
