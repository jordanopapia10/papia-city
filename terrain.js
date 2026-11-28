
// ==========================================
// PAPIA CITY V0.7.8.2
// PAYSAGE NATUREL CONTINU
// ==========================================

let terrainScene = null;
let terrainReady = false;
let terrainLayer = null;

let terrainGridVisible = false;
let terrainQuality = "standard";
let terrainFPSVisible = true;

let terrainLandscape = null;

const terrainOriginalDiamond = diamond;

const TERRAIN_GRASS_COLORS = [
    0x83a96b,
    0x7fa466,
    0x6e995a,
    0x8ca77a
];

// ==========================================
// BRUIT NATUREL
// ==========================================

function terrainRandom(x, y, seed = 0) {

    const n = Math.sin(
        x * 127.1 +
        y * 311.7 +
        seed * 74.7
    ) * 43758.5453;

    return n - Math.floor(n);
}

function terrainNoise(x, y, seed = 0) {

    const ix = Math.floor(x);
    const iy = Math.floor(y);

    let fx = x - ix;
    let fy = y - iy;

    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);

    const a = terrainRandom(ix, iy, seed);
    const b = terrainRandom(ix + 1, iy, seed);
    const c = terrainRandom(ix, iy + 1, seed);
    const d = terrainRandom(ix + 1, iy + 1, seed);

    return (
        a * (1 - fx) * (1 - fy) +
        b * fx * (1 - fy) +
        c * (1 - fx) * fy +
        d * fx * fy
    );
}

// ==========================================
// GENERATION DU PAYSAGE
// ==========================================

function terrainBuild() {

    if (!terrainReady) return;

    const key =
        "continuous-landscape-" +
        terrainQuality;

    const resolution = {
        low: 1024,
        standard: 2048,
        high: 2560
    }[terrainQuality];

    const width = resolution;
    const height = resolution / 2;

    if (!terrainScene.textures.exists(key)) {

        const texture =
            terrainScene.textures.createCanvas(
                key, width, height
            );

        const ctx = texture.getContext();

        const imageData =
            ctx.createImageData(width, height);

        const data = imageData.data;

        // Carte de nuances a basse resolution.
        // Evite de recalculer le bruit complexe
        // pour chaque pixel.

        const noiseSize = 128;

        const noiseMap =
            new Float32Array(
                noiseSize * noiseSize
            );

        for (let y = 0; y < noiseSize; y++) {

            for (let x = 0; x < noiseSize; x++) {

                const large =
                    terrainNoise(
                        x / 22, y / 22, 1
                    );

                const medium =
                    terrainNoise(
                        x / 8, y / 8, 2
                    );

                const small =
                    terrainNoise(
                        x / 3, y / 3, 3
                    );

                noiseMap[y * noiseSize + x] =
                    large * 0.55 +
                    medium * 0.30 +
                    small * 0.15;
            }
        }

        function sampleNoise(x, y) {

            const nx =
                x / (width - 1) *
                (noiseSize - 1);

            const ny =
                y / (height - 1) *
                (noiseSize - 1);

            const ix = Math.floor(nx);
            const iy = Math.floor(ny);

            const jx = Math.min(
                ix + 1, noiseSize - 1
            );

            const jy = Math.min(
                iy + 1, noiseSize - 1
            );

            const fx = nx - ix;
            const fy = ny - iy;

            const a =
                noiseMap[iy * noiseSize + ix];

            const b =
                noiseMap[iy * noiseSize + jx];

            const c =
                noiseMap[jy * noiseSize + ix];

            const d =
                noiseMap[jy * noiseSize + jx];

            return (
                a * (1 - fx) * (1 - fy) +
                b * fx * (1 - fy) +
                c * (1 - fx) * fy +
                d * fx * fy
            );
        }

        // Generateur rapide de grain fin.

        let seed = 874321;

        function grainRandom() {

            seed = (
                Math.imul(seed, 1664525) +
                1013904223
            ) >>> 0;

            return seed / 4294967296;
        }

        for (let y = 0; y < height; y++) {

            for (let x = 0; x < width; x++) {

                const index =
                    (y * width + x) * 4;

                // Limites de la carte isometrique.

                const distance =
                    Math.abs(x / width - 0.5) * 2 +
                    Math.abs(y / height - 0.5) * 2;

                if (distance > 1) {

                    data[index + 3] = 0;
                    continue;
                }

                const noise = sampleNoise(x, y);

                const variation =
                    (noise - 0.5) * 55;

                const grain =
                    (grainRandom() - 0.5) * 15;

                const dry = Math.max(
                    0, (noise - 0.58) * 2.5
                );

                // Palette naturelle et desaturee.

                data[index] =
                    112 + variation +
                    grain + dry * 24;

                data[index + 1] =
                    132 + variation +
                    grain - dry * 5;

                data[index + 2] =
                    80 + variation * 0.65 +
                    grain + dry * 10;

                data[index + 3] = 255;
            }
        }

        ctx.putImageData(imageData, 0, 0);

        // Microvegetation.
        // Pas de motifs repetes par parcelle.

        const details = {
            low: 0,
            standard: 14000,
            high: 32000
        }[terrainQuality];

        for (let i = 0; i < details; i++) {

            const x = grainRandom() * width;
            const y = grainRandom() * height;

            const distance =
                Math.abs(x / width - 0.5) * 2 +
                Math.abs(y / height - 0.5) * 2;

            if (distance > 0.995) continue;

            const length =
                0.5 + grainRandom() * 1.8;

            ctx.strokeStyle =
                grainRandom() > 0.5
                ? "rgba(55,75,35,0.13)"
                : "rgba(185,190,130,0.16)";

            ctx.lineWidth = 0.65;

            ctx.beginPath();

            ctx.moveTo(x, y);

            ctx.lineTo(
                x + grainRandom() - 0.5,
                y - length
            );

            ctx.stroke();
        }

        texture.refresh();
    }

    if (terrainLandscape) {

        terrainLandscape.destroy();
    }

    terrainLandscape =
        terrainScene.add.image(
            0,
            SIZE * TH / 2,
            key
        );

    terrainLandscape.setOrigin(0.5, 0.5);

    terrainLandscape.setDisplaySize(
        SIZE * TW,
        SIZE * TH
    );

    terrainLayer.add(terrainLandscape);
}

// ==========================================
// SUPPRESSION DU QUADRILLAGE ORIGINAL
// ==========================================

diamond = function(x, y, color, stroke) {

    if (
        terrainReady &&
        TERRAIN_GRASS_COLORS.includes(color)
    ) {

        if (terrainGridVisible) {

            graphics.lineStyle(
                0.5, 0x46553a, 0.35
            );

            graphics.strokePoints([
                { x, y },
                { x: x + 32, y: y + 16 },
                { x, y: y + 32 },
                { x: x - 32, y: y + 16 }
            ], true);
        }

        return;
    }

    return terrainOriginalDiamond(
        x, y, color, stroke
    );
};

// ==========================================
// REGLAGES GRAPHIQUES
// ==========================================

function terrainCreateInterface() {

    const style =
        document.createElement("style");

    style.textContent = `
        #terrain-settings-button {
            background: #243746;
            color: white;
            border: 1px solid #405464;
            border-radius: 8px;
            padding: 8px 12px;
            cursor: pointer;
        }

        #terrain-settings-panel {
            position: fixed;
            top: 75px;
            right: 15px;
            width: 250px;
            background: #182632;
            color: white;
            border: 1px solid #405464;
            border-radius: 12px;
            padding: 18px;
            z-index: 999;
            box-shadow: 0 10px 35px #0005;
        }

        #terrain-settings-panel button {
            background: #293d4b;
            border: 1px solid #405464;
            color: white;
            border-radius: 7px;
            padding: 9px;
            margin: 3px;
            cursor: pointer;
        }

        #terrain-settings-panel button.active {
            background: #28664d;
            border-color: #52b788;
        }

        #terrain-fps {
            position: fixed;
            top: 75px;
            left: 12px;
            background: #14251dcc;
            color: #52e5a0;
            font: bold 12px monospace;
            padding: 6px 10px;
            border-radius: 6px;
            pointer-events: none;
            z-index: 20;
        }

        body.contemplation-mode
        #terrain-settings-panel,
        body.contemplation-mode
        #terrain-fps {
            display: none !important;
        }
    `;

    document.head.appendChild(style);

    const button =
        document.createElement("button");

    button.id = "terrain-settings-button";
    button.textContent = "⚙ Graphismes";

    document.getElementById("hud")
        .appendChild(button);

    const panel =
        document.createElement("div");

    panel.id = "terrain-settings-panel";
    panel.style.display = "none";

    document.body.appendChild(panel);

    function refreshPanel() {

        panel.innerHTML = `
            <div style="
                display:flex;
                justify-content:space-between;
                align-items:center;
            ">
                <strong>Graphismes</strong>
                <button data-close>✕</button>
            </div>

            <p style="font-size:12px;color:#aab8c2">
                Paysage naturel continu
            </p>

            <div>Qualite du terrain</div>

            <div style="margin:8px 0 15px">
                ${["low", "standard", "high"]
                    .map((q, i) => `
                    <button
                        data-quality="${q}"
                        class="${
                            terrainQuality === q
                            ? "active" : ""
                        }"
                    >
                        ${["Basse","Standard","Haute"][i]}
                    </button>
                `).join("")}
            </div>

            <button data-grid>
                Grille :
                ${terrainGridVisible ? "ON" : "OFF"}
            </button>

            <button data-fps>
                FPS :
                ${terrainFPSVisible ? "ON" : "OFF"}
            </button>
        `;
    }

    button.addEventListener("click", () => {

        panel.style.display =
            panel.style.display === "none"
            ? "block" : "none";

        refreshPanel();
    });

    panel.addEventListener("click", event => {

        const target =
            event.target.closest("button");

        if (!target) return;

        if (target.dataset.quality) {

            terrainQuality =
                target.dataset.quality;

            terrainBuild();
            renderWorld();
        }

        if (target.hasAttribute("data-grid")) {

            terrainGridVisible =
                !terrainGridVisible;

            renderWorld();
        }

        if (target.hasAttribute("data-fps")) {

            terrainFPSVisible =
                !terrainFPSVisible;
        }

        if (target.hasAttribute("data-close")) {

            panel.style.display = "none";
        }

        refreshPanel();
    });

    const fps =
        document.createElement("div");

    fps.id = "terrain-fps";

    document.body.appendChild(fps);

    setInterval(() => {

        fps.style.display =
            terrainFPSVisible ? "block" : "none";

        fps.textContent =
            Math.round(game.loop.actualFps) +
            " FPS";

    }, 500);

    refreshPanel();
}

// ==========================================
// INITIALISATION
// ==========================================

function initTerrain() {

    if (terrainReady) return;

    const activeScene =
        game.scene.getScenes(true)[0];

    if (
        !activeScene ||
        !graphics ||
        !world.length
    ) {

        setTimeout(initTerrain, 250);
        return;
    }

    terrainScene = activeScene;

    terrainLayer =
        terrainScene.add.container(0, 0);

    terrainLayer.setDepth(
        graphics.depth - 1
    );

    terrainReady = true;

    terrainBuild();

    terrainCreateInterface();

    renderWorld();

    console.log(
        "Papia City V0.7.8.2 : paysage naturel actif"
    );
}

setTimeout(initTerrain, 2200);

