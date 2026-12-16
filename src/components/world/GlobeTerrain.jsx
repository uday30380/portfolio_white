import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
    GLOBE_RADIUS,
    OCEAN_RADIUS,
    TRACK_RADIUS,
    STATIONS,
    BRIDGE_RANGE,
    TUNNEL_RANGE,
    createRng,
    getTrackFrame,
    getClosestTrackInfo,
    evaluatePlanetVertex,
    shortestDeltaU,
    normalizeU,
} from '../../utils/worldGeometry';

// Classic Heritage Railway Signboard Texture (Deep Bronze Slate, Gold Trim & Warm Cream Typography)
function createStationSignTexture(station) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 170;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1C1A3D';
    ctx.beginPath();
    ctx.roundRect(6, 6, 500, 158, 16);
    ctx.fill();

    // Golden Sunset Double Border
    ctx.strokeStyle = '#E3B04B';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = station.color;
    ctx.beginPath();
    ctx.roundRect(24, 22, 108, 32, 8);
    ctx.fill();

    ctx.fillStyle = '#FFFAF0';
    ctx.font = 'bold 18px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STN ${station.code}`, 78, 38);

    ctx.fillStyle = '#F4CF57';
    ctx.font = 'bold 20px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(station.section.toUpperCase(), 482, 38);

    ctx.fillStyle = '#F1DDB5';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(station.name, 24, 98);

    ctx.fillStyle = '#EBCB8B';
    ctx.font = '500 17px Inter, system-ui, sans-serif';
    ctx.fillText(station.subtitle, 24, 138);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}

// Warm Sunlit Sculpted Miniature Clouds Orbiting High Above the Planet
const OrbitingSculptedClouds = () => {
    const groupRef = useRef();

    const clouds = useMemo(() => {
        const rng = createRng(5512);
        const upVec = new THREE.Vector3(0, 1, 0);
        return Array.from({ length: 14 }, () => {
            const phi = rng() * Math.PI * 2;
            const lat = (rng() - 0.5) * 1.9;
            const radius = GLOBE_RADIUS + 2.25 + rng() * 1.1;
            const dir = new THREE.Vector3(
                Math.cos(lat) * Math.cos(phi),
                Math.sin(lat),
                Math.cos(lat) * Math.sin(phi)
            ).normalize();
            const q = new THREE.Quaternion().setFromUnitVectors(upVec, dir);
            return {
                position: dir.multiplyScalar(radius),
                quaternion: q,
                scale: 0.62 + rng() * 0.48,
            };
        });
    }, []);

    useFrame((_, delta) => {
        if (groupRef.current) {
            groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.022;
        }
    });

    return (
        <group ref={groupRef}>
            {clouds.map((c, idx) => (
                <group key={idx} position={c.position} quaternion={c.quaternion} scale={c.scale}>
                    <mesh position={[0, 0, 0]}>
                        <icosahedronGeometry args={[0.38, 1]} />
                        <meshStandardMaterial color="#FFFAF0" roughness={0.92} flatShading />
                    </mesh>
                    <mesh position={[0.32, -0.04, 0.08]}>
                        <icosahedronGeometry args={[0.28, 1]} />
                        <meshStandardMaterial color="#F1DDB5" roughness={0.92} flatShading />
                    </mesh>
                    <mesh position={[-0.3, -0.05, -0.06]}>
                        <icosahedronGeometry args={[0.25, 1]} />
                        <meshStandardMaterial color="#F1DDB5" roughness={0.92} flatShading />
                    </mesh>
                </group>
            ))}
        </group>
    );
};

// Helper to construct vertex-colored 3D organic geometries cleanly
function addQuadToArrays(posArr, normArr, colArr, uvArr, a, b, c, d, normal, colA, colB = colA, u0 = 0, u1 = 1) {
    const pushVert = (v, u, vCoord, col) => {
        posArr.push(v.x, v.y, v.z);
        normArr.push(normal.x, normal.y, normal.z);
        colArr.push(col.r, col.g, col.b);
        uvArr.push(u, vCoord);
    };
    pushVert(a, u0, 0, colA);
    pushVert(b, u0, 1, colB);
    pushVert(c, u1, 1, colB);

    pushVert(a, u0, 0, colA);
    pushVert(c, u1, 1, colB);
    pushVert(d, u1, 0, colA);
}

// Creates a realistic organic perturbed broadleaf cluster geometry with 3-tone foliage shading
function createPerturbedFoliageGeo(radius, detail = 1, seed = 101, palette = ['#9CC45A', '#6A9A3E', '#4F8F3A']) {
    const nonIndexed = new THREE.IcosahedronGeometry(radius, detail).toNonIndexed();
    const pos = nonIndexed.attributes.position;
    const rng = createRng(seed);

    // Build deterministic spatial vertex offsets keyed cleanly so shared vertices displace identically
    const offsetCache = new Map();
    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const key = `${vx.toFixed(3)},${vy.toFixed(3)},${vz.toFixed(3)}`;
        let mult = offsetCache.get(key);
        if (mult === undefined) {
            mult = 1 + (rng() - 0.5) * 0.42;
            offsetCache.set(key, mult);
        }
        pos.setXYZ(i, vx * mult, vy * mult * 0.88, vz * mult);
    }

    nonIndexed.computeVertexNormals();
    const norm = nonIndexed.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const cLight = new THREE.Color(palette[0]);
    const cBase = new THREE.Color(palette[1]);
    const cDark = new THREE.Color(palette[2]);

    for (let i = 0; i < pos.count; i += 3) {
        const ny = (norm.getY(i) + norm.getY(i + 1) + norm.getY(i + 2)) / 3;
        const chosen = ny > 0.38 ? cLight : ny < -0.2 ? cDark : cBase;
        for (let k = 0; k < 3; k++) {
            colors[(i + k) * 3] = chosen.r;
            colors[(i + k) * 3 + 1] = chosen.g;
            colors[(i + k) * 3 + 2] = chosen.b;
        }
    }
    nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return nonIndexed;
}

// Creates an organic drooping pine tier geometry with scalloped irregular needle edges
function createScallopedPineGeo(radius, height, seed = 202, palette = ['#6A9A3E', '#4F8F3A', '#2E6B50']) {
    const nonIndexed = new THREE.ConeGeometry(radius, height, 8, 1).toNonIndexed();
    const pos = nonIndexed.attributes.position;
    const rng = createRng(seed);
    const dropCache = new Map();

    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        if (vy < -height * 0.35 && Math.hypot(vx, vz) > 0.01) {
            const key = `${vx.toFixed(3)},${vz.toFixed(3)}`;
            let drop = dropCache.get(key);
            if (drop === undefined) {
                drop = -rng() * (height * 0.24);
                dropCache.set(key, drop);
            }
            pos.setY(i, vy + drop);
        }
    }

    nonIndexed.computeVertexNormals();
    const norm = nonIndexed.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const cLight = new THREE.Color(palette[0]);
    const cBase = new THREE.Color(palette[1]);
    const cDark = new THREE.Color(palette[2]);

    for (let i = 0; i < pos.count; i += 3) {
        const ny = (norm.getY(i) + norm.getY(i + 1) + norm.getY(i + 2)) / 3;
        const chosen = ny < -0.45 ? cDark : ny > 0.42 ? cLight : cBase;
        for (let k = 0; k < 3; k++) {
            colors[(i + k) * 3] = chosen.r;
            colors[(i + k) * 3 + 1] = chosen.g;
            colors[(i + k) * 3 + 2] = chosen.b;
        }
    }
    nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return nonIndexed;
}

// Real Continuous Swept Trapezoidal Ballast, Wooden Stringers, Guardrails, Ties & Flanged Steel Rails
const RealTrackSystem = ({ textures }) => {
    const {
        ballastGeo,
        railHeadGeo,
        railWebGeo,
        bridgeStringerGeo,
        sleeperMatrices,
        plateMatrices,
    } = useMemo(() => {
        const segs = 320;
        const frames = Array.from({ length: segs }, (_, i) => getTrackFrame(i / segs, TRACK_RADIUS));
        const inWaterBridge = (u) => u >= BRIDGE_RANGE.start && u <= BRIDGE_RANGE.end;

        const pt = (f, rx, uy) =>
            f.position.clone().addScaledVector(f.right, rx).addScaledVector(f.up, uy);

        // 1. Trapezoidal Crushed Stone Ballast Embankment (Land only)
        const bPos = [], bNorm = [], bCol = [], bUv = [];
        const cGravelTop = new THREE.Color('#9A8B76');
        const cGravelAlt = new THREE.Color('#867864');
        const cSlopeSide = new THREE.Color('#756A5C');

        // 2. Rectangular Flanged Steel Rails (Crown & Vertical Web + Foot Base)
        const rhPos = [], rhNorm = [], rhCol = [], rhUv = [];
        const rwPos = [], rwNorm = [], rwCol = [], rwUv = [];
        const cSteelTop = new THREE.Color('#DDE2E9');
        const cSteelWeb = new THREE.Color('#4B4E5E');

        // 3. Timber Bridge Stringers & Safety Guardrails (Bridge only)
        const bsPos = [], bsNorm = [], bsCol = [], bsUv = [];
        const cStringer = new THREE.Color('#5C3722');
        const cGuard = new THREE.Color('#9E6337');

        const sweepPrism = (pA, nA, cA, uA, f0, f1, x0, x1, y0, y1, topCol, sideCol, uCoord0, uCoord1) => {
            const b00 = pt(f0, x0, y0), b01 = pt(f0, x1, y0), t00 = pt(f0, x0, y1), t01 = pt(f0, x1, y1);
            const b10 = pt(f1, x0, y0), b11 = pt(f1, x1, y0), t10 = pt(f1, x0, y1), t11 = pt(f1, x1, y1);
            addQuadToArrays(pA, nA, cA, uA, t00, t01, t11, t10, f0.up, topCol, topCol, uCoord0, uCoord1);
            addQuadToArrays(pA, nA, cA, uA, b00, t00, t10, b10, f0.right.clone().negate(), sideCol, sideCol, uCoord0, uCoord1);
            addQuadToArrays(pA, nA, cA, uA, t01, b01, b11, t11, f0.right, sideCol, sideCol, uCoord0, uCoord1);
        };

        for (let i = 0; i < segs; i++) {
            const u0 = i / segs;
            const u1 = (i + 1) / segs;
            const f0 = frames[i];
            const f1 = frames[(i + 1) % segs];
            const isBridge = inWaterBridge(u0) || inWaterBridge(u1);

            if (!isBridge) {
                // Wide Trapezoidal Ballast Shelf (sinks -0.065 into soil, top shelf +0.018 under sleepers)
                const bTopY = 0.018;
                const bBotY = -0.065;
                const tHalf = 0.25;
                const sHalf = 0.44;
                const f0TL = pt(f0, -tHalf, bTopY), f0TR = pt(f0, tHalf, bTopY);
                const f1TL = pt(f1, -tHalf, bTopY), f1TR = pt(f1, tHalf, bTopY);
                const f0BL = pt(f0, -sHalf, bBotY), f0BR = pt(f0, sHalf, bBotY);
                const f1BL = pt(f1, -sHalf, bBotY), f1BR = pt(f1, sHalf, bBotY);

                const topTint = i % 2 === 0 ? cGravelTop : cGravelAlt;
                addQuadToArrays(bPos, bNorm, bCol, bUv, f0TL, f0TR, f1TR, f1TL, f0.up, topTint, topTint, u0 * 24, u1 * 24);

                const nLeft = f0.up.clone().addScaledVector(f0.right, -1).normalize();
                addQuadToArrays(bPos, bNorm, bCol, bUv, f0BL, f0TL, f1TL, f1BL, nLeft, cSlopeSide, cSlopeSide, u0 * 24, u1 * 24);

                const nRight = f0.up.clone().addScaledVector(f0.right, 1).normalize();
                addQuadToArrays(bPos, bNorm, bCol, bUv, f0TR, f0BR, f1BR, f1TR, nRight, cSlopeSide, cSlopeSide, u0 * 24, u1 * 24);
            } else {
                // Heavy Timber Trestle Bridge Stringer Beams directly below left/right rails
                [-0.14, 0.14].forEach((rx) => {
                    sweepPrism(bsPos, bsNorm, bsCol, bsUv, f0, f1, rx - 0.05, rx + 0.05, -0.05, 0.016, cStringer, cStringer, u0 * 16, u1 * 16);
                });
                // Raised Outside Safety Guardrails flanking timber deck
                [-0.255, 0.255].forEach((gx) => {
                    sweepPrism(bsPos, bsNorm, bsCol, bsUv, f0, f1, gx - 0.025, gx + 0.025, 0.036, 0.068, cGuard, cStringer, u0 * 16, u1 * 16);
                });
            }

            // Dual Steel Rails: Top Running Head (+0.056 to +0.072) + Vertical Steel Web (+0.041 to +0.056) + Lower Rail Foot Flange (+0.036 to +0.041)
            [-0.14, 0.14].forEach((rx) => {
                sweepPrism(rhPos, rhNorm, rhCol, rhUv, f0, f1, rx - 0.019, rx + 0.019, 0.056, 0.072, cSteelTop, cSteelWeb, u0 * 36, u1 * 36);
                sweepPrism(rwPos, rwNorm, rwCol, rwUv, f0, f1, rx - 0.011, rx + 0.011, 0.041, 0.056, cSteelWeb, cSteelWeb, u0 * 36, u1 * 36);
                sweepPrism(rwPos, rwNorm, rwCol, rwUv, f0, f1, rx - 0.025, rx + 0.025, 0.036, 0.041, cSteelWeb, cSteelWeb, u0 * 36, u1 * 36);
            });
        }

        const makeGeo = (pos, norm, col, uv) => {
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
            g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
            g.computeVertexNormals();
            return g;
        };

        // 360 Creosote Grained Sleepers + 720 Cast-Iron Tie Plates
        const sleeperCount = 360;
        const sMatrices = [];
        const pMatrices = [];
        const dummy = new THREE.Object3D();

        for (let i = 0; i < sleeperCount; i++) {
            const u = i / sleeperCount;
            const { position, up, right, quaternion } = getTrackFrame(u, TRACK_RADIUS);

            dummy.position.copy(position).addScaledVector(up, 0.022);
            dummy.quaternion.copy(quaternion);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            sMatrices.push(dummy.matrix.clone());

            dummy.position.copy(position).addScaledVector(up, 0.036).addScaledVector(right, -0.14);
            dummy.updateMatrix();
            pMatrices.push(dummy.matrix.clone());

            dummy.position.copy(position).addScaledVector(up, 0.036).addScaledVector(right, 0.14);
            dummy.updateMatrix();
            pMatrices.push(dummy.matrix.clone());
        }

        return {
            ballastGeo: makeGeo(bPos, bNorm, bCol, bUv),
            railHeadGeo: makeGeo(rhPos, rhNorm, rhCol, rhUv),
            railWebGeo: makeGeo(rwPos, rwNorm, rwCol, rwUv),
            bridgeStringerGeo: makeGeo(bsPos, bsNorm, bsCol, bsUv),
            sleeperMatrices: sMatrices,
            plateMatrices: pMatrices,
        };
    }, []);

    const sleepersRef = useRef();
    const platesRef = useRef();

    useEffect(() => {
        if (sleepersRef.current) {
            sleeperMatrices.forEach((m, i) => sleepersRef.current.setMatrixAt(i, m));
            sleepersRef.current.instanceMatrix.needsUpdate = true;
        }
        if (platesRef.current) {
            plateMatrices.forEach((m, i) => platesRef.current.setMatrixAt(i, m));
            platesRef.current.instanceMatrix.needsUpdate = true;
        }
    }, [sleeperMatrices, plateMatrices]);

    useEffect(() => {
        return () => {
            ballastGeo.dispose();
            railHeadGeo.dispose();
            railWebGeo.dispose();
            bridgeStringerGeo.dispose();
        };
    }, [ballastGeo, railHeadGeo, railWebGeo, bridgeStringerGeo]);

    return (
        <group>
            {/* Sloped Trapezoidal Crushed Stone Ballast Bed */}
            <mesh geometry={ballastGeo} receiveShadow>
                <meshStandardMaterial
                    vertexColors
                    map={textures.ballastMap}
                    bumpMap={textures.ballastMap}
                    bumpScale={0.025}
                    roughness={0.94}
                />
            </mesh>

            {/* Wooden Bridge Stringers & Safety Guardrails across the Lagoon */}
            <mesh geometry={bridgeStringerGeo} castShadow receiveShadow>
                <meshStandardMaterial
                    vertexColors
                    map={textures.woodMap}
                    roughness={0.86}
                />
            </mesh>

            {/* 350 Grained Oak Sleepers */}
            <instancedMesh ref={sleepersRef} args={[null, null, sleeperMatrices.length]} castShadow receiveShadow>
                <boxGeometry args={[0.45, 0.028, 0.082]} />
                <meshStandardMaterial map={textures.woodMap} bumpMap={textures.woodMap} bumpScale={0.012} roughness={0.86} />
            </instancedMesh>

            {/* 700 Cast-Iron Rail Fastener Plates */}
            <instancedMesh ref={platesRef} args={[null, null, plateMatrices.length]}>
                <boxGeometry args={[0.072, 0.014, 0.092]} />
                <meshStandardMaterial color="#27272A" metalness={0.78} roughness={0.42} />
            </instancedMesh>

            {/* Rolled Steel Rail Running Heads & Dark Steel Webs */}
            <mesh geometry={railHeadGeo}>
                <meshStandardMaterial vertexColors metalness={0.9} roughness={0.22} envMapIntensity={1.3} />
            </mesh>
            <mesh geometry={railWebGeo}>
                <meshStandardMaterial vertexColors metalness={0.72} roughness={0.48} />
            </mesh>
        </group>
    );
};

// Realistic Timber Trestle Bridge Bents, Lanterns & Boats Spanning the Turquoise Strait
const ViaductBridgeAndBoats = ({ textures }) => {
    const boat1Ref = useRef();
    const boat2Ref = useRef();

    const bents = useMemo(() => {
        const count = 8;
        const list = [];
        for (let i = 0; i <= count; i++) {
            const u = THREE.MathUtils.lerp(BRIDGE_RANGE.start + 0.004, BRIDGE_RANGE.end - 0.004, i / count);
            list.push({ u, frame: getTrackFrame(u, TRACK_RADIUS) });
        }
        return list;
    }, []);

    const boatFrames = useMemo(() => {
        const b1 = getTrackFrame(0.260, OCEAN_RADIUS + 0.03);
        b1.position.addScaledVector(b1.right, 1.38).normalize().multiplyScalar(OCEAN_RADIUS + 0.03);

        const b2 = getTrackFrame(0.288, OCEAN_RADIUS + 0.03);
        b2.position.addScaledVector(b2.right, -1.42).normalize().multiplyScalar(OCEAN_RADIUS + 0.03);
        return [b1, b2];
    }, []);

    useFrame((state) => {
        const t = state.clock.getElapsedTime();
        if (boat1Ref.current) {
            boat1Ref.current.rotation.z = Math.sin(t * 1.6) * 0.06;
            boat1Ref.current.rotation.x = Math.cos(t * 1.3) * 0.04;
        }
        if (boat2Ref.current) {
            boat2Ref.current.rotation.z = Math.cos(t * 1.4) * 0.06;
            boat2Ref.current.rotation.x = Math.sin(t * 1.2) * 0.04;
        }
    });

    return (
        <group>
            {/* Splayed Wooden A-Frame Trestle Bridge Bents & Bridge Lanterns */}
            {bents.map(({ u, frame }, idx) => (
                <group key={u} position={frame.position} quaternion={frame.quaternion}>
                    {/* Horizontal Timber Cap Beam supporting stringers */}
                    <mesh position={[0, -0.065, 0]}>
                        <boxGeometry args={[0.56, 0.06, 0.07]} />
                        <meshStandardMaterial map={textures.woodMap} color="#7A4A2E" roughness={0.85} />
                    </mesh>

                    {/* Splayed Left & Right Diagonal Timber Legs descending into the sea */}
                    <mesh position={[-0.22, -0.42, 0]} rotation={[0, 0, -0.18]}>
                        <boxGeometry args={[0.065, 0.78, 0.065]} />
                        <meshStandardMaterial map={textures.woodMap} color="#633A22" roughness={0.88} />
                    </mesh>
                    <mesh position={[0.22, -0.42, 0]} rotation={[0, 0, 0.18]}>
                        <boxGeometry args={[0.065, 0.78, 0.065]} />
                        <meshStandardMaterial map={textures.woodMap} color="#633A22" roughness={0.88} />
                    </mesh>

                    {/* Diagonal Sway X-Bracing */}
                    <mesh position={[0, -0.34, 0]} rotation={[0, 0, 0.55]}>
                        <boxGeometry args={[0.035, 0.58, 0.035]} />
                        <meshStandardMaterial map={textures.woodMap} color="#8C5A3B" roughness={0.88} />
                    </mesh>

                    {idx % 2 === 0 && (
                        <>
                            {/* Outrigger Iron Lanterns on Alternate Bents */}
                            <mesh position={[-0.31, 0.16, 0]}>
                                <cylinderGeometry args={[0.015, 0.018, 0.22, 6]} />
                                <meshStandardMaterial color="#3F3D56" metalness={0.6} />
                            </mesh>
                            <mesh position={[-0.31, 0.28, 0]}>
                                <sphereGeometry args={[0.038, 8, 8]} />
                                <meshStandardMaterial color="#FFFAF0" emissive="#FFB347" emissiveIntensity={1.6} />
                            </mesh>
                            <mesh position={[0.31, 0.16, 0]}>
                                <cylinderGeometry args={[0.015, 0.018, 0.22, 6]} />
                                <meshStandardMaterial color="#3F3D56" metalness={0.6} />
                            </mesh>
                            <mesh position={[0.31, 0.28, 0]}>
                                <sphereGeometry args={[0.038, 8, 8]} />
                                <meshStandardMaterial color="#FFFAF0" emissive="#FFB347" emissiveIntensity={1.6} />
                            </mesh>
                        </>
                    )}
                </group>
            ))}

            {/* Two Timber-Hulled Sailboats */}
            <group position={boatFrames[0].position} quaternion={boatFrames[0].quaternion}>
                <group ref={boat1Ref}>
                    <mesh position={[0, 0.03, 0]}>
                        <boxGeometry args={[0.17, 0.07, 0.38]} />
                        <meshStandardMaterial map={textures.woodMap} color="#8C5A3B" />
                    </mesh>
                    <mesh position={[0, 0.23, 0]}>
                        <cylinderGeometry args={[0.01, 0.014, 0.36, 8]} />
                        <meshStandardMaterial color="#7A4A2E" />
                    </mesh>
                    <mesh position={[0, 0.24, -0.02]} rotation={[0, Math.PI / 2, 0]}>
                        <coneGeometry args={[0.14, 0.28, 3]} />
                        <meshStandardMaterial color="#FFFAF0" roughness={0.8} />
                    </mesh>
                </group>
            </group>

            <group position={boatFrames[1].position} quaternion={boatFrames[1].quaternion}>
                <group ref={boat2Ref}>
                    <mesh position={[0, 0.03, 0]}>
                        <boxGeometry args={[0.16, 0.06, 0.34]} />
                        <meshStandardMaterial color="#D2563E" roughness={0.6} />
                    </mesh>
                    <mesh position={[0, 0.22, 0]}>
                        <cylinderGeometry args={[0.01, 0.013, 0.34, 8]} />
                        <meshStandardMaterial color="#7A4A2E" />
                    </mesh>
                    <mesh position={[0, 0.23, -0.02]} rotation={[0, Math.PI / 2, 0]}>
                        <coneGeometry args={[0.13, 0.26, 3]} />
                        <meshStandardMaterial color="#F1DDB5" roughness={0.8} />
                    </mesh>
                </group>
            </group>
        </group>
    );
};

// True Hollow Arched Mountain Cave Tunnel with Open Camera Corridor & Glowing Lanterns
const MountainTunnel = ({ textures }) => {
    const ribs = useMemo(() => {
        const count = 16;
        const arr = [];
        for (let i = 0; i <= count; i++) {
            const u = THREE.MathUtils.lerp(TUNNEL_RANGE.start, TUNNEL_RANGE.end, i / count);
            arr.push({
                u,
                idx: i,
                isPortal: i === 0 || i === count,
                frame: getTrackFrame(u, TRACK_RADIUS),
            });
        }
        return arr;
    }, []);

    const midFrame = useMemo(
        () => getTrackFrame((TUNNEL_RANGE.start + TUNNEL_RANGE.end) * 0.5, TRACK_RADIUS),
        []
    );

    return (
        <group>
            {/* Central Warm Cave Interior Point Light so rails & granite glow as train/camera enters */}
            <group position={midFrame.position} quaternion={midFrame.quaternion}>
                <pointLight position={[0, 0.65, 0]} intensity={2.4} distance={4.5} color="#FFB347" />
            </group>

            {ribs.map(({ u, idx, isPortal, frame }) => (
                <group key={u} position={frame.position} quaternion={frame.quaternion}>
                    {/* Outer Alpine Rocky Ridge Flanks (Clear of interior cave bore!) */}
                    <mesh position={[-1.08, 0.56, 0]} scale={[1.1, 1.4 + (idx % 3) * 0.24, 1.15]}>
                        <coneGeometry args={[0.62, 1.55, 7]} />
                        <meshStandardMaterial map={textures.stoneMap} color="#52524E" roughness={0.92} />
                    </mesh>
                    <mesh position={[1.08, 0.56, 0]} scale={[1.1, 1.35 + ((idx + 1) % 3) * 0.24, 1.15]}>
                        <coneGeometry args={[0.62, 1.55, 7]} />
                        <meshStandardMaterial map={textures.stoneMap} color="#52524E" roughness={0.92} />
                    </mesh>

                    {/* High Alpine Frost Caps on Peaks */}
                    {idx > 2 && idx < 14 && idx % 2 === 0 && (
                        <>
                            <mesh position={[-1.08, 1.28 + (idx % 3) * 0.24, 0]}>
                                <coneGeometry args={[0.26, 0.48, 7]} />
                                <meshStandardMaterial color="#E2E8F0" roughness={0.78} />
                            </mesh>
                            <mesh position={[1.08, 1.24 + ((idx + 1) % 3) * 0.24, 0]}>
                                <coneGeometry args={[0.26, 0.48, 7]} />
                                <meshStandardMaterial color="#E2E8F0" roughness={0.78} />
                            </mesh>
                        </>
                    )}

                    {/* Wide Hollow Cave Walls (Inner clearance |x| >= 0.44) */}
                    <mesh position={[-0.56, 0.42, 0]} receiveShadow>
                        <boxGeometry args={[0.22, 0.86, 0.34]} />
                        <meshStandardMaterial map={textures.stoneMap} color={isPortal ? '#6B6A64' : '#2E2D2B'} roughness={0.9} />
                    </mesh>
                    <mesh position={[0.56, 0.42, 0]} receiveShadow>
                        <boxGeometry args={[0.22, 0.86, 0.34]} />
                        <meshStandardMaterial map={textures.stoneMap} color={isPortal ? '#6B6A64' : '#2E2D2B'} roughness={0.9} />
                    </mesh>

                    {/* Angled Masonry Vault Haunches opening above y = 0.88 */}
                    <mesh position={[-0.38, 0.90, 0]} rotation={[0, 0, -0.58]}>
                        <boxGeometry args={[0.24, 0.36, 0.34]} />
                        <meshStandardMaterial map={textures.stoneMap} color={isPortal ? '#78756E' : '#3C3A36'} roughness={0.88} />
                    </mesh>
                    <mesh position={[0.38, 0.90, 0]} rotation={[0, 0, 0.58]}>
                        <boxGeometry args={[0.24, 0.36, 0.34]} />
                        <meshStandardMaterial map={textures.stoneMap} color={isPortal ? '#78756E' : '#3C3A36'} roughness={0.88} />
                    </mesh>

                    {/* High Hollow Arch Crown Keystones above y = 1.04 (keeps center open to camera!) */}
                    <mesh position={[0, 1.06, 0]}>
                        <boxGeometry args={[0.72, 0.22, 0.36]} />
                        <meshStandardMaterial map={textures.stoneMap} color={isPortal ? '#85827A' : '#45433E'} roughness={0.88} />
                    </mesh>

                    {/* Upper Granite Ridge Saddle Sitting Strictly Above Cave Ceiling (y >= 1.24) */}
                    {!isPortal && (
                        <mesh position={[0, 1.38, 0]} scale={[1.3, 0.52 + (idx % 2) * 0.14, 1.05]}>
                            <dodecahedronGeometry args={[0.42, 1]} />
                            <meshStandardMaterial
                                map={textures.stoneMap}
                                color={idx > 4 && idx < 12 ? '#E2E8F0' : '#5C5B55'}
                                roughness={0.88}
                            />
                        </mesh>
                    )}

                    {/* Warm Glowing Amber Mine Sconces along Upper Inner Walls */}
                    {idx % 3 === 0 && (
                        <>
                            <mesh position={[-0.41, 0.56, 0]}>
                                <sphereGeometry args={[0.042, 8, 8]} />
                                <meshStandardMaterial color="#FFFAF0" emissive="#FFB347" emissiveIntensity={2.2} />
                            </mesh>
                            <mesh position={[0.41, 0.56, 0]}>
                                <sphereGeometry args={[0.042, 8, 8]} />
                                <meshStandardMaterial color="#FFFAF0" emissive="#FFB347" emissiveIntensity={2.2} />
                            </mesh>
                        </>
                    )}
                </group>
            ))}
        </group>
    );
};

// Realistic Multi-Part Organic Trees, Foliage, Rocks & Street Lamps (1 draw call per layer via InstancedMesh!)
const RealNatureProps = ({ textures }) => {
    const {
        pineTrunkMats,
        pineTier1Mats,
        pineTier2Mats,
        pineTier3Mats,
        oakTrunkMats,
        oakCanopyMats,
        oakSubLeafMats,
        autumnCanopyMats,
        rockMats,
    } = useMemo(() => {
        const rng = createRng(202612);
        const pTrunks = [];
        const pTier1 = [];
        const pTier2 = [];
        const pTier3 = [];
        const oTrunks = [];
        const oCanopies = [];
        const oSub = [];
        const aCanopies = [];
        const rocks = [];

        const dummy = new THREE.Object3D();
        const upVec = new THREE.Vector3(0, 1, 0);

        const placeMat = (dir, radiusOffset, scaleXYZ, yaw) => {
            const pos = dir.clone().multiplyScalar(radiusOffset);
            const q = new THREE.Quaternion().setFromUnitVectors(upVec, dir);
            const spin = new THREE.Quaternion().setFromAxisAngle(dir, yaw);
            q.premultiply(spin);
            dummy.position.copy(pos);
            dummy.quaternion.copy(q);
            if (Array.isArray(scaleXYZ)) {
                dummy.scale.set(scaleXYZ[0], scaleXYZ[1], scaleXYZ[2]);
            } else {
                dummy.scale.setScalar(scaleXYZ);
            }
            dummy.updateMatrix();
            return dummy.matrix.clone();
        };

        let attempts = 0;
        let treesPlaced = 0;
        while (treesPlaced < 200 && attempts < 1600) {
            attempts++;
            const theta = 2 * Math.PI * rng();
            const phi = Math.acos(2 * rng() - 1);
            const dir = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            ).normalize();

            const surf = evaluatePlanetVertex(dir);
            if (surf.isWater || surf.radius < OCEAN_RADIUS + 0.08 || surf.arcDist < 0.75) continue;

            const nearStation = STATIONS.some(
                (s) => Math.abs(shortestDeltaU(surf.u, s.u)) < 0.028 && surf.arcDist < 1.38
            );
            if (nearStation) continue;

            const nearTunnel =
                surf.u >= TUNNEL_RANGE.start - 0.02 &&
                surf.u <= TUNNEL_RANGE.end + 0.02 &&
                surf.arcDist < 1.85;
            if (nearTunnel) continue;

            const scale = 0.72 + rng() * 0.58;
            const yaw = rng() * Math.PI * 2;

            if (surf.elevation > 0.34) {
                rocks.push(placeMat(dir, surf.radius + 0.02, [scale, scale * 0.7, scale * 1.1], yaw));
            } else if (rng() < 0.58) {
                // Multi-Tiered Realistic Spruce/Pine Tree (Bark Trunk + 3 Overlapping Cones)
                treesPlaced++;
                pTrunks.push(placeMat(dir, surf.radius + 0.14 * scale, scale, yaw));
                pTier1.push(placeMat(dir, surf.radius + 0.25 * scale, scale, yaw));
                pTier2.push(placeMat(dir, surf.radius + 0.38 * scale, scale * 0.85, yaw + 0.7));
                pTier3.push(placeMat(dir, surf.radius + 0.51 * scale, scale * 0.65, yaw + 1.4));
            } else {
                // Realistic Clustered Broadleaf Oak / Maple Tree (Bark Trunk + Multi-Clustered Organic Canopy)
                treesPlaced++;
                oTrunks.push(placeMat(dir, surf.radius + 0.13 * scale, scale, yaw));

                const tangentA = new THREE.Vector3(1, 0, 0).cross(dir);
                if (tangentA.lengthSq() < 0.001) tangentA.set(0, 1, 0).cross(dir);
                tangentA.normalize();
                const tangentB = new THREE.Vector3().crossVectors(dir, tangentA).normalize();

                const sideOffset1 = dir.clone().addScaledVector(tangentA, 0.015 * scale).normalize();
                const sideOffset2 = dir.clone().addScaledVector(tangentB, -0.014 * scale).normalize();

                if (rng() < 0.18) {
                    aCanopies.push(placeMat(dir, surf.radius + 0.31 * scale, [scale * 1.08, scale * 0.85, scale], yaw));
                } else {
                    oCanopies.push(placeMat(dir, surf.radius + 0.31 * scale, [scale * 1.1, scale * 0.86, scale * 1.05], yaw));
                    oSub.push(placeMat(sideOffset1, surf.radius + 0.28 * scale, scale * 0.78, yaw + 0.8));
                    oSub.push(placeMat(sideOffset2, surf.radius + 0.29 * scale, scale * 0.72, yaw + 1.9));
                }
            }
        }

        // Natural Scattered Granite Boulders
        for (let i = 0; i < 36; i++) {
            const theta = 2 * Math.PI * rng();
            const phi = Math.acos(2 * rng() - 1);
            const dir = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            ).normalize();
            const surf = evaluatePlanetVertex(dir);
            if (!surf.isWater && surf.arcDist > 0.85) {
                const s = 0.5 + rng() * 0.65;
                rocks.push(placeMat(dir, surf.radius + 0.01, [s * 1.2, s * 0.75, s], rng() * 6));
            }
        }

        return {
            pineTrunkMats: pTrunks,
            pineTier1Mats: pTier1,
            pineTier2Mats: pTier2,
            pineTier3Mats: pTier3,
            oakTrunkMats: oTrunks,
            oakCanopyMats: oCanopies,
            oakSubLeafMats: oSub,
            autumnCanopyMats: aCanopies,
            rockMats: rocks,
        };
    }, []);

    const pTrunksRef = useRef();
    const pTier1Ref = useRef();
    const pTier2Ref = useRef();
    const pTier3Ref = useRef();
    const oTrunksRef = useRef();
    const oCanopyRef = useRef();
    const oSubRef = useRef();
    const aCanopyRef = useRef();
    const rocksRef = useRef();

    useEffect(() => {
        const fill = (ref, list) => {
            if (!ref.current || list.length === 0) return;
            list.forEach((m, i) => ref.current.setMatrixAt(i, m));
            ref.current.instanceMatrix.needsUpdate = true;
        };
        fill(pTrunksRef, pineTrunkMats);
        fill(pTier1Ref, pineTier1Mats);
        fill(pTier2Ref, pineTier2Mats);
        fill(pTier3Ref, pineTier3Mats);
        fill(oTrunksRef, oakTrunkMats);
        fill(oCanopyRef, oakCanopyMats);
        fill(oSubRef, oakSubLeafMats);
        fill(aCanopyRef, autumnCanopyMats);
        fill(rocksRef, rockMats);
    });

    const {
        pineGeo1,
        pineGeo2,
        pineGeo3,
        oakCrownGeo,
        sakuraCrownGeo,
    } = useMemo(() => ({
        pineGeo1: createScallopedPineGeo(0.20, 0.26, 111, ['#6A9A3E', '#4F8F3A', '#2E6B50']),
        pineGeo2: createScallopedPineGeo(0.17, 0.24, 222, ['#9CC45A', '#6A9A3E', '#2E6B50']),
        pineGeo3: createScallopedPineGeo(0.13, 0.22, 333, ['#9CC45A', '#4F8F3A', '#2E6B50']),
        oakCrownGeo: createPerturbedFoliageGeo(0.16, 1, 444, ['#9CC45A', '#6A9A3E', '#4F8F3A']),
        sakuraCrownGeo: createPerturbedFoliageGeo(0.16, 1, 555, ['#F9B4C9', '#EE8AA8', '#C2577A']),
    }), []);

    useEffect(() => {
        return () => {
            pineGeo1.dispose();
            pineGeo2.dispose();
            pineGeo3.dispose();
            oakCrownGeo.dispose();
            sakuraCrownGeo.dispose();
        };
    }, [pineGeo1, pineGeo2, pineGeo3, oakCrownGeo, sakuraCrownGeo]);

    return (
        <group>
            {/* Pine Trunks (Textured Furrowed Bark) */}
            {pineTrunkMats.length > 0 && (
                <instancedMesh ref={pTrunksRef} args={[null, null, pineTrunkMats.length]} castShadow>
                    <cylinderGeometry args={[0.028, 0.048, 0.28, 6]} />
                    <meshStandardMaterial map={textures.barkMap} bumpMap={textures.barkMap} bumpScale={0.015} roughness={0.92} />
                </instancedMesh>
            )}
            {/* 3 Dense Scalloped 3-Tone Evergreen Needle Tiers */}
            {pineTier1Mats.length > 0 && (
                <instancedMesh ref={pTier1Ref} args={[pineGeo1, null, pineTier1Mats.length]} castShadow receiveShadow>
                    <meshStandardMaterial vertexColors roughness={0.86} flatShading />
                </instancedMesh>
            )}
            {pineTier2Mats.length > 0 && (
                <instancedMesh ref={pTier2Ref} args={[pineGeo2, null, pineTier2Mats.length]} castShadow>
                    <meshStandardMaterial vertexColors roughness={0.86} flatShading />
                </instancedMesh>
            )}
            {pineTier3Mats.length > 0 && (
                <instancedMesh ref={pTier3Ref} args={[pineGeo3, null, pineTier3Mats.length]} castShadow>
                    <meshStandardMaterial vertexColors roughness={0.85} flatShading />
                </instancedMesh>
            )}

            {/* Broadleaf Trunks */}
            {oakTrunkMats.length > 0 && (
                <instancedMesh ref={oTrunksRef} args={[null, null, oakTrunkMats.length]} castShadow>
                    <cylinderGeometry args={[0.025, 0.045, 0.26, 6]} />
                    <meshStandardMaterial map={textures.barkMap} bumpMap={textures.barkMap} bumpScale={0.015} roughness={0.92} />
                </instancedMesh>
            )}
            {/* Perturbed Organic 3-Tone Broadleaf Foilage Crowns */}
            {oakCanopyMats.length > 0 && (
                <instancedMesh ref={oCanopyRef} args={[oakCrownGeo, null, oakCanopyMats.length]} castShadow receiveShadow>
                    <meshStandardMaterial vertexColors roughness={0.84} flatShading />
                </instancedMesh>
            )}
            {oakSubLeafMats.length > 0 && (
                <instancedMesh ref={oSubRef} args={[oakCrownGeo, null, oakSubLeafMats.length]} castShadow>
                    <meshStandardMaterial vertexColors roughness={0.84} flatShading />
                </instancedMesh>
            )}
            {/* Cherry Blossom Sakura Trees */}
            {autumnCanopyMats.length > 0 && (
                <instancedMesh ref={aCanopyRef} args={[sakuraCrownGeo, null, autumnCanopyMats.length]} castShadow>
                    <meshStandardMaterial vertexColors roughness={0.82} flatShading />
                </instancedMesh>
            )}

            {/* Textured Granite Rocks */}
            {rockMats.length > 0 && (
                <instancedMesh ref={rocksRef} args={[null, null, rockMats.length]} castShadow receiveShadow>
                    <dodecahedronGeometry args={[0.14, 1]} />
                    <meshStandardMaterial map={textures.stoneMap} color="#6E6E68" roughness={0.94} />
                </instancedMesh>
            )}
        </group>
    );
};

// Detailed Heritage Stations & Real-World Architecture
const StationMonument = ({ station, textures, isActive, isVisited, onSelectStation }) => {
    const propAnimRef = useRef();
    const ringRef = useRef();

    const frame = useMemo(() => getTrackFrame(station.u, TRACK_RADIUS), [station.u]);
    const signTexture = useMemo(() => createStationSignTexture(station), [station]);

    useEffect(() => {
        return () => signTexture.dispose();
    }, [signTexture]);

    useFrame((state) => {
        const t = state.clock.getElapsedTime();
        if (propAnimRef.current) {
            propAnimRef.current.rotation.y = t * (station.id === 'skills' ? 2.1 : 0.75);
        }
        if (ringRef.current) {
            const pulse = isActive ? 1 + Math.sin(t * 4) * 0.08 : 1;
            ringRef.current.scale.setScalar(pulse);
        }
    });

    const handleClick = (e) => {
        e.stopPropagation();
        onSelectStation(station.index);
    };

    const handlePointerOver = (e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
    };

    const handlePointerOut = () => {
        document.body.style.cursor = 'auto';
    };

    return (
        <group
            position={frame.position}
            quaternion={frame.quaternion}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
        >
            {/* Subtle Ground Docking Ring Around Track */}
            <mesh ref={ringRef} position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.48, 28]} />
                <meshBasicMaterial
                    color={isActive ? '#FBBF24' : isVisited ? '#10B981' : '#94A3B8'}
                    side={THREE.DoubleSide}
                    transparent
                    opacity={isActive ? 0.85 : 0.35}
                />
            </mesh>

            {/* Heritage Masonry & Timber Train Station Platform */}
            <group position={[0.62, 0.04, 0]}>
                {/* Stone Platform Base */}
                <mesh position={[0, 0.04, 0]} receiveShadow>
                    <boxGeometry args={[0.56, 0.12, 1.48]} />
                    <meshStandardMaterial map={textures.stoneMap} color="#78716C" roughness={0.85} />
                </mesh>
                {/* Warm Timber Platform Floor Edge */}
                <mesh position={[-0.25, 0.102, 0]}>
                    <boxGeometry args={[0.06, 0.015, 1.46]} />
                    <meshStandardMaterial color="#D97706" emissive="#B45309" emissiveIntensity={isActive ? 0.9 : 0.2} />
                </mesh>

                {/* Timber Canopy Pillars & Slanted Terracotta/Slate Roof */}
                <mesh position={[0.12, 0.34, -0.46]}>
                    <cylinderGeometry args={[0.024, 0.024, 0.56, 8]} />
                    <meshStandardMaterial map={textures.woodMap} color="#3E2723" />
                </mesh>
                <mesh position={[0.12, 0.34, 0.46]}>
                    <cylinderGeometry args={[0.024, 0.024, 0.56, 8]} />
                    <meshStandardMaterial map={textures.woodMap} color="#3E2723" />
                </mesh>
                <mesh position={[0.02, 0.64, 0]} rotation={[0, 0, -0.15]}>
                    <boxGeometry args={[0.62, 0.06, 1.40]} />
                    <meshStandardMaterial color="#D2563E" roughness={0.55} />
                </mesh>

                {/* Two Warm Tungsten Platform Lanterns */}
                <mesh position={[-0.18, 0.54, -0.46]}>
                    <sphereGeometry args={[0.032, 8, 8]} />
                    <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.6} />
                </mesh>
                <mesh position={[-0.18, 0.54, 0.46]}>
                    <sphereGeometry args={[0.032, 8, 8]} />
                    <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.6} />
                </mesh>

                {/* Subtle Eave Nameplate tucked neatly against the Station Roof Edge */}
                <group position={[-0.22, 0.67, 0]}>
                    <mesh position={[-0.02, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
                        <planeGeometry args={[0.88, 0.24]} />
                        <meshBasicMaterial map={signTexture} />
                    </mesh>
                    <mesh position={[0.02, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                        <planeGeometry args={[0.88, 0.24]} />
                        <meshBasicMaterial map={signTexture} />
                    </mesh>
                </group>
            </group>

            {/* Real-World Miniature Architecture on Left Side (-X) */}
            <group position={[-0.86, 0.0, 0]}>
                {station.id === 'home' && (
                    /* Cozy Timber Cabin + Red/Stone Coastal Lighthouse */
                    <group>
                        <mesh position={[0, 0.22, 0.34]}>
                            <boxGeometry args={[0.50, 0.40, 0.50]} />
                            <meshStandardMaterial map={textures.woodMap} color="#7C4A2D" roughness={0.85} />
                        </mesh>
                        <mesh position={[0, 0.54, 0.34]} rotation={[0, Math.PI / 4, 0]}>
                            <coneGeometry args={[0.42, 0.30, 4]} />
                            <meshStandardMaterial color="#3F2E21" roughness={0.8} />
                        </mesh>
                        {/* Glowing Cottage Windows */}
                        <mesh position={[0.255, 0.23, 0.34]}>
                            <boxGeometry args={[0.02, 0.14, 0.22]} />
                            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.6} />
                        </mesh>
                        {/* Red & Cream Coastal Lighthouse */}
                        <mesh position={[-0.08, 0.48, -0.44]}>
                            <cylinderGeometry args={[0.10, 0.17, 0.90, 12]} />
                            <meshStandardMaterial color="#B91C1C" roughness={0.6} />
                        </mesh>
                        <mesh position={[-0.08, 0.50, -0.44]}>
                            <cylinderGeometry args={[0.125, 0.145, 0.28, 12]} />
                            <meshStandardMaterial color="#E7E5E4" roughness={0.6} />
                        </mesh>
                        <group ref={propAnimRef} position={[-0.08, 0.98, -0.44]}>
                            <mesh>
                                <cylinderGeometry args={[0.10, 0.10, 0.12, 12]} />
                                <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={2.0} />
                            </mesh>
                        </group>
                    </group>
                )}

                {station.id === 'about' && (
                    /* University Masonry Observatory with Patinated Copper Dome */
                    <group>
                        <mesh position={[0, 0.26, 0]}>
                            <cylinderGeometry args={[0.34, 0.38, 0.52, 14]} />
                            <meshStandardMaterial map={textures.stoneMap} color="#9CA3AF" roughness={0.85} />
                        </mesh>
                        <mesh position={[0, 0.52, 0]}>
                            <sphereGeometry args={[0.34, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                            <meshStandardMaterial color="#2F6B5D" metalness={0.45} roughness={0.35} />
                        </mesh>
                        <group ref={propAnimRef} position={[0, 0.65, 0]}>
                            <mesh rotation={[0, 0, -0.48]} position={[0.22, 0.1, 0]}>
                                <cylinderGeometry args={[0.055, 0.075, 0.42, 10]} />
                                <meshStandardMaterial color="#D4AF37" metalness={0.75} roughness={0.25} />
                            </mesh>
                        </group>
                    </group>
                )}

                {station.id === 'projects' && (
                    /* Real Glass & Steel Harbor Skyline + Port Crane */
                    <group>
                        <mesh position={[0, 0.52, -0.25]}>
                            <boxGeometry args={[0.36, 1.04, 0.36]} />
                            <meshStandardMaterial color="#1E3A5F" metalness={0.78} roughness={0.18} envMapIntensity={1.4} />
                        </mesh>
                        <mesh position={[-0.16, 0.36, 0.28]}>
                            <boxGeometry args={[0.32, 0.72, 0.32]} />
                            <meshStandardMaterial color="#27272A" metalness={0.6} roughness={0.35} />
                        </mesh>
                        {/* Warm lit skyscraper window strips */}
                        <mesh position={[0, 0.56, -0.25]}>
                            <boxGeometry args={[0.37, 0.08, 0.37]} />
                            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={1.0} />
                        </mesh>
                        <group ref={propAnimRef} position={[0, 1.15, -0.25]}>
                            <mesh>
                                <cylinderGeometry args={[0.02, 0.02, 0.25, 6]} />
                                <meshStandardMaterial color="#94A3B8" />
                            </mesh>
                            <mesh position={[0, 0.13, 0]}>
                                <sphereGeometry args={[0.035, 8, 8]} />
                                <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.8} />
                            </mesh>
                        </group>
                    </group>
                )}

                {station.id === 'skills' && (
                    /* Brick Engineering Shed + Modern Wind Turbine Generator */
                    <group>
                        <mesh position={[0, 0.22, 0.25]}>
                            <boxGeometry args={[0.48, 0.42, 0.56]} />
                            <meshStandardMaterial map={textures.stoneMap} color="#7F1D1D" roughness={0.85} />
                        </mesh>
                        <mesh position={[0, 0.45, 0.25]}>
                            <boxGeometry args={[0.52, 0.06, 0.60]} />
                            <meshStandardMaterial color="#334155" metalness={0.4} />
                        </mesh>
                        {/* Wind Turbine Tower & Blades */}
                        <mesh position={[-0.1, 0.58, -0.35]}>
                            <cylinderGeometry args={[0.03, 0.055, 1.15, 10]} />
                            <meshStandardMaterial color="#E5E7EB" metalness={0.3} roughness={0.35} />
                        </mesh>
                        <group position={[-0.1, 1.15, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
                            <group ref={propAnimRef}>
                                {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
                                    <group key={i} rotation={[0, ang, 0]}>
                                        <mesh position={[0.20, 0, 0]} rotation={[0.15, 0, Math.PI / 2]}>
                                            <boxGeometry args={[0.045, 0.40, 0.012]} />
                                            <meshStandardMaterial color="#F3F4F6" roughness={0.3} />
                                        </mesh>
                                    </group>
                                ))}
                            </group>
                        </group>
                    </group>
                )}

                {station.id === 'honors' && (
                    /* Classical Limestone Monument Arch + Eternal Brass Flame */
                    <group>
                        <mesh position={[0, 0.12, 0]}>
                            <boxGeometry args={[0.54, 0.22, 0.64]} />
                            <meshStandardMaterial map={textures.stoneMap} color="#A8A29E" roughness={0.85} />
                        </mesh>
                        <mesh position={[0, 0.46, -0.18]}>
                            <cylinderGeometry args={[0.07, 0.09, 0.56, 10]} />
                            <meshStandardMaterial color="#D6D3D1" roughness={0.8} />
                        </mesh>
                        <mesh position={[0, 0.46, 0.18]}>
                            <cylinderGeometry args={[0.07, 0.09, 0.56, 10]} />
                            <meshStandardMaterial color="#D6D3D1" roughness={0.8} />
                        </mesh>
                        <mesh position={[0, 0.78, 0]}>
                            <boxGeometry args={[0.22, 0.14, 0.56]} />
                            <meshStandardMaterial map={textures.stoneMap} color="#E7E5E4" roughness={0.75} />
                        </mesh>
                        <group ref={propAnimRef} position={[0, 0.96, 0]}>
                            <mesh>
                                <octahedronGeometry args={[0.12, 0]} />
                                <meshStandardMaterial color="#D4AF37" emissive="#B45309" emissiveIntensity={0.8} metalness={0.85} roughness={0.2} />
                            </mesh>
                        </group>
                    </group>
                )}

                {station.id === 'contact' && (
                    /* Deep Space Telemetry Dish Array & Lattice Mast */
                    <group>
                        <mesh position={[0, 0.46, 0]}>
                            <cylinderGeometry args={[0.05, 0.14, 0.92, 8]} />
                            <meshStandardMaterial color="#CBD5E1" metalness={0.6} roughness={0.3} />
                        </mesh>
                        <group ref={propAnimRef} position={[0, 0.96, 0]}>
                            <mesh rotation={[0.55, 0, 0]}>
                                <coneGeometry args={[0.34, 0.22, 16, 1, true]} />
                                <meshStandardMaterial color="#E2E8F0" metalness={0.5} roughness={0.25} side={THREE.DoubleSide} />
                            </mesh>
                            <mesh position={[0, 0.12, 0]}>
                                <sphereGeometry args={[0.04, 8, 8]} />
                                <meshStandardMaterial color="#F87171" emissive="#EF4444" emissiveIntensity={2.0} />
                            </mesh>
                        </group>
                    </group>
                )}
            </group>
        </group>
    );
};

// Origami Paper Mail Airplane launching from Contact Station into twilight space
const PaperMailPlane = () => {
    const planeRef = useRef();
    const ageRef = useRef(0);

    const originFrame = useMemo(() => {
        const contactStation = STATIONS[5] || STATIONS[STATIONS.length - 1];
        return getTrackFrame(contactStation.u, TRACK_RADIUS + 0.55);
    }, []);

    const origamiGeo = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        // Nose points toward +Z (Object3D.lookAt forward axis)
        const nose = [0, 0, 0.28];
        const lTip = [-0.18, 0.04, -0.18];
        const rTip = [0.18, 0.04, -0.18];
        const lFold = [-0.022, 0.008, -0.15];
        const rFold = [0.022, 0.008, -0.15];
        const keel = [0, -0.06, -0.14];

        const verts = new Float32Array([
            ...nose, ...lTip, ...lFold,
            ...nose, ...rFold, ...rTip,
            ...nose, ...lFold, ...keel,
            ...nose, ...keel, ...rFold,
        ]);
        geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        geo.computeVertexNormals();
        return geo;
    }, []);

    useEffect(() => () => origamiGeo.dispose(), [origamiGeo]);

    const tmpPos = useRef(new THREE.Vector3());
    const tmpNext = useRef(new THREE.Vector3());

    const computePos = (tVal, out) => {
        const climb = Math.pow(tVal, 1.25) * 4.8;
        const arcFwd = tVal * 2.1;
        const weaveRight = Math.sin(tVal * Math.PI * 2.2) * 0.48;
        out.copy(originFrame.position)
            .addScaledVector(originFrame.up, climb)
            .addScaledVector(originFrame.fwd, arcFwd)
            .addScaledVector(originFrame.right, weaveRight);
        return out;
    };

    useFrame((_, delta) => {
        if (!planeRef.current) return;
        ageRef.current += Math.min(delta, 0.05);
        const duration = 3.8;
        const t = ageRef.current / duration;

        if (t >= 1) {
            planeRef.current.visible = false;
            return;
        }

        planeRef.current.visible = true;
        computePos(t, tmpPos.current);
        computePos(Math.min(1.02, t + 0.02), tmpNext.current);

        planeRef.current.position.copy(tmpPos.current);
        planeRef.current.up.copy(originFrame.up);
        planeRef.current.lookAt(tmpNext.current);
        planeRef.current.rotateZ(Math.cos(t * Math.PI * 2.2) * 0.32);

        const fadeScale = t < 0.08 ? t / 0.08 : t > 0.8 ? Math.max(0.01, (1 - t) / 0.2) : 1;
        planeRef.current.scale.setScalar(fadeScale * 1.15);
    });

    return (
        <group ref={planeRef}>
            <mesh geometry={origamiGeo} castShadow>
                <meshStandardMaterial
                    color="#FFFAF0"
                    emissive="#FFB347"
                    emissiveIntensity={0.28}
                    roughness={0.5}
                    side={THREE.DoubleSide}
                />
            </mesh>
            {/* Air-mail crimson badge stripe */}
            <mesh position={[0, 0.014, 0.02]}>
                <boxGeometry args={[0.045, 0.008, 0.14]} />
                <meshStandardMaterial color="#D2563E" roughness={0.45} />
            </mesh>
        </group>
    );
};

const GlobeTerrain = ({ textures, activeStationIndex, visitedStations, onSelectStation, mailFlights = [] }) => {
    const oceanMeshRef = useRef();

    const globeGeo = useMemo(() => {
        const base = new THREE.IcosahedronGeometry(1, 5);
        const posAttr = base.attributes.position;
        const colors = new Float32Array(posAttr.count * 3);
        const dir = new THREE.Vector3();

        for (let i = 0; i < posAttr.count; i++) {
            dir.fromBufferAttribute(posAttr, i).normalize();
            const surf = evaluatePlanetVertex(dir);
            posAttr.setXYZ(i, dir.x * surf.radius, dir.y * surf.radius, dir.z * surf.radius);
            colors[i * 3] = surf.color.r;
            colors[i * 3 + 1] = surf.color.g;
            colors[i * 3 + 2] = surf.color.b;
        }

        base.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        base.computeVertexNormals();
        return base;
    }, []);

    useEffect(() => {
        return () => globeGeo.dispose();
    }, [globeGeo]);

    // Slowly animate ocean current wave ripples
    useFrame((_, delta) => {
        const dt = Math.min(delta, 0.05);
        if (oceanMeshRef.current?.material?.normalMap) {
            oceanMeshRef.current.material.normalMap.offset.x += dt * 0.018;
            oceanMeshRef.current.material.normalMap.offset.y += dt * 0.011;
        }
    });

    const handleGlobeDoubleClick = (e) => {
        if (!e.point) return;
        const dir = e.point.clone().normalize();
        const { u } = getClosestTrackInfo(dir);
        let bestIdx = 0;
        let bestDist = 999;
        STATIONS.forEach((s, idx) => {
            const d = Math.abs(shortestDeltaU(u, s.u));
            if (d < bestDist) {
                bestDist = d;
                bestIdx = idx;
            }
        });
        if (bestDist < 0.08) {
            onSelectStation(bestIdx);
        }
    };

    return (
        <group>
            {/* Sunlit Miniature Earth Biomes (faceted sunlit relief + natural bump texture) */}
            <mesh geometry={globeGeo} onDoubleClick={handleGlobeDoubleClick} receiveShadow castShadow>
                <meshStandardMaterial
                    vertexColors
                    bumpMap={textures.terrainBump}
                    bumpScale={0.028}
                    roughness={0.86}
                    metalness={0.02}
                    flatShading
                />
            </mesh>

            {/* Clear Turquoise Lagoons & Ocean Channels with Animated Ripples */}
            <mesh ref={oceanMeshRef} receiveShadow>
                <sphereGeometry args={[OCEAN_RADIUS, 64, 48]} />
                <meshStandardMaterial
                    color="#2D8899"
                    normalMap={textures.oceanNormalMap}
                    normalScale={[0.38, 0.38]}
                    roughness={0.18}
                    metalness={0.16}
                    envMapIntensity={1.1}
                />
            </mesh>

            {/* Sunlit Sculpted Clouds Orbiting the Planet */}
            <OrbitingSculptedClouds />

            {/* Real Crushed Ballast, Creosote Sleepers, Iron Tie Plates & Rolled Steel Rails */}
            <RealTrackSystem textures={textures} />

            {/* Masonry Ocean Viaduct Bridge & Wooden Boats */}
            <ViaductBridgeAndBoats textures={textures} />

            {/* Granite Alpine Mountain Tunnel */}
            <MountainTunnel textures={textures} />

            {/* Multi-Part Organic Botanical Pine, Oak, Autumn Trees & Granite Rocks */}
            <RealNatureProps textures={textures} />

            {/* 6 Heritage Railway Stations & Real Landmarks */}
            {STATIONS.map((station) => (
                <StationMonument
                    key={station.id}
                    station={station}
                    textures={textures}
                    isActive={activeStationIndex === station.index}
                    isVisited={visitedStations.has(normalizeU(station.u).toFixed(2)) || visitedStations.has(station.index)}
                    onSelectStation={onSelectStation}
                />
            ))}

            {/* Origami Paper Mail Planes flying out on Postcard Submit */}
            {mailFlights.map((flight) => (
                <PaperMailPlane key={flight.id} />
            ))}
        </group>
    );
};

export default React.memo(GlobeTerrain);
