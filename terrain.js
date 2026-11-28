
// ==========================================
// PAPIA CITY V0.7.5.1
// TERRAIN OPTIMISE ET PERFORMANCES
// ==========================================

let terrainGridVisible = false;
let terrainQuality = "standard";
let terrainScene = null;
let terrainReady = false;
let terrainLayer = null;
let terrainTiles = [];
let terrainSignature = "";
let terrainFPSVisible = true;

const terrainOriginalDiamond = diamond;

const TERRAIN_VARIANTS = 8;

const TERRAIN_GRASS_COLORS = [
    0x83a96b,
    0x7fa466,
    0x6e995a,
    0x8ca77a
];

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

// ==========================================
// CREATION DES TEXTURES
// ==========================================

function terrainCreateTextures() {

    const details = {
        low: 0,
        standard: 90,
        high: 220
    };

    for (
        let variant = 0;
        variant < TERRAIN_VARIANTS;
        variant++
    ) {

        const key =
            "natural-grass-" +
            terrainQuality +
            "-" + variant;

        if (
            terrainScene.textures.exists(key)
        ) continue;

        const texture =
            terrainScene.textures.createCanvas(
                key, 128, 64
            );

        const ctx = texture.getContext();

        ctx.clearRect(0, 0, 128, 64);

        ctx.save();

        // Forme isometrique

        ctx.beginPath();
        ctx.moveTo(64, 0);
        ctx.lineTo(128, 32);
        ctx.lineTo(64, 64);
        ctx.lineTo(0, 32);
        ctx.closePath();
        ctx.clip();

        // Couleur de base

        const shade = variant - 4;

        ctx.fillStyle = `rgb(
            ${108 + shade},
            ${142 + shade},
            ${70 + shade}
        )`;

        ctx.fillRect(0, 0, 128, 64);

        // Texture naturelle

        for (
            let i = 0;
            i < details[terrainQuality];
            i++
        ) {

            const x =
                terrainRandom(
                    variant, i, 1
                ) * 128;

            const y =
                terrainRandom(
                    variant, i, 2
                ) * 64;

            const r =
                terrainRandom(
                    variant, i, 3
                );

            ctx.fillStyle = r > 0.5
                ? "rgba(190,210,130,0.22)"
                : "rgba(45,80,30,0.19)";

            ctx.beginPath();

            ctx.ellipse(
                x, y,
                1 + r * 2,
                0.5 + r,
                0, 0,
                Math.PI * 2
            );

            ctx.fill();
        }

        // Brins d'herbe

        const tufts =
            terrainQuality === "high"
                ? 18
                : terrainQuality === "standard"
                    ? 6
                    : 0;

        ctx.strokeStyle =
            "rgba(45,80,30,0.38)";

        ctx.lineWidth = 1;

        for (let i = 0; i < tufts; i++) {

            const x =
                terrainRandom(
                    variant, i, 10
                ) * 128;

            const y =
                terrainRandom(
                    variant, i, 11
                ) * 64;

            ctx.beginPath();

            ctx.moveTo(x, y);
            ctx.lineTo(x - 2, y - 4);

            ctx.moveTo(x, y);
            ctx.lineTo(x + 1, y - 5);

            ctx.moveTo(x, y);
            ctx.lineTo(x + 3, y - 3);

            ctx.stroke();
        }

        // Quelques fleurs sauvages

        if (
            terrainQuality !== "low" &&
            variant % 3 === 0
        ) {

            for (let i = 0; i < 5; i++) {

                const x =
                    40 + terrainRandom(
                        variant, i, 20
                    ) * 48;

                const y =
                    20 + terrainRandom(
                        variant, i, 21
                    ) * 24;

                ctx.fillStyle = i % 2
                    ? "#e5d47d"
                    : "#e8ead7";

                ctx.beginPath();

                ctx.arc(
                    x, y, 1.2,
                    0, Math.PI * 2
                );

                ctx.fill();
            }
        }

        ctx.restore();

        texture.refresh();
    }
}

// ==========================================
// NETTOYAGE DU TERRAIN
// ==========================================

function terrainClear() {

    for (const tile of terrainTiles) {

        tile.destroy();
    }

    terrainTiles = [];

    terrainSignature = "";
}

// ==========================================
// CONSTRUCTION DU TERRAIN
// ==========================================

function terrainBuild() {

    if (!terrainReady) return;

    const signature =
        terrainQuality + ":" +
        world.map(column =>
            column.map(tile =>
                tile.terrain
            ).join(",")
        ).join("|");

    // Ne pas reconstruire inutilement

    if (
        signature === terrainSignature
    ) return;

    terrainClear();

    terrainCreateTextures();

    for (let x = 0; x < SIZE; x++) {

        for (let y = 0; y < SIZE; y++) {

            const tile = world[x][y];

            if (
                tile.terrain === "water" ||
                tile.terrain === "river"
            ) continue;

            const p = iso(x, y);

            const variant = Math.floor(
                terrainRandom(x, y, 7) *
                TERRAIN_VARIANTS
            );

            const key =
                "natural-grass-" +
                terrainQuality +
                "-" + variant;

            const image =
                terrainScene.add.image(
                    p.x,
                    p.y + 16,
                    key
                );

            image.setOrigin(0.5, 0.5);

            image.setDisplaySize(
                64, 32
            );

            if (
                tile.terrain === "forest"
            ) {

                image.setTint(0xe4efda);
            }

            terrainLayer.add(image);

            terrainTiles.push(image);
        }
    }

    terrainSignature = signature;
}

// ==========================================
// REMPLACEMENT DU SOL ORIGINAL
// ==========================================

diamond = function(
    x, y, color, stroke
) {

    if (
        terrainReady &&
        TERRAIN_GRASS_COLORS.includes(color)
    ) {

        if (terrainGridVisible) {

            graphics.lineStyle(
                0.6,
                0x314d29,
                0.25
            );

            graphics.strokePoints([
                { x: x, y: y },
                { x: x + 32, y: y + 16 },
                { x: x, y: y + 32 },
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
// INTEGRATION AU RENDU
// ==========================================

const terrainOriginalRenderWorld =
    renderWorld;

renderWorld = function(...args) {

    if (terrainReady) {

        terrainBuild();
    }

    return terrainOriginalRenderWorld.apply(
        this, args
    );
};

// ==========================================
// INTERFACE GRAPHIQUE
// ==========================================

function terrainCreateInterface() {

    const style =
        document.createElement("style");

    style.textContent = `

        #terrain-settings-button {
            background: #253646;
            color: white;
            border: 1px solid #405365;
            border-radius: 8px;
            padding: 8px 12px;
            font-size: 12px;
            cursor: pointer;
        }

        #terrain-settings-panel {
            display: none;
            position: fixed;
            top: 75px;
            right: 15px;
            width: 250px;
            max-width: 85vw;
            padding: 18px;
            background: #192836;
            color: white;
            border: 1px solid #405365;
            border-radius: 12px;
            z-index: 7000;
            font: 13px system-ui;
            box-shadow: 0 8px 30px #0005;
        }

        #terrain-settings-panel.open {
            display: block;
        }

        #terrain-settings-panel button {
            display: block;
            width: 100%;
            padding: 10px;
            margin-top: 8px;
            background: #253646;
            color: white;
            border: 1px solid #405365;
            border-radius: 8px;
            cursor: pointer;
        }

        #terrain-settings-panel button.active {
            background: #245643;
            border-color: #52b788;
        }

        #terrain-fps {
            position: fixed;
            top: 75px;
            left: 12px;
            padding: 6px 10px;
            background: #14202cdd;
            border-radius: 6px;
            color: #52d69a;
            font: bold 12px monospace;
            z-index: 5000;
            pointer-events: none;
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
        ?.appendChild(button);

    const panel =
        document.createElement("div");

    panel.id = "terrain-settings-panel";

    panel.innerHTML = `

        <strong>Parametres graphiques</strong>

        <p style="color:#a4b7c5">
            Qualite du terrain
        </p>

        <button data-quality="low">
            Economique
        </button>

        <button
            data-quality="standard"
            class="active"
        >
            Standard
        </button>

        <button data-quality="high">
            Eleve
        </button>

        <hr style="
            border:0;
            border-top:1px solid #405365;
            margin:16px 0;
        ">

        <button id="terrain-grid-toggle">
            Quadrillage : OFF
        </button>

        <button id="terrain-fps-toggle">
            Compteur FPS : ON
        </button>

        <button id="terrain-settings-close">
            Fermer
        </button>

    `;

    document.body.appendChild(panel);

    button.onclick = () => {

        panel.classList.toggle("open");
    };

    panel.querySelector(
        "#terrain-settings-close"
    ).onclick = () => {

        panel.classList.remove("open");
    };

    panel.querySelectorAll(
        "[data-quality]"
    ).forEach(btn => {

        btn.onclick = () => {

            terrainQuality =
                btn.dataset.quality;

            panel.querySelectorAll(
                "[data-quality]"
            ).forEach(b => {

                b.classList.toggle(
                    "active",
                    b === btn
                );
            });

            terrainSignature = "";

            renderWorld();
        };
    });

    panel.querySelector(
        "#terrain-grid-toggle"
    ).onclick = event => {

        terrainGridVisible =
            !terrainGridVisible;

        event.target.textContent =
            "Quadrillage : " +
            (
                terrainGridVisible
                    ? "ON"
                    : "OFF"
            );

        renderWorld();
    };

    const fps =
        document.createElement("div");

    fps.id = "terrain-fps";

    fps.textContent = "-- FPS";

    document.body.appendChild(fps);

    panel.querySelector(
        "#terrain-fps-toggle"
    ).onclick = event => {

        terrainFPSVisible =
            !terrainFPSVisible;

        fps.style.display =
            terrainFPSVisible
                ? "block"
                : "none";

        event.target.textContent =
            "Compteur FPS : " +
            (
                terrainFPSVisible
                    ? "ON"
                    : "OFF"
            );
    };

    // Actualisation du compteur FPS

    setInterval(() => {

        if (!terrainFPSVisible) return;

        const value = Math.round(
            game.loop.actualFps || 0
        );

        fps.textContent =
            value + " FPS";

        fps.style.color =
            value >= 55
                ? "#52d69a"
                : value >= 30
                    ? "#e8c66a"
                    : "#f08080";

    }, 500);
}

// ==========================================
// INITIALISATION
// ==========================================

function initNaturalTerrain() {

    const scene =
        game.scene.getScenes(true)[0];

    if (
        !scene ||
        !graphics ||
        !world.length
    ) {

        setTimeout(
            initNaturalTerrain,
            250
        );

        return;
    }

    terrainScene = scene;

    terrainLayer =
        scene.add.container(0, 0);

    // Terrain sous les constructions

    terrainLayer.setDepth(
        graphics.depth - 1
    );

    terrainCreateTextures();

    terrainReady = true;

    terrainCreateInterface();

    renderWorld();

    console.log(
        "Papia City V0.7.5.1 : terrain optimise"
    );
}

setTimeout(initNaturalTerrain, 2200);

