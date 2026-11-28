
// ==========================================
// PAPIA CITY V0.7.5 - TERRAIN NATUREL
// ==========================================

let terrainGridVisible = false;

const terrainOriginalDiamond = diamond;

// ==========================================
// GENERATION DETERMINISTE
// ==========================================

function terrainRandom(x, y, seed = 0) {

    const n = Math.sin(
        x * 127.1 +
        y * 311.7 +
        seed * 74.7
    ) * 43758.5453;

    return n - Math.floor(n);
}

function terrainRGB(r, g, b) {

    r = Math.max(0, Math.min(255, Math.round(r)));
    g = Math.max(0, Math.min(255, Math.round(g)));
    b = Math.max(0, Math.min(255, Math.round(b)));

    return (r << 16) | (g << 8) | b;
}

// ==========================================
// COULEURS NATURELLES
// ==========================================

function terrainGrassColor(x, y, forest) {

    const variation =
        Math.sin(x * 0.006 + y * 0.009) * 7 +
        Math.cos(y * 0.015 - x * 0.004) * 5;

    const shade = forest ? -5 : 0;

    return terrainRGB(
        105 + variation + shade,
        139 + variation + shade,
        65 + variation * 0.5 + shade
    );
}

// ==========================================
// TEXTURE DE L'HERBE
// ==========================================

function terrainDrawGrass(x, y, forest) {

    const color = terrainGrassColor(
        x, y, forest
    );

    terrainOriginalDiamond(
        x, y, color, null
    );

    // Petites variations de couleur

    for (let i = 0; i < 36; i++) {

        const u = 0.04 +
            terrainRandom(x, y, i * 3 + 1) * 0.92;

        const v = 0.04 +
            terrainRandom(x, y, i * 3 + 2) * 0.92;

        const px = x + (u - v) * 32;
        const py = y + (u + v) * 16;

        const random =
            terrainRandom(x, y, i * 3 + 3);

        const shade = random > 0.5
            ? 0xb5c879
            : 0x3e622c;

        const radius =
            0.4 + random * 1.1;

        graphics.fillStyle(shade, 0.20);

        graphics.fillEllipse(
            px, py,
            radius * 2,
            radius
        );
    }

    // Touffes d'herbe

    for (let i = 0; i < 5; i++) {

        const u = 0.15 +
            terrainRandom(x, y, 150 + i) * 0.7;

        const v = 0.15 +
            terrainRandom(x, y, 170 + i) * 0.7;

        const px = x + (u - v) * 32;
        const py = y + (u + v) * 16;

        graphics.lineStyle(
            0.65, 0x486b30, 0.42
        );

        graphics.lineBetween(
            px, py,
            px - 1.4, py - 2
        );

        graphics.lineBetween(
            px, py,
            px + 0.5, py - 3
        );

        graphics.lineBetween(
            px, py,
            px + 1.8, py - 1.8
        );
    }

    // Quelques fleurs sauvages

    if (terrainRandom(x, y, 300) > 0.72) {

        for (let i = 0; i < 4; i++) {

            const px = x - 6 +
                terrainRandom(x, y, 310 + i) * 12;

            const py = y + 11 +
                terrainRandom(x, y, 320 + i) * 10;

            graphics.fillStyle(
                i % 2 === 0
                    ? 0xe7d57a
                    : 0xf0eee0,
                0.8
            );

            graphics.fillCircle(
                px, py, 0.75
            );
        }
    }

    // Quadrillage facultatif

    if (terrainGridVisible) {

        graphics.lineStyle(
            0.6, 0x314d29, 0.23
        );

        graphics.strokePoints([
            { x: x, y: y },
            { x: x + 32, y: y + 16 },
            { x: x, y: y + 32 },
            { x: x - 32, y: y + 16 }
        ], true);
    }
}

// ==========================================
// INTEGRATION AU MOTEUR EXISTANT
// ==========================================

diamond = function(x, y, color, stroke) {

    const grassColors = [
        0x83a96b,
        0x7fa466,
        0x6e995a,
        0x8ca77a
    ];

    if (grassColors.includes(color)) {

        terrainDrawGrass(
            x, y,
            color === 0x6e995a
        );

        return;
    }

    // Les autres surfaces restent intactes.

    return terrainOriginalDiamond(
        x, y, color, stroke
    );
};

// ==========================================
// BOUTON QUADRILLAGE
// ==========================================

function initNaturalTerrain() {

    if (!graphics || !world.length) {

        setTimeout(
            initNaturalTerrain, 250
        );

        return;
    }

    const hud = document.getElementById("hud");

    if (
        hud &&
        !document.getElementById("terrain-grid-button")
    ) {

        const button =
            document.createElement("button");

        button.id = "terrain-grid-button";

        button.textContent = "▦ Grille OFF";

        button.style.cssText = `
            background: #253646;
            color: #ffffff;
            border: 1px solid #405365;
            border-radius: 8px;
            padding: 8px 12px;
            font-size: 12px;
            cursor: pointer;
        `;

        button.onclick = () => {

            terrainGridVisible =
                !terrainGridVisible;

            button.textContent =
                terrainGridVisible
                    ? "▦ Grille ON"
                    : "▦ Grille OFF";

            renderWorld();
        };

        hud.appendChild(button);
    }

    renderWorld();

    console.log(
        "Papia City V0.7.5 : terrain naturel actif"
    );
}

setTimeout(initNaturalTerrain, 2200);
