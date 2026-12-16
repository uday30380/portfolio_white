import * as THREE from 'three';
import { createRng } from './worldGeometry';

// Smooth 2D tileable value noise for organic natural textures (grass, bark, ballast, clouds, moon)
function makeTileableNoise(size, seed = 42) {
    const rng = createRng(seed);
    const grid = new Float32Array(size * size);
    for (let i = 0; i < grid.length; i++) {
        grid[i] = rng();
    }

    return (u, v, freq) => {
        const fx = ((u * freq) % freq + freq) % freq;
        const fy = ((v * freq) % freq + freq) % freq;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const x1 = (x0 + 1) % freq;
        const y1 = (y0 + 1) % freq;
        const tx = fx - x0;
        const ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);

        const idx = (x, y) => ((y % size) * size + (x % size));
        const n00 = grid[idx(x0, y0)];
        const n10 = grid[idx(x1, y0)];
        const n01 = grid[idx(x0, y1)];
        const n11 = grid[idx(x1, y1)];

        const nx0 = n00 * (1 - sx) + n10 * sx;
        const nx1 = n01 * (1 - sx) + n11 * sx;
        return nx0 * (1 - sy) + nx1 * sy;
    };
}

function fbm2D(noiseFn, u, v, octaves = 4, baseFreq = 8) {
    let total = 0;
    let amp = 1;
    let freq = baseFreq;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
        total += noiseFn(u, v, freq) * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2;
    }
    return total / norm;
}

function createCanvasTex(width, height, drawFn, { repeat = [1, 1], colorSpace = THREE.SRGBColorSpace } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, width, height);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = colorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
}

// Convert grayscale heightmap buffer into a smooth Tangent-Space Normal Map texture
function createNormalFromHeights(heights, size, strength = 2.0, repeat = [1, 1]) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    const getH = (x, y) => {
        const wx = (x + size) % size;
        const wy = (y + size) % size;
        return heights[wy * size + wx];
    };

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = (getH(x + 1, y) - getH(x - 1, y)) * strength;
            const dy = (getH(x, y + 1) - getH(x, y - 1)) * strength;
            const nx = -dx;
            const ny = -dy;
            const nz = 1.0;
            const len = Math.hypot(nx, ny, nz);

            const idx = (y * size + x) * 4;
            data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
            data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
            data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
            data[idx + 3] = 255;
        }
    }

    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
}

export function buildWorldTextures() {
    // 1. Fine micro-detail bump & roughness map for Planet Terrain (adds crisp soil/rock/grass micro-relief over vertex colors)
    const terrainSize = 256;
    const tNoise = makeTileableNoise(64, 101);
    const terrainHeights = new Float32Array(terrainSize * terrainSize);
    for (let y = 0; y < terrainSize; y++) {
        for (let x = 0; x < terrainSize; x++) {
            const u = x / terrainSize;
            const v = y / terrainSize;
            terrainHeights[y * terrainSize + x] = fbm2D(tNoise, u, v, 4, 8);
        }
    }
    const terrainBump = createCanvasTex(
        terrainSize,
        terrainSize,
        (ctx, w, h) => {
            const img = ctx.createImageData(w, h);
            for (let i = 0; i < terrainHeights.length; i++) {
                const c = Math.round(terrainHeights[i] * 255);
                img.data[i * 4] = c;
                img.data[i * 4 + 1] = c;
                img.data[i * 4 + 2] = c;
                img.data[i * 4 + 3] = 255;
            }
            ctx.putImageData(img, 0, 0);
        },
        { repeat: [12, 12], colorSpace: THREE.NoColorSpace }
    );

    // 2. Seamless Animated Ocean Wave Normal Map
    const oceanSize = 256;
    const wNoise = makeTileableNoise(64, 202);
    const oceanHeights = new Float32Array(oceanSize * oceanSize);
    for (let y = 0; y < oceanSize; y++) {
        for (let x = 0; x < oceanSize; x++) {
            const u = x / oceanSize;
            const v = y / oceanSize;
            const swell = Math.sin(u * Math.PI * 6 + fbm2D(wNoise, u, v, 3, 4) * 3.0) * 0.25;
            const chop = fbm2D(wNoise, u, v, 4, 10) * 0.75;
            oceanHeights[y * oceanSize + x] = swell + chop;
        }
    }
    const oceanNormalMap = createNormalFromHeights(oceanHeights, oceanSize, 2.4, [16, 16]);

    // 3. Soft Atmospheric Wispy Earth Cloud Layer (Transparent Equirectangular CanvasTexture)
    const cloudW = 512;
    const cloudH = 256;
    const cNoise = makeTileableNoise(128, 303);
    const cloudMap = createCanvasTex(
        cloudW,
        cloudH,
        (ctx, w, h) => {
            const img = ctx.createImageData(w, h);
            for (let y = 0; y < h; y++) {
                const v = y / h;
                // Slightly reduce polar storm density, emphasize mid-latitude trade wind bands
                const latFactor = Math.sin(v * Math.PI);
                for (let x = 0; x < w; x++) {
                    const u = x / w;
                    const swirlU = u + Math.sin(v * Math.PI * 3) * 0.06;
                    const n = fbm2D(cNoise, swirlU, v, 5, 6);
                    const density = Math.max(0, (n - 0.50) * 2.5) * (0.45 + 0.55 * latFactor);
                    const alpha = Math.min(220, Math.round(density * 235));
                    const idx = (y * w + x) * 4;
                    img.data[idx] = 248;
                    img.data[idx + 1] = 250;
                    img.data[idx + 2] = 252;
                    img.data[idx + 3] = alpha;
                }
            }
            ctx.putImageData(img, 0, 0);
        },
        { repeat: [1, 1], colorSpace: THREE.SRGBColorSpace }
    );

    // 4. Crushed Granite Ballast Gravel Map + Bump Map
    const ballastSize = 256;
    const bRng = createRng(404);
    const ballastMap = createCanvasTex(
        ballastSize,
        ballastSize,
        (ctx, w, h) => {
            ctx.fillStyle = '#4B4A45';
            ctx.fillRect(0, 0, w, h);
            const stoneShades = ['#373632', '#5A5852', '#6C6961', '#2B2B28', '#7A756B'];
            for (let i = 0; i < 2400; i++) {
                ctx.fillStyle = stoneShades[Math.floor(bRng() * stoneShades.length)];
                const px = bRng() * w;
                const py = bRng() * h;
                const rx = 1.5 + bRng() * 3.5;
                const ry = 1.5 + bRng() * 3.0;
                ctx.fillRect(px, py, rx, ry);
            }
        },
        { repeat: [40, 1] }
    );

    // 5. Weathered Creosote Wood Tie (Sleeper) Grain Texture
    const woodMap = createCanvasTex(
        256,
        128,
        (ctx, w, h) => {
            const wRng = createRng(505);
            ctx.fillStyle = '#3B281E';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 160; i++) {
                ctx.fillStyle = wRng() > 0.45 ? 'rgba(24, 15, 10, 0.35)' : 'rgba(92, 66, 48, 0.25)';
                ctx.fillRect(0, wRng() * h, w, 1 + wRng() * 2.5);
            }
        },
        { repeat: [1, 1] }
    );

    // 6. Natural Furrowed Tree Bark Texture
    const barkMap = createCanvasTex(
        128,
        256,
        (ctx, w, h) => {
            const barkRng = createRng(606);
            ctx.fillStyle = '#4A3525';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 180; i++) {
                ctx.fillStyle = barkRng() > 0.5 ? '#2E1F14' : '#5D4432';
                ctx.fillRect(barkRng() * w, 0, 1.5 + barkRng() * 3, h);
            }
        },
        { repeat: [2, 2] }
    );

    // 7. Botanical Organic Leaf / Needle Cluster Texture
    const leafMap = createCanvasTex(
        256,
        256,
        (ctx, w, h) => {
            const lRng = createRng(707);
            ctx.fillStyle = '#244726';
            ctx.fillRect(0, 0, w, h);
            const leafColors = ['#1B3B1E', '#2D592F', '#396B37', '#1E4323', '#467A3D'];
            for (let i = 0; i < 1600; i++) {
                ctx.fillStyle = leafColors[Math.floor(lRng() * leafColors.length)];
                ctx.beginPath();
                ctx.ellipse(
                    lRng() * w,
                    lRng() * h,
                    3 + lRng() * 5,
                    2 + lRng() * 3,
                    lRng() * Math.PI,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        },
        { repeat: [2, 2] }
    );

    // 8. Soft Radial Smoke Billow Sprite Texture (prevents white balls on locomotive!)
    const smokeSprite = createCanvasTex(128, 128, (ctx, w, h) => {
        const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
        grad.addColorStop(0, 'rgba(226, 232, 240, 0.85)');
        grad.addColorStop(0.45, 'rgba(203, 213, 225, 0.45)');
        grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
    });

    // 9. Photorealistic Cratered Lunar Moon Surface Texture
    const moonSize = 256;
    const mNoise = makeTileableNoise(64, 808);
    const moonRng = createRng(809);
    const moonMap = createCanvasTex(moonSize, moonSize, (ctx, w, h) => {
        const img = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const n = fbm2D(mNoise, x / w, y / h, 5, 6);
                const maria = n < 0.48 ? 0.72 : 1.0; // darker lunar seas
                const shade = Math.round((130 + n * 95) * maria);
                const idx = (y * w + x) * 4;
                img.data[idx] = shade;
                img.data[idx + 1] = shade;
                img.data[idx + 2] = Math.min(255, shade + 4);
                img.data[idx + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);

        // Realistic Moon Impact Craters
        for (let c = 0; c < 36; c++) {
            const cx = moonRng() * w;
            const cy = moonRng() * h;
            const cr = 3 + moonRng() * 16;
            ctx.fillStyle = 'rgba(70, 75, 85, 0.42)';
            ctx.beginPath();
            ctx.arc(cx, cy, cr, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(220, 225, 235, 0.35)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
    });

    // 10. Heritage Masonry Stone / Concrete Texture for Viaduct & Tunnel
    const stoneMap = createCanvasTex(
        256,
        256,
        (ctx, w, h) => {
            const sRng = createRng(909);
            ctx.fillStyle = '#62635F';
            ctx.fillRect(0, 0, w, h);
            const rows = 8;
            const cols = 4;
            const bw = w / cols;
            const bh = h / rows;
            for (let r = 0; r < rows; r++) {
                const off = (r % 2) * (bw * 0.5);
                for (let c = -1; c <= cols; c++) {
                    const shade = 85 + Math.floor(sRng() * 34);
                    ctx.fillStyle = `rgb(${shade}, ${shade - 1}, ${shade - 5})`;
                    ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
                }
            }
        },
        { repeat: [2, 2] }
    );

    return {
        terrainBump,
        oceanNormalMap,
        cloudMap,
        ballastMap,
        woodMap,
        barkMap,
        leafMap,
        smokeSprite,
        moonMap,
        stoneMap,
    };
}
