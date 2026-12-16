import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { GLOBE_RADIUS, createRng } from '../../utils/worldGeometry';

// Twilight Cosmic Sky Dome with Sunset Rose-Amber Planetary Limb Halo
const TwilightSkyDome = () => {
    const shaderMat = useMemo(() => {
        return new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: {
                uTop: { value: new THREE.Color('#19162D') },
                uBottom: { value: new THREE.Color('#4A2547') },
                uHorizon: { value: new THREE.Color('#C2577A') },
                uSunGlow: { value: new THREE.Color('#FFB347') },
                uSunDir: { value: new THREE.Vector3(0.45, 0.45, 0.77).normalize() },
                uPlanetRadius: { value: GLOBE_RADIUS + 0.35 },
            },
            vertexShader: `
                varying vec3 vWorld;
                void main() {
                    vec4 w = modelMatrix * vec4(position, 1.0);
                    vWorld = w.xyz;
                    gl_Position = projectionMatrix * viewMatrix * w;
                }
            `,
            fragmentShader: `
                uniform vec3 uTop, uBottom, uHorizon, uSunGlow, uSunDir;
                uniform float uPlanetRadius;
                varying vec3 vWorld;
                void main() {
                    vec3 d = normalize(vWorld - cameraPosition);
                    float dist = max(length(cameraPosition), 1e-3);
                    vec3 toPlanet = -cameraPosition / dist;
                    float t = dot(d, toPlanet);
                    vec3 col = mix(uTop, uBottom, smoothstep(-0.35, 0.95, t));

                    // Warm sunset rose-amber glow just outside the globe silhouette
                    float limb = asin(clamp(uPlanetRadius / dist, 0.0, 1.0));
                    float off = max(acos(clamp(t, -1.0, 1.0)) - limb, 0.0);
                    vec3 side = d - toPlanet * t;
                    vec3 sunSide = uSunDir - toPlanet * dot(uSunDir, toPlanet);
                    float s = dot(normalize(side + 1e-5), normalize(sunSide + 1e-5));
                    vec3 glow = mix(uHorizon, uSunGlow, smoothstep(-0.2, 0.9, s) * 0.58);
                    col = mix(col, glow, exp(-off * 6.5) * 0.50);

                    gl_FragColor = vec4(col, 1.0);
                    #include <colorspace_fragment>
                }
            `,
        });
    }, []);

    useEffect(() => {
        return () => shaderMat.dispose();
    }, [shaderMat]);

    return (
        <mesh material={shaderMat} frustumCulled={false} renderOrder={-10}>
            <sphereGeometry args={[180, 32, 16]} />
        </mesh>
    );
};

const ShootingStar = ({ index }) => {
    const meshRef = useRef();
    const trailRef = useRef();

    const params = useMemo(() => {
        const rng = createRng(700 + index * 37);
        return {
            period: 9 + rng() * 11,
            offset: rng() * 14,
            radius: 36 + rng() * 18,
            tiltX: (rng() - 0.5) * 1.6,
            tiltY: (rng() - 0.5) * 3.1,
        };
    }, [index]);

    useFrame((state) => {
        const t = (state.clock.getElapsedTime() + params.offset) % params.period;
        const active = t < 1.1;
        if (meshRef.current) {
            meshRef.current.visible = active;
            if (active) {
                const progress = t / 1.1;
                const angle = progress * 1.45 - 0.72;
                const x = Math.cos(angle) * params.radius;
                const z = Math.sin(angle) * params.radius;
                const y = Math.sin(angle * 2) * 7;
                const v = new THREE.Vector3(x, y, z).applyEuler(new THREE.Euler(params.tiltX, params.tiltY, 0));
                meshRef.current.position.copy(v);

                const scaleFade = Math.sin(progress * Math.PI);
                meshRef.current.scale.set(0.08, 0.08, 0.35 + scaleFade * 0.8);
                if (trailRef.current) {
                    trailRef.current.lookAt(0, 0, 0);
                }
            }
        }
    });

    return (
        <group ref={meshRef} visible={false}>
            <mesh ref={trailRef}>
                <sphereGeometry args={[0.22, 6, 6]} />
                <meshBasicMaterial color="#F1DDB5" transparent opacity={0.85} />
            </mesh>
        </group>
    );
};

const SpaceBackdrop = ({ textures }) => {
    const moonGroupRef = useRef();
    const satGroupRef = useRef();
    const satLedRef = useRef();

    useFrame((state) => {
        const t = state.clock.getElapsedTime();

        if (moonGroupRef.current) {
            const angle = t * 0.032 + 0.72;
            moonGroupRef.current.position.set(
                Math.cos(angle) * 21,
                Math.sin(angle * 0.7) * 5 + 4.2,
                Math.sin(angle) * 21
            );
            moonGroupRef.current.rotation.y = t * 0.08;
        }

        if (satGroupRef.current) {
            const satAngle = t * 0.22;
            satGroupRef.current.position.set(
                Math.cos(satAngle) * 12.6,
                Math.sin(satAngle * 2) * 3.5,
                Math.sin(satAngle) * 12.6
            );
            satGroupRef.current.rotation.y = -satAngle;
            satGroupRef.current.rotation.z = Math.sin(t) * 0.12;
        }

        if (satLedRef.current) {
            satLedRef.current.material.emissiveIntensity = Math.sin(t * 5) > 0.35 ? 2.2 : 0.25;
        }
    });

    return (
        <group>
            {/* Fallback space color + Twilight Sunset Sky Dome */}
            <color attach="background" args={['#19162D']} />
            <TwilightSkyDome />

            {/* Crisp Warm Starlight Field */}
            <Stars
                radius={72}
                depth={45}
                count={4200}
                factor={3.1}
                saturation={0.2}
                fade
                speed={0.22}
            />

            {/* Cream Cratered Moon Orbiting Overhead */}
            <group ref={moonGroupRef}>
                <mesh>
                    <icosahedronGeometry args={[1.38, 2]} />
                    <meshStandardMaterial
                        map={textures?.moonMap}
                        bumpMap={textures?.moonMap}
                        bumpScale={0.035}
                        color="#F1DDB5"
                        roughness={0.88}
                        metalness={0.02}
                        flatShading
                    />
                </mesh>
            </group>

            {/* Brass-Foil Orbiting Satellite Probe */}
            <group ref={satGroupRef}>
                <mesh>
                    <boxGeometry args={[0.24, 0.20, 0.24]} />
                    <meshStandardMaterial color="#E3B04B" metalness={0.82} roughness={0.25} />
                </mesh>
                <mesh position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]}>
                    <coneGeometry args={[0.14, 0.08, 12, 1, true]} />
                    <meshStandardMaterial color="#FFFAF0" metalness={0.6} roughness={0.25} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0.48, 0, 0]}>
                    <boxGeometry args={[0.56, 0.015, 0.24]} />
                    <meshStandardMaterial color="#23606E" metalness={0.65} roughness={0.2} />
                </mesh>
                <mesh position={[-0.48, 0, 0]}>
                    <boxGeometry args={[0.56, 0.015, 0.24]} />
                    <meshStandardMaterial color="#23606E" metalness={0.65} roughness={0.2} />
                </mesh>
                <mesh ref={satLedRef} position={[0, 0.13, 0]}>
                    <sphereGeometry args={[0.035, 8, 8]} />
                    <meshStandardMaterial color="#F4CF57" emissive="#FFB347" emissiveIntensity={1.6} />
                </mesh>
            </group>

            {[0, 1, 2].map((idx) => (
                <ShootingStar key={idx} index={idx} />
            ))}
        </group>
    );
};

export default React.memo(SpaceBackdrop);
