
// ==========================================
// PAPIA CITY V0.8.0
// LIVING WORLD - GENERATION NATURELLE
// ==========================================

const WORLD_SEED = 84271;

let worldGeography = [];

// ==========================================
// BRUIT PROCEDURAL
// ==========================================

function worldRandom(x, y, seed = 0) {

    const n = Math.sin(
        x * 127.1 +
        y * 311.7 +
        (WORLD_SEED + seed) * 74.7
    ) * 43758.5453;

    return n - Math.floor(n);
}

function worldNoise(x, y, seed = 0) {

    const ix = Math.floor(x);
    const iy = Math.floor(y);

    let fx = x - ix;
    let fy = y - iy;

    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);

    const a = worldRandom(ix, iy, seed);
    const b = worldRandom(ix + 1, iy, seed);
    const c = worldRandom(ix, iy + 1, seed);
    const d = worldRandom(ix + 1, iy + 1, seed);

    return (
        a * (1 - fx) * (1 - fy) +
        b * fx * (1 - fy) +
        c * (1 - fx) * fy +
        d * fx * fy
    );
}

// ==========================================
// RELIEF
// ==========================================

function worldElevation(x, y) {

    const large = worldNoise(
        x / 15, y / 15, 10
    );

    const medium = worldNoise(
        x / 7, y / 7, 11
    );

    const small = worldNoise(
        x / 3, y / 3, 12
    );

    return (
        large * 0.65 +
        medium * 0.25 +
        small * 0.10
    );
}

// ==========================================
// HUMIDITE
// ==========================================

function worldMoisture(x, y) {

    return (
        worldNoise(x / 12, y / 12, 20) * 0.7 +
        worldNoise(x / 5, y / 5, 21) * 0.3
    );
}

// ==========================================
// RIVIERE
// ==========================================

function worldRiverCenter(y) {

    return SIZE * 0.70
        + Math.sin(y / 6) * 4
        + Math.sin(y / 13) * 2.5;
}

function worldRiverWidth(y) {

    return 1.25 +
        worldNoise(0, y / 8, 30) * 0.7;
}

// ==========================================
// LAC
// ==========================================

function worldLake(x, y) {

    const cx = worldRiverCenter(SIZE * 0.24);
    const cy = SIZE * 0.24;

    const dx = (x - cx) / 4.5;
    const dy = (y - cy) / 3.2;

    const irregularity =
        worldNoise(x / 2, y / 2, 40) * 0.25;

    return (
        dx * dx + dy * dy
        < 0.85 + irregularity
    );
}

// ==========================================
// MASSIFS FORESTIERS
// ==========================================

function worldForestDensity(x, y) {

    const forests = [
        { x: 7,  y: 7,  r: 8 },
        { x: 12, y: 32, r: 7 },
        { x: 34, y: 8,  r: 7 },
        { x: 35, y: 32, r: 8 },
        { x: 4,  y: 23, r: 5 }
    ];

    let density = 0;

    for (const forest of forests) {

        const distance = Math.hypot(
            x - forest.x,
            y - forest.y
        );

        const influence = Math.max(
            0,
            1 - distance / forest.r
        );

        density = Math.max(
            density, influence
        );
    }

    const variation =
        worldNoise(x / 3, y / 3, 50);

    return Math.min(
        1,
        density * 1.3 +
        variation * 0.3
    );
}

// ==========================================
// GENERATION GEOGRAPHIQUE
// ==========================================

function worldCreateGeography() {

    worldGeography = [];

    for (let x = 0; x < SIZE; x++) {

        worldGeography[x] = [];

        for (let y = 0; y < SIZE; y++) {

            const riverDistance = Math.abs(
                x - worldRiverCenter(y)
            );

            const water =
                riverDistance < worldRiverWidth(y)
                || worldLake(x, y);

            const elevation =
                worldElevation(x, y);

            const moisture =
                worldMoisture(x, y);

            const forestDensity =
                worldForestDensity(x, y);

            let biome = "meadow";

            if (water) {

                biome = "water";

            } else if (forestDensity > 0.45) {

                biome = "woodland";

            } else if (riverDistance < 4) {

                biome = "wetland";

            } else if (elevation > 0.65) {

                biome = "highland";

            } else if (moisture < 0.35) {

                biome = "dry-meadow";
            }

            worldGeography[x][y] = {

                elevation: elevation,
                moisture: moisture,
                forestDensity: forestDensity,
                biome: biome
            };
        }
    }
}

// ==========================================
// GENERATION DU MONDE
// ==========================================

generateWorld = function() {

    worldCreateGeography();

    world = [];

    for (let x = 0; x < SIZE; x++) {

        world[x] = [];

        for (let y = 0; y < SIZE; y++) {

            const geo = worldGeography[x][y];

            let terrain = "grass";

            if (geo.biome === "water") {

                terrain = "water";

            } else if (
                geo.biome === "woodland"
            ) {

                const chance = Math.min(
                    0.95,
                    geo.forestDensity * 1.2
                );

                if (
                    worldRandom(x, y, 60)
                    < chance
                ) {

                    terrain = "forest";
                }
            }

            world[x][y] = {

                terrain: terrain,
                building: null
            };
        }
    }

    console.log(
        "Papia City V0.8.0 : nouveau monde genere"
    );
};

// ==========================================
// ACCES AUX DONNEES GEOGRAPHIQUES
// ==========================================

function worldGetGeography(x, y) {

    if (
        x < 0 || y < 0 ||
        x >= SIZE || y >= SIZE
    ) return null;

    return worldGeography[x]?.[y] || null;
}

console.log(
    "Papia City : moteur Living World charge"
);
