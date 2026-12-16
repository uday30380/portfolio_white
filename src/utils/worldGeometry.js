import * as THREE from 'three';

export const GLOBE_RADIUS = 8.0;
export const OCEAN_RADIUS = 7.97;
export const TRACK_RADIUS = 8.11;

export const STATIONS = [
    {
        id: 'home',
        index: 0,
        u: 0 / 6,
        code: '01',
        boardLabel: 'ORIGIN BAY',
        name: 'Origin Bay',
        section: 'Home',
        subtitle: 'Hero · Intro · Highlights',
        biome: 'Sunlit Harbor & Cottage Cove',
        color: '#D2563E',
        accent: '#F4CF57',
        description: 'Welcome aboard UK Express. Start here for Uday’s introduction, quick stats, and live links.',
    },
    {
        id: 'about',
        index: 1,
        u: 1 / 6,
        code: '02',
        boardLabel: 'ABOUT · KLU',
        name: 'KL Ridge',
        section: 'About',
        subtitle: 'Story · 4-Year University Journey',
        biome: 'Pine Woods & Observatory Hill',
        color: '#4F8F3A',
        accent: '#9CC45A',
        description: 'Explore Uday’s B.Tech Computer Science journey at KL University, leadership, and vision.',
    },
    {
        id: 'projects',
        index: 2,
        u: 2 / 6,
        code: '03',
        boardLabel: 'PROJECTS',
        name: 'Shipyard Crossing',
        section: 'Projects',
        subtitle: 'Apps · Full-Stack Systems · Work',
        biome: 'Turquoise Viaduct & Harbor',
        color: '#23606E',
        accent: '#3FA39C',
        description: 'Cross the lake viaduct into shipped apps, full-stack web builds, and interactive case studies.',
    },
    {
        id: 'skills',
        index: 3,
        u: 3 / 6,
        code: '04',
        boardLabel: 'SKILLS · LAB',
        name: 'Forge Plateau',
        section: 'Skills',
        subtitle: 'React · Java · Cloud & Design',
        biome: 'Brick Engine Shed & Windmill',
        color: '#C47B45',
        accent: '#E3B04B',
        description: 'Discover the frontend, backend, cloud infrastructure, and creative design stack powering every build.',
    },
    {
        id: 'honors',
        index: 4,
        u: 4 / 6,
        code: '05',
        boardLabel: 'HONORS',
        name: 'Trophy Citadel',
        section: 'Honors',
        subtitle: 'Awards · Certifications · Clubs',
        biome: 'Sakura Ridge Beyond the Tunnel',
        color: '#C2577A',
        accent: '#EE8AA8',
        description: 'Emerge through the mountain tunnel to Canva recognitions, Amazon Appstore launch & hackathon wins.',
    },
    {
        id: 'contact',
        index: 5,
        u: 5 / 6,
        code: '06',
        boardLabel: 'CONTACT',
        name: 'Signal Overlook',
        section: 'Contact',
        subtitle: 'Postcard · Direct Message · Resume',
        biome: 'Twilight Lighthouse & Post Office',
        color: '#8C5A3B',
        accent: '#FFB347',
        description: 'Send a direct postcard straight to Uday’s inbox or open the downloadable ATS resume.',
    },
];

// Ocean Strait range (between Station 1 About and Station 2 Projects)
export const BRIDGE_RANGE = { start: 0.235, end: 0.308 };
// Mountain Tunnel Canyon range (between Station 3 Skills and Station 4 Honors)
export const TUNNEL_RANGE = { start: 0.555, end: 0.615 };

// Deterministic PRNG so layout is 100% consistent and React-pure
export function createRng(seed = 1337) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6D2B79F5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function normalizeU(u) {
    return ((u % 1) + 1) % 1;
}

export function shortestDeltaU(fromU, toU) {
    let d = normalizeU(toU) - normalizeU(fromU);
    if (d > 0.5) d -= 1;
    if (d < -0.5) d += 1;
    return d;
}

// Smooth closed spherical curve around the globe (never hits poles)
export function getTrackPosition(u, radius = TRACK_RADIUS) {
    const wrapped = normalizeU(u);
    const phi = wrapped * Math.PI * 2;
    const lat = 0.28 * Math.sin(2 * phi) + 0.08 * Math.cos(3 * phi);
    const cosLat = Math.cos(lat);
    return new THREE.Vector3(
        radius * cosLat * Math.cos(phi),
        radius * Math.sin(lat),
        radius * cosLat * Math.sin(phi)
    );
}

// Precomputed helpers to avoid allocations inside tight loops
export function getTrackFrame(u, radius = TRACK_RADIUS) {
    const eps = 0.0005;
    const position = getTrackPosition(u, radius);
    const pNext = getTrackPosition(u + eps, radius);
    const pPrev = getTrackPosition(u - eps, radius);

    const up = position.clone().normalize();
    const fwd = pNext.sub(pPrev).normalize();
    // Ensure strict orthogonality on the curved surface
    fwd.addScaledVector(up, -fwd.dot(up)).normalize();

    // Right-handed basis: right = fwd x up  =>  right x up = -fwd
    // Standard Three.js forward is -Z (so +Z = backward = -fwd, +Y = up, +X = right)
    const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
    const back = fwd.clone().negate();

    const matrix = new THREE.Matrix4().makeBasis(right, up, back);
    const quaternion = new THREE.Quaternion().setFromRotationMatrix(matrix);

    return { position, up, fwd, right, quaternion };
}

// Precomputed track samples for fast terrain flattening & foliage exclusion
const TRACK_SAMPLE_COUNT = 240;
export const TRACK_SAMPLES = Array.from({ length: TRACK_SAMPLE_COUNT }, (_, i) => {
    const u = i / TRACK_SAMPLE_COUNT;
    const pos = getTrackPosition(u, GLOBE_RADIUS);
    const dir = pos.clone().normalize();
    return { u, pos, dir };
});

export function getClosestTrackInfo(unitDir) {
    let minDot = -2;
    let closest = TRACK_SAMPLES[0];
    for (let i = 0; i < TRACK_SAMPLES.length; i++) {
        const dot = unitDir.dot(TRACK_SAMPLES[i].dir);
        if (dot > minDot) {
            minDot = dot;
            closest = TRACK_SAMPLES[i];
        }
    }
    const angleDist = Math.acos(Math.min(1, Math.max(-1, minDot)));
    return {
        u: closest.u,
        angleDist,
        arcDist: angleDist * GLOBE_RADIUS,
    };
}

// Smooth deterministic 3D trigonometric continent noise
function terrainFbm(x, y, z) {
    const n1 = Math.sin(x * 2.7 + y * 1.9) * Math.cos(z * 2.5 - x * 1.4);
    const n2 = Math.sin(z * 5.2 + x * 4.1) * Math.cos(y * 4.8 + z * 2.2) * 0.45;
    const n3 = Math.cos(y * 9.3 - z * 7.6) * Math.sin(x * 8.4 + y * 5.1) * 0.22;
    return (n1 + n2 + n3) / 1.67;
}

export function isInRange(u, range) {
    const w = normalizeU(u);
    return w >= range.start && w <= range.end;
}

/**
 * Evaluates terrain radius and color for any unit normal vector on the sphere.
 * Carves out an ocean strait under the viaduct bridge and flattens the land track corridor.
 */
export function evaluatePlanetVertex(unitDir) {
    const { u, arcDist } = getClosestTrackInfo(unitDir);
    const x = unitDir.x;
    const y = unitDir.y;
    const z = unitDir.z;

    const absLat = Math.abs(y);
    const rawNoise = terrainFbm(x, y, z);

    // Base continental height around GLOBE_RADIUS
    let elevation = 0.04 + rawNoise * 0.55;

    // Raise highlands near poles slightly for dramatic caps
    if (absLat > 0.65) {
        elevation += (absLat - 0.65) * 0.9;
    }

    // Check Ocean Strait Viaduct corridor (dip seabed below ocean)
    const inBridgeU = u >= BRIDGE_RANGE.start - 0.025 && u <= BRIDGE_RANGE.end + 0.025;
    if (inBridgeU && arcDist < 2.2) {
        const uCenter = (BRIDGE_RANGE.start + BRIDGE_RANGE.end) * 0.5;
        const uHalf = (BRIDGE_RANGE.end - BRIDGE_RANGE.start) * 0.5 + 0.015;
        const uFactor = Math.max(0, 1 - Math.abs(u - uCenter) / uHalf);
        const wFactor = Math.max(0, 1 - arcDist / 2.2);
        const carve = Math.pow(uFactor * wFactor, 0.7);
        elevation = THREE.MathUtils.lerp(elevation, -0.45, Math.min(1, carve * 1.25));
    } else if (arcDist < 1.45) {
        // Track corridor on land: cleanly leveled bed just under sleepers (8.045), widening slightly at stations
        const onStation = STATIONS.some((s) => Math.abs(shortestDeltaU(u, s.u)) < 0.032);
        const flatRadius = onStation ? 1.15 : 0.68;
        const blendRadius = onStation ? 1.75 : 1.35;

        if (arcDist <= flatRadius) {
            elevation = 0.045;
        } else if (arcDist < blendRadius) {
            const t = (arcDist - flatRadius) / (blendRadius - flatRadius);
            const smoothT = t * t * (3 - 2 * t);
            elevation = THREE.MathUtils.lerp(0.045, Math.max(0.045, elevation), smoothT);
        }
    }

    const radius = GLOBE_RADIUS + elevation;

    // Sculpted miniature diorama planet biomes matching warm storybook palette
    const color = new THREE.Color();
    if (radius < OCEAN_RADIUS - 0.08) {
        color.set('#23606E'); // Deep coastal lagoon bed
    } else if (radius < OCEAN_RADIUS + 0.025) {
        color.set('#EBCB8B'); // Warm golden sandy shore
    } else if (absLat > 0.85 || elevation > 0.44) {
        color.set('#FFFAF0'); // Warm sunlit snow cap
    } else if (elevation > 0.25) {
        const rockT = Math.min(1, (elevation - 0.25) / 0.19);
        color.set('#A99D92').lerp(new THREE.Color('#C47B45'), rockT * 0.45); // Stone granite & warm sandstone
    } else if (arcDist < 0.48 && !inBridgeU) {
        color.set('#7A4A2E'); // Warm earth ballast corridor
    } else {
        // Lush sunlit greens from #9CC45A -> #6A9A3E -> #4F8F3A -> #2E6B50
        const moisture = Math.sin(x * 3.1 + z * 2.4) * 0.5 + 0.5;
        const sunlitLime = new THREE.Color('#9CC45A');
        const meadowGreen = new THREE.Color('#6A9A3E');
        const forestGreen = new THREE.Color('#4F8F3A');

        color.copy(sunlitLime).lerp(meadowGreen, moisture);
        if (rawNoise > 0.16) {
            color.lerp(forestGreen, 0.55);
        }
    }

    return { radius, elevation, color, u, arcDist, isWater: radius <= OCEAN_RADIUS };
}

// 18 collectible data gems positioned cleanly between the 6 stations
export const TRACK_GEMS = (() => {
    const gems = [];
    for (let sIdx = 0; sIdx < STATIONS.length; sIdx++) {
        const startU = STATIONS[sIdx].u;
        const segmentSpan = 1 / STATIONS.length;
        for (let k = 1; k <= 3; k++) {
            const u = normalizeU(startU + segmentSpan * (k / 4));
            const frame = getTrackFrame(u, TRACK_RADIUS);
            const pos = frame.position.clone().addScaledVector(frame.up, 0.34);
            gems.push({
                id: sIdx * 3 + (k - 1),
                u,
                pos,
                up: frame.up,
                quaternion: frame.quaternion,
                color: (k + sIdx) % 2 === 0 ? '#FBBF24' : '#2DD4BF',
                emissive: (k + sIdx) % 2 === 0 ? '#D97706' : '#0F766E',
            });
        }
    }
    return gems;
})();
