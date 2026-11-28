
// ==========================================
// PAPIA CITY V0.5 - REFONTE GRAPHIQUE
// ==========================================

// Variations deterministes : chaque parcelle
// conserve son apparence apres actualisation.

function visualSeed(x, y, offset = 0) {
    const n = Math.sin(
        x * 127.1 + y * 311.7 + offset * 74.7
    ) * 43758.5453;

    return n - Math.floor(n);
}

// ==========================================
// OUTILS GRAPHIQUES
// ==========================================

function vPoly(points, color, alpha = 1) {
    graphics.fillStyle(color, alpha);

    graphics.fillPoints(
        points.map(p => ({
            x: p[0],
            y: p[1]
        })),
        true
    );
}

function vEllipse(x, y, w, h, color, alpha = 1) {
    graphics.fillStyle(color, alpha);
    graphics.fillEllipse(x, y, w, h);
}

function vRect(x, y, w, h, color) {
    graphics.fillStyle(color, 1);
    graphics.fillRect(x, y, w, h);
}

// Sol isometrique

function vGround(x, y, w, d, color) {
    vPoly([
        [x, y - d],
        [x + w, y],
        [x, y + d],
        [x - w, y]
    ], color);
}

// Volume isometrique

function vBlock(x, y, w, d, h, colors) {
    vPoly([
        [x - w, y],
        [x, y + d],
        [x, y + d - h],
        [x - w, y - h]
    ], colors[1]);

    vPoly([
        [x, y + d],
        [x + w, y],
        [x + w, y - h],
        [x, y + d - h]
    ], colors[2]);

    vPoly([
        [x, y - d - h],
        [x + w, y - h],
        [x, y + d - h],
        [x - w, y - h]
    ], colors[0]);
}

// ==========================================
// VEGETATION
// ==========================================

function vTree(x, y, scale = 1, variant = 0) {

    const s = scale;

    const palettes = [
        [0x345f3d, 0x52834b, 0x78a45a],
        [0x426b38, 0x71964c, 0x9ab963],
        [0x315e50, 0x4c8970, 0x73a88a]
    ];

    const c = palettes[variant % palettes.length];

    vEllipse(
        x + 5 * s, y + 1,
        19 * s, 8 * s,
        0x203522, 0.19
    );

    vRect(
        x - 1.5 * s,
        y - 15 * s,
        3 * s, 15 * s,
        0x806044
    );

    vEllipse(
        x, y - 20 * s,
        19 * s, 24 * s, c[0]
    );

    vEllipse(
        x - 4 * s, y - 24 * s,
        15 * s, 18 * s, c[1]
    );

    vEllipse(
        x + 4 * s, y - 25 * s,
        13 * s, 17 * s, c[1]
    );

    vEllipse(
        x - 3 * s, y - 29 * s,
        11 * s, 12 * s, c[2]
    );
}

function vBush(x, y, scale = 1) {
    vEllipse(
        x, y, 10 * scale, 6 * scale,
        0x345f3d
    );

    vEllipse(
        x - 1, y - 2,
        8 * scale, 5 * scale,
        0x71964c
    );
}

// ==========================================
// FENETRES ET PORTES
// ==========================================

function vWindow(x, y, side = 1, w = 6, h = 7) {

    const skew = side * w * 0.5;

    vPoly([
        [x - 1, y - 1],
        [x + w + 1, y + skew],
        [x + w + 1, y + skew + h + 2],
        [x - 1, y + h + 1]
    ], 0xe9e5d8);

    vPoly([
        [x, y],
        [x + w, y + skew],
        [x + w, y + skew + h],
        [x, y + h]
    ], 0x456b7d);

    vPoly([
        [x + 1, y + 1],
        [x + w - 1, y + skew + 1],
        [x + w - 1, y + skew + 3],
        [x + 1, y + 3]
    ], 0xa2c8d6);
}

function vDoor(x, y, side = 1) {
    const w = 6;
    const h = 11;
    const skew = side * 3;

    vPoly([
        [x, y],
        [x + w, y + skew],
        [x + w, y + skew + h],
        [x, y + h]
    ], 0x665344);

    vRect(x + 4, y + 7, 1.5, 1.5, 0xe3c184);
}

// ==========================================
// MAISONS RESIDENTIELLES
// ==========================================

function vHouse(x, y) {

    const seed = visualSeed(x, y);

    const variant = Math.floor(seed * 4);

    const walls = [
        [0xe8dfce, 0xe5d6bd, 0xc4b59f],
        [0xf2eee6, 0xe5e2da, 0xc2c5c2],
        [0xc6a38c, 0xb98a70, 0x996c58],
        [0xdad7ca, 0xd4d0c2, 0xb1b1a6]
    ];

    const roofs = [
        [0x975e49, 0xb77859],
        [0x495b6b, 0x64798b],
        [0x665953, 0x87736a],
        [0x54666a, 0x718387]
    ];

    const wall = walls[variant];
    const roof = roofs[variant];

    const cy = y + 15;
    const w = 19;
    const d = 10;
    const h = variant === 1 ? 27 : 21;

    // Jardin

    vGround(x, cy, 29, 14, 0x91b578);

    // Terrasse et allee

    vPoly([
        [x - 5, cy + 6],
        [x + 3, cy + 10],
        [x - 5, cy + 14],
        [x - 13, cy + 10]
    ], 0xc9c2af);

    // Ombre

    vEllipse(
        x + 7, cy + 4,
        42, 18, 0x24352b, 0.19
    );

    // Structure

    vBlock(x, cy - 3, w, d, h, wall);

    const top = cy - 3 - h;

    // Toiture

    if (variant === 3) {

        // Maison contemporaine a toit plat

        vBlock(
            x, top,
            w + 2, d + 1, 4,
            [0x929e9f, 0x758588, 0x58696e]
        );

        vGround(
            x - 4, top - 4,
            8, 4, 0x334f64
        );

    } else {

        // Toiture a deux versants

        const ridge = 12;

        vPoly([
            [x - w - 2, top],
            [x, top + d + 1],
            [x, top - ridge],
            [x - w - 2, top - ridge - d]
        ], roof[0]);

        vPoly([
            [x, top + d + 1],
            [x + w + 2, top],
            [x, top - ridge]
        ], roof[1]);

        vPoly([
            [x - w - 2, top - ridge - d],
            [x, top - ridge],
            [x + w + 2, top],
            [x, top - d - ridge]
        ], roof[1]);

        // Cheminee

        if (variant !== 1) {
            vBlock(
                x - 8, top - 9,
                3, 2, 9,
                [0xc7b5a2, 0xa78a73, 0x896e5b]
            );
        }
    }

    // Facades

    vWindow(
        x - 15, cy - 15,
        1, 6, 7
    );

    vWindow(
        x + 6, cy - 10,
        -1, 7, 8
    );

    vDoor(x - 7, cy - 5, 1);

    if (variant === 1) {
        vWindow(
            x - 15, cy - 25,
            1, 6, 6
        );

        vWindow(
            x + 6, cy - 20,
            -1, 7, 6
        );
    }

    // Amenagements paysagers

    vBush(x - 23, cy + 2, 0.7);
    vBush(x - 18, cy + 5, 0.7);

    if (seed > 0.3) {
        vTree(
            x + 22, cy + 5,
            0.65, variant
        );
    }

    // Petites fleurs

    vEllipse(x - 17, cy + 9, 3, 2, 0xf2ce70);
    vEllipse(x - 13, cy + 11, 3, 2, 0xe8a1a1);
}

// ==========================================
// PARCS MUNICIPAUX
// ==========================================

function vPark(x, y) {

    const cy = y + 16;

    vGround(x, cy, 29, 14, 0x96b97d);

    // Chemins

    vPoly([
        [x - 23, cy - 3],
        [x - 17, cy - 6],
        [x + 23, cy + 5],
        [x + 17, cy + 8]
    ], 0xd6c7a6);

    vPoly([
        [x - 4, cy - 12],
        [x + 2, cy - 14],
        [x + 5, cy + 12],
        [x - 1, cy + 14]
    ], 0xd6c7a6);

    // Vegetation

    vTree(x - 15, cy - 3, 0.8, 0);
    vTree(x + 14, cy - 4, 0.9, 1);
    vTree(x + 21, cy + 5, 0.6, 2);

    vBush(x - 18, cy + 6, 0.8);

    // Fontaine centrale

    vEllipse(x, cy + 2, 14, 8, 0x9da7a6);
    vEllipse(x, cy, 11, 6, 0x71b5cf);
    vEllipse(x, cy - 2, 5, 3, 0xd6edf5);

    // Banc

    vRect(x - 12, cy + 8, 2, 4, 0x495451);
    vRect(x - 5, cy + 8, 2, 4, 0x495451);
    vRect(x - 13, cy + 6, 11, 3, 0xa98156);
}

// ==========================================
// COMMERCES
// ==========================================

function vShop(x, y) {

    const cy = y + 15;

    vGround(x, cy, 29, 14, 0xc3c7bd);

    vEllipse(
        x + 6, cy + 4,
        44, 16, 0x26352c, 0.18
    );

    vBlock(
        x, cy - 3, 23, 12, 24,
        [0xd4d5ce, 0xe6d9bf, 0xbfb8a6]
    );

    vBlock(
        x, cy - 27, 24, 12, 3,
        [0x939fa1, 0x7d8b8d, 0x667578]
    );

    // Vitrines

    vWindow(x - 19, cy - 13, 1, 11, 11);
    vWindow(x + 4, cy - 6, -1, 13, 10);

    vDoor(x - 6, cy - 6, 1);

    // Auvent

    vPoly([
        [x - 24, cy - 19],
        [x, cy - 7],
        [x - 5, cy - 3],
        [x - 29, cy - 15]
    ], 0xb05d4f);

    for (let i = 0; i < 4; i++) {
        const ax = x - 24 + i * 6;
        const ay = cy - 19 + i * 3;

        vPoly([
            [ax, ay],
            [ax + 3, ay + 1.5],
            [ax - 2, ay + 5.5],
            [ax - 5, ay + 4]
        ], 0xeee4d4);
    }

    vBush(x + 23, cy + 5, 0.7);
}

// ==========================================
// INTEGRATION AU MOTEUR EXISTANT
// ==========================================

const previousVisualBuilding = drawBuilding;

drawBuilding = function(type, x, y) {

    if (type === "house") {
        vHouse(x, y);
        return;
    }

    if (type === "park") {
        vPark(x, y);
        return;
    }

    if (type === "shop") {
        vShop(x, y);
        return;
    }

    previousVisualBuilding(type, x, y);
};

// Remplacement des arbres naturels

tree = function(x, y, scale = 1) {
    const variant = Math.floor(
        visualSeed(x, y, 2) * 3
    );

    vTree(x, y, scale, variant);
};

// Actualisation de la carte

if (graphics && world.length) {
    renderWorld();
}
