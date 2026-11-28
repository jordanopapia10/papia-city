
// ==========================================
// PAPIA CITY V0.8.1
// NATURAL LANDSCAPE
// ==========================================

let landscapeReady = false;

const LANDSCAPE_ASSETS = {
    meadow: "meadow.png",
    forest: "forest-floor.png",
    dry: "dry-meadow.png",
    wet: "wetland.png"
};

function landscapeClamp(v) {
    return Math.max(0, Math.min(1, v));
}

function landscapeSmooth(a, b, v) {
    const t = landscapeClamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
}

// ==========================================
// CHARGEMENT DES TEXTURES
// ==========================================

async function landscapeLoad() {

    const images = {};

    await Promise.all(
        Object.entries(LANDSCAPE_ASSETS)
        .map(([name, file]) => new Promise(
            (resolve, reject) => {

                const img = new Image();

                img.onload = () => {
                    images[name] = img;
                    resolve();
                };

                img.onerror = () => reject(
                    new Error("Texture manquante : " + file)
                );

                img.src =
                    "assets/terrain/" + file;
            }
        ))
    );

    return images;
}

// ==========================================
// PREPARATION DES TEXTURES
// ==========================================

function landscapePrepare(img) {

    const canvas = document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 512;

    const ctx = canvas.getContext("2d");

    ctx.drawImage(img, 0, 0, 512, 512);

    return ctx.getImageData(
        0, 0, 512, 512
    ).data;
}

function landscapeSample(data, x, y, channel) {

    const px = ((Math.floor(x) % 512) + 512) % 512;
    const py = ((Math.floor(y) % 512) + 512) % 512;

    // Alternance miroir pour adoucir les raccords.

    const tx = Math.floor(x / 512) % 2
        ? 511 - px : px;

    const ty = Math.floor(y / 512) % 2
        ? 511 - py : py;

    return data[(ty * 512 + tx) * 4 + channel];
}

// ==========================================
// CARTE DES BIOMES
// ==========================================

function landscapeCreateMap() {

    const size = 160;
    const map = new Float32Array(size * size * 4);

    for (let y = 0; y < size; y++) {

        for (let x = 0; x < size; x++) {

            const gx = x / (size - 1) * SIZE;
            const gy = y / (size - 1) * SIZE;

            const density = worldForestDensity(gx, gy);
            const moisture = worldMoisture(gx, gy);

            const distance = Math.abs(
                gx - worldRiverCenter(gy)
            );

            const variation = worldNoise(
                gx / 2.5, gy / 2.5, 95
            );

            const forest = landscapeSmooth(
                0.30, 0.80, density
            ) * 0.90;

            const wet = (
                1 - landscapeSmooth(1.5, 5, distance)
            ) * 0.8;

            const dry = landscapeSmooth(
                0.38, 0.75,
                (1 - moisture) * 0.65 +
                variation * 0.35
            ) * 0.65;

            const slopeX =
                worldElevation(gx + 0.5, gy) -
                worldElevation(gx - 0.5, gy);

            const slopeY =
                worldElevation(gx, gy + 0.5) -
                worldElevation(gx, gy - 0.5);

            const light = Math.max(
                0.82,
                Math.min(
                    1.18,
                    1 + (slopeX + slopeY) * 2.8
                )
            );

            const i = (y * size + x) * 4;

            map[i] = forest;
            map[i + 1] = wet;
            map[i + 2] = dry;
            map[i + 3] = light;
        }
    }

    return { map, size };
}

function landscapeMapSample(info, x, y, channel) {

    const { map, size } = info;

    const nx = landscapeClamp(x / SIZE) * (size - 1);
    const ny = landscapeClamp(y / SIZE) * (size - 1);

    const ix = Math.floor(nx);
    const iy = Math.floor(ny);

    const jx = Math.min(ix + 1, size - 1);
    const jy = Math.min(iy + 1, size - 1);

    const fx = nx - ix;
    const fy = ny - iy;

    const a = map[(iy * size + ix) * 4 + channel];
    const b = map[(iy * size + jx) * 4 + channel];
    const c = map[(jy * size + ix) * 4 + channel];
    const d = map[(jy * size + jx) * 4 + channel];

    return (
        a * (1 - fx) * (1 - fy) +
        b * fx * (1 - fy) +
        c * (1 - fx) * fy +
        d * fx * fy
    );
}

// ==========================================
// COMPOSITION DU PAYSAGE
// ==========================================

function landscapeBuild(sources, geography) {

    const key = "natural-landscape-v081-" + terrainQuality;

    const width = {
        low: 1024,
        standard: 2048,
        high: 2560
    }[terrainQuality];

    const height = width / 2;

    if (!terrainScene.textures.exists(key)) {

        const texture = terrainScene.textures.createCanvas(
            key, width, height
        );

        const ctx = texture.getContext();

        const image = ctx.createImageData(width, height);

        const data = image.data;

        for (let py = 0; py < height; py++) {

            for (let px = 0; px < width; px++) {

                const sx = (px + 0.5) / width;
                const sy = (py + 0.5) / height;

                // Projection inverse isometrique.

                const gx = SIZE * (sx - 0.5 + sy);
                const gy = SIZE * (sy - sx + 0.5);

                if (
                    gx < 0 || gy < 0 ||
                    gx >= SIZE || gy >= SIZE
                ) continue;

                const i = (py * width + px) * 4;

                const forest = landscapeMapSample(
                    geography, gx, gy, 0
                );

                const wet = landscapeMapSample(
                    geography, gx, gy, 1
                ) * (1 - forest);

                const dry = landscapeMapSample(
                    geography, gx, gy, 2
                ) * (1 - forest) * (1 - wet);

                const light = landscapeMapSample(
                    geography, gx, gy, 3
                );

                const meadow = Math.max(
                    0, 1 - forest - wet - dry
                );

                // Echelle constante quel que soit
                // le niveau de qualite graphique.

                const tx = gx * 85;
                const ty = gy * 85;

                let rgb = [0, 0, 0];

                for (let c = 0; c < 3; c++) {

                    rgb[c] =
                        landscapeSample(
                            sources.meadow, tx, ty, c
                        ) * meadow +

                        landscapeSample(
                            sources.forest, tx, ty, c
                        ) * forest +

                        landscapeSample(
                            sources.wet, tx, ty, c
                        ) * wet +

                        landscapeSample(
                            sources.dry, tx, ty, c
                        ) * dry;
                }

                // Harmonisation des couleurs.

                const gray =
                    rgb[0] * 0.299 +
                    rgb[1] * 0.587 +
                    rgb[2] * 0.114;

                for (let c = 0; c < 3; c++) {

                    data[i + c] =
                        (rgb[c] * 0.82 + gray * 0.18)
                        * light;
                }

                data[i + 3] = 255;
            }
        }

        ctx.putImageData(image, 0, 0);

        texture.refresh();
    }

    if (terrainLandscape) {
        terrainLandscape.destroy();
    }

    terrainLandscape = terrainScene.add.image(
        0, SIZE * TH / 2, key
    );

    terrainLandscape.setOrigin(0.5, 0.5);

    terrainLandscape.setDisplaySize(
        SIZE * TW,
        SIZE * TH
    );

    terrainLayer.add(terrainLandscape);
}

// ==========================================
// INITIALISATION
// ==========================================

async function initLandscape() {

    if (landscapeReady) return;

    if (
        !terrainReady ||
        !terrainScene ||
        !terrainLayer
    ) {

        setTimeout(initLandscape, 300);
        return;
    }

    try {

        const images = await landscapeLoad();

        const sources = {};

        for (const [name, img] of Object.entries(images)) {

            sources[name] = landscapePrepare(img);
        }

        const geography = landscapeCreateMap();

        const previousBuild = terrainBuild;

        terrainBuild = function() {

            try {

                landscapeBuild(sources, geography);

            } catch (error) {

                console.error(error);

                previousBuild();
            }
        };

        landscapeReady = true;

        terrainBuild();
        renderWorld();

        console.log(
            "Papia City V0.8.1 : Natural Landscape actif"
        );

    } catch (error) {

        console.error(
            "Natural Landscape : ", error
        );
    }
}

setTimeout(initLandscape, 3500);
