import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TRACK_RADIUS, TRACK_GEMS, getTrackFrame } from '../../utils/worldGeometry';

const GemItem = ({ gem, isCollected }) => {
    const groupRef = useRef();
    const spinRef = useRef();
    const scaleRef = useRef(isCollected ? 0 : 1);

    useFrame((state, delta) => {
        const t = state.clock.getElapsedTime();
        const target = isCollected ? 0 : 1;
        scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, target, Math.min(1, delta * 10));

        if (groupRef.current) {
            groupRef.current.visible = scaleRef.current > 0.02;
            const bobOffset = Math.sin(t * 3 + gem.id * 0.9) * 0.05;
            groupRef.current.position.copy(gem.pos).addScaledVector(gem.up, bobOffset);
            groupRef.current.scale.setScalar(scaleRef.current);
        }

        if (spinRef.current) {
            spinRef.current.rotation.y = t * 2.4 + gem.id;
            spinRef.current.rotation.z = Math.sin(t * 1.5 + gem.id) * 0.2;
        }
    });

    return (
        <group ref={groupRef} position={gem.pos} quaternion={gem.quaternion}>
            <group ref={spinRef}>
                {/* Brushed Gold Railway Medallion Token */}
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.11, 0.11, 0.028, 16]} />
                    <meshStandardMaterial
                        color="#D4AF37"
                        emissive="#92400E"
                        emissiveIntensity={0.45}
                        metalness={0.92}
                        roughness={0.18}
                    />
                </mesh>
                {/* Raised Rim */}
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.105, 0.014, 8, 18]} />
                    <meshStandardMaterial color="#FDE68A" metalness={0.95} roughness={0.15} />
                </mesh>
            </group>
        </group>
    );
};

// Celebratory radial particle burst at the latest event (gem pickup or station dock)
const CelebrationBurst = ({ burstEvent }) => {
    const meshRef = useRef();
    const count = 24;
    const dummy = useMemo(() => new THREE.Object3D(), []);

    const particles = useMemo(() => {
        return Array.from({ length: count }, (_, i) => {
            const angle = (i / count) * Math.PI * 2;
            const lift = 0.5 + (i % 3) * 0.35;
            const speed = 0.9 + (i % 4) * 0.3;
            return { angle, lift, speed };
        });
    }, []);

    useFrame(() => {
        if (!meshRef.current || !burstEvent) return;
        const elapsed = (performance.now() - burstEvent.time) / 1000;
        if (elapsed > 1.0 || elapsed < 0) {
            meshRef.current.visible = false;
            return;
        }

        meshRef.current.visible = true;
        const frame = getTrackFrame(burstEvent.u, TRACK_RADIUS);
        const fade = Math.max(0, 1 - elapsed);

        particles.forEach((p, idx) => {
            const dist = p.speed * elapsed * 1.4;
            const worldPos = frame.position.clone()
                .addScaledVector(frame.up, 0.25 + p.lift * elapsed * 1.6)
                .addScaledVector(frame.right, Math.cos(p.angle) * dist)
                .addScaledVector(frame.fwd, Math.sin(p.angle) * dist);

            dummy.position.copy(worldPos);
            dummy.rotation.set(elapsed * 5 + idx, elapsed * 4, 0);
            dummy.scale.setScalar(0.065 * fade);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(idx, dummy.matrix);
        });
        meshRef.current.instanceMatrix.needsUpdate = true;
    });

    if (!burstEvent) return null;

    return (
        <instancedMesh ref={meshRef} args={[null, null, count]}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={burstEvent.color || '#FBBF24'} />
        </instancedMesh>
    );
};

const TrackCollectibles = ({ gameMode, collectedGems, burstEvent }) => {
    return (
        <group>
            {gameMode &&
                TRACK_GEMS.map((gem) => (
                    <GemItem
                        key={gem.id}
                        gem={gem}
                        isCollected={collectedGems.has(gem.id)}
                    />
                ))}
            <CelebrationBurst burstEvent={burstEvent} />
        </group>
    );
};

export default React.memo(TrackCollectibles);
