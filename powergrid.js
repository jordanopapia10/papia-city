
// ==========================================
// PAPIA CITY V0.7.2 - RESEAU ELECTRIQUE
// ==========================================

const GRID_SAVE_KEY = "papia-city-powergrid-v1";

let gridPlants = [];
let gridGraphics = null;
let gridScene = null;
let gridPlacement = null;
let gridTechnicalView = false;
let gridPoweredRoads = new Set();
let gridTime = 0;
let gridLastScan = -1000;

const GRID_TYPES = {
    plant: 100,
    wind: 35,
    solar: 60,
    largePlant: 500
};

// ==========================================
// SAUVEGARDE
// ==========================================

function gridSave() {

    localStorage.setItem(
        GRID_SAVE_KEY,
        JSON.stringify(gridPlants)
    );
}

function gridLoad() {

    try {

        const saved = JSON.parse(
            localStorage.getItem(GRID_SAVE_KEY)
        );

        if (Array.isArray(saved)) {

            gridPlants = saved.filter(p =>
                GRID_TYPES[p.type] &&
                Number.isInteger(p.x) &&
                Number.isInteger(p.y) &&
                p.x >= 0 && p.x < SIZE &&
                p.y >= 0 && p.y < SIZE
            );
        }

    } catch (error) {

        console.warn("Powergrid load", error);
    }
}

gridLoad();

function gridMessage(message) {

    if (typeof notify === "function") {
        notify(message);
    } else {
        console.log(message);
    }
}

function gridKey(x, y) {
    return x + ":" + y;
}

function gridAt(x, y) {

    return gridPlants.find(p =>
        p.x === x && p.y === y
    );
}

function gridUnplaced(type) {

    const placed = gridPlants.filter(
        p => p.type === type
    ).length;

    return Math.max(
        0,
        (energyState[type] || 0) - placed
    );
}

// ==========================================
// DISTRIBUTION PAR LES ROUTES
// ==========================================

function gridNeighbors(x, y) {

    return [
        { x: x + 1, y },
        { x: x - 1, y },
        { x, y: y + 1 },
        { x, y: y - 1 }
    ].filter(p =>
        p.x >= 0 && p.x < SIZE &&
        p.y >= 0 && p.y < SIZE
    );
}

function gridScan() {

    gridPoweredRoads = new Set();

    const queue = [];

    for (const plant of gridPlants) {

        for (const p of gridNeighbors(
            plant.x, plant.y
        )) {

            if (hasRoad(p.x, p.y)) {

                queue.push(p);
            }
        }
    }

    let index = 0;

    while (index < queue.length) {

        const p = queue[index++];

        const key = gridKey(p.x, p.y);

        if (gridPoweredRoads.has(key)) {
            continue;
        }

        gridPoweredRoads.add(key);

        for (const n of gridNeighbors(
            p.x, p.y
        )) {

            if (
                hasRoad(n.x, n.y) &&
                !gridPoweredRoads.has(
                    gridKey(n.x, n.y)
                )
            ) {
                queue.push(n);
            }
        }
    }
}

function gridHasConnection(x, y) {

    return gridNeighbors(x, y).some(p =>
        gridPoweredRoads.has(
            gridKey(p.x, p.y)
        )
    );
}

function gridPlantConnected(plant) {

    return gridNeighbors(
        plant.x, plant.y
    ).some(p => hasRoad(p.x, p.y));
}

// ==========================================
// INTEGRATION AU MOTEUR ENERGETIQUE
// ==========================================

const gridOriginalCalculate = energyCalculate;

energyCalculate = function() {

    const stats = gridOriginalCalculate();

    let production = 0;

    // Les installations non placees
    // conservent temporairement leur production.

    for (const type of Object.keys(GRID_TYPES)) {

        production +=
            gridUnplaced(type) *
            GRID_TYPES[type];
    }

    // Les installations physiques doivent
    // etre raccordees a une route.

    for (const plant of gridPlants) {

        if (gridPlantConnected(plant)) {

            production += GRID_TYPES[plant.type];
        }
    }

    energyStats = {
        ...stats,
        production,

        balance:
            production - stats.consumption,

        coverage: stats.consumption === 0
            ? 100
            : Math.min(
                100,
                production /
                stats.consumption * 100
            )
    };

    return energyStats;
};

// ==========================================
// PLACEMENT DES INSTALLATIONS
// ==========================================

function gridStartPlacement(type) {

    if (!GRID_TYPES[type]) return;

    const free = gridUnplaced(type) > 0;

    if (
        !free &&
        state.money < ENERGY_SOURCES[type].cost
    ) {

        gridMessage("Fonds insuffisants");
        return;
    }

    gridPlacement = {
        type,
        free
    };

    energyPanel.classList.remove("open");

    gridPlacementBar.style.display = "flex";

    gridPlacementText.textContent =
        "Placer : " +
        ENERGY_SOURCES[type].name +
        (free ? " · Deja paye" : "");

    gridMessage(
        "Choisis une parcelle libre pres d'une route"
    );
}

function gridCancelPlacement() {

    gridPlacement = null;

    gridPlacementBar.style.display = "none";
}

function gridPlace(x, y) {

    if (!gridPlacement) return;

    const tile = world[x]?.[y];

    if (!tile) return;

    if (
        tile.building ||
        gridAt(x, y) ||
        tile.terrain === "water" ||
        tile.terrain === "river"
    ) {

        gridMessage("Parcelle indisponible");
        return;
    }

    const type = gridPlacement.type;

    const free = gridUnplaced(type) > 0;

    const cost = free
        ? 0
        : ENERGY_SOURCES[type].cost;

    if (state.money < cost) {

        gridMessage("Fonds insuffisants");
        return;
    }

    state.money -= cost;

    if (!free) {
        energyState[type]++;
    }

    gridPlants.push({
        type,
        x,
        y
    });

    energySave();
    gridSave();
    saveGame();

    gridScan();

    updateHUD();
    energyRefresh();

    gridCancelPlacement();

    gridMessage(
        ENERGY_SOURCES[type].name +
        " installee"
    );
}

// Rediriger les achats vers le placement.

energyPurchase = function(type) {

    gridStartPlacement(type);
};

// ==========================================
// OUTILS GRAPHIQUES
// ==========================================

function gridPoly(points, color, alpha = 1) {

    gridGraphics.fillStyle(color, alpha);

    gridGraphics.fillPoints(
        points.map(p => ({
            x: p[0],
            y: p[1]
        })),
        true
    );
}

function gridDiamond(x, y, color, alpha = 1) {

    gridPoly([
        [x, y],
        [x + 32, y + 16],
        [x, y + 32],
        [x - 32, y + 16]
    ], color, alpha);
}

function gridBlock(x, y, w, h, color) {

    const g = gridGraphics;

    gridPoly([
        [x - w, y - h],
        [x, y + w / 2 - h],
        [x, y + w / 2],
        [x - w, y]
    ], color);

    gridPoly([
        [x, y + w / 2 - h],
        [x + w, y - h],
        [x + w, y],
        [x, y + w / 2]
    ], 0x87969a);

    gridPoly([
        [x - w, y - h],
        [x, y - w / 2 - h],
        [x + w, y - h],
        [x, y + w / 2 - h]
    ], 0xc3cdd0);
}

// ==========================================
// EOLIENNE ANIMEE
// ==========================================

function gridDrawWind(x, y) {

    const g = gridGraphics;

    const cy = y + 16;

    g.fillStyle(0x263c32, 0.18);

    g.fillEllipse(
        x + 8, cy + 2, 26, 10
    );

    g.fillStyle(0xb7c4c5, 1);

    g.fillEllipse(
        x, cy, 15, 8
    );

    gridPoly([
        [x - 3, cy],
        [x - 1.5, cy - 48],
        [x + 1.5, cy - 48],
        [x + 3, cy]
    ], 0xe2e7e5);

    const hubY = cy - 48;

    for (let i = 0; i < 3; i++) {

        const angle =
            gridTime * 1.6 +
            i * Math.PI * 2 / 3;

        const dx = Math.cos(angle);
        const dy = Math.sin(angle);

        gridPoly([
            [x - dy * 2, hubY + dx * 2],

            [
                x + dx * 23 - dy,
                hubY + dy * 23 + dx
            ],

            [
                x + dx * 24,
                hubY + dy * 24
            ],

            [x + dy * 2, hubY - dx * 2]

        ], 0xf0f2ed);
    }

    g.fillStyle(0xa6b5b8, 1);
    g.fillCircle(x, hubY, 3.5);
}

// ==========================================
// PARC SOLAIRE
// ==========================================

function gridDrawSolar(x, y) {

    const g = gridGraphics;

    for (let row = 0; row < 2; row++) {

        for (let col = 0; col < 2; col++) {

            const px =
                x + (col - row) * 13;

            const py =
                y + 5 + (col + row) * 7;

            g.lineStyle(2, 0x87969a, 1);

            g.lineBetween(
                px, py + 7,
                px, py + 13
            );

            gridPoly([
                [px - 10, py],
                [px, py - 5],
                [px + 10, py + 3],
                [px, py + 8]
            ], 0x294e78);

            g.lineStyle(0.7, 0x91b6d4, 1);

            g.lineBetween(
                px - 5, py - 2,
                px + 5, py + 5
            );

            g.lineBetween(
                px - 5, py + 4,
                px + 5, py - 1
            );
        }
    }
}

// ==========================================
// CENTRALES ELECTRIQUES
// ==========================================

function gridDrawPlant(x, y, large) {

    const g = gridGraphics;

    gridBlock(
        x,
        y + 15,
        large ? 24 : 20,
        large ? 27 : 18,
        0xb9b7ad
    );

    const chimneyX = x - 10;

    const chimneyY =
        y - (large ? 42 : 30);

    g.fillStyle(0x987361, 1);

    g.fillRect(
        chimneyX - 4,
        chimneyY,
        8,
        large ? 45 : 32
    );

    g.fillStyle(0x6f5145, 1);

    g.fillEllipse(
        chimneyX,
        chimneyY,
        8, 4
    );

    g.fillStyle(0x456579, 1);

    g.fillRect(
        x + 7, y + 2,
        8, 8
    );

    if (large) {

        gridBlock(
            x + 12,
            y + 7,
            9, 40,
            0xc2c9c8
        );
    }

    // Fumee animee

    for (let i = 0; i < 4; i++) {

        const phase =
            (gridTime * 0.4 + i / 4) % 1;

        g.fillStyle(
            0xc3c9c7,
            (1 - phase) * 0.25
        );

        g.fillEllipse(
            chimneyX + phase * 14,
            chimneyY - phase * 25,
            5 + phase * 12,
            4 + phase * 8
        );
    }
}

// ==========================================
// VUE TECHNIQUE DU RESEAU
// ==========================================

function gridDrawTechnical() {

    for (let x = 0; x < SIZE; x++) {

        for (let y = 0; y < SIZE; y++) {

            const tile = world[x][y];

            const p = iso(x, y);

            if (hasRoad(x, y)) {

                gridDiamond(
                    p.x, p.y,

                    gridPoweredRoads.has(
                        gridKey(x, y)
                    )
                        ? 0x52d69a
                        : 0xe06060,

                    0.32
                );

            } else if (
                ENERGY_CONSUMPTION[tile.building]
            ) {

                gridDiamond(
                    p.x, p.y,

                    gridHasConnection(x, y)
                        ? 0x52d69a
                        : 0xe06060,

                    0.38
                );
            }
        }
    }
}

// ==========================================
// AFFICHAGE DES INSTALLATIONS
// ==========================================

function gridRender(time, delta) {

    if (!gridGraphics) return;

    gridTime += Math.min(
        delta / 1000, 0.05
    );

    if (time - gridLastScan >= 1000) {

        gridLastScan = time;

        gridScan();
    }

    gridGraphics.clear();

    if (gridTechnicalView) {
        gridDrawTechnical();
    }

    const sorted = [...gridPlants].sort(
        (a, b) =>
            a.x + a.y - b.x - b.y
    );

    for (const plant of sorted) {

        const p = iso(plant.x, plant.y);

        gridDiamond(
            p.x, p.y, 0x8ca583
        );

        if (plant.type === "wind") {

            gridDrawWind(p.x, p.y);

        } else if (plant.type === "solar") {

            gridDrawSolar(p.x, p.y);

        } else {

            gridDrawPlant(
                p.x, p.y,
                plant.type === "largePlant"
            );
        }

        if (!gridPlantConnected(plant)) {

            gridGraphics.fillStyle(
                0xe4b34e, 1
            );

            gridGraphics.fillCircle(
                p.x + 18, p.y - 20, 6
            );

            gridGraphics.fillStyle(
                0xffffff, 1
            );

            gridGraphics.fillRect(
                p.x + 17, p.y - 24, 2, 5
            );

            gridGraphics.fillCircle(
                p.x + 18, p.y - 17, 1
            );
        }
    }
}

// ==========================================
// INTERFACE DE CONSTRUCTION
// ==========================================

const gridStyle =
    document.createElement("style");

gridStyle.textContent = `
#grid-placement-bar {
    display: none;
    position: fixed;
    top: 80px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 6000;
    background: #192836;
    color: white;
    padding: 12px 18px;
    border: 1px solid #52b788;
    border-radius: 12px;
    align-items: center;
    gap: 16px;
    font: 13px system-ui;
    max-width: 90vw;
}

#grid-placement-bar button,
.grid-action {
    background: #253646;
    border: 1px solid #405365;
    color: white;
    border-radius: 8px;
    padding: 9px 12px;
    cursor: pointer;
}

.grid-action {
    width: 100%;
    margin-bottom: 12px;
}

body.contemplation-mode #grid-placement-bar {
    display: none !important;
}
`;

document.head.appendChild(gridStyle);

const gridPlacementBar =
    document.createElement("div");

gridPlacementBar.id = "grid-placement-bar";

gridPlacementBar.innerHTML = `
    <span id="grid-placement-text"></span>
    <button id="grid-cancel">Annuler</button>
`;

document.body.appendChild(gridPlacementBar);

const gridPlacementText =
    document.getElementById(
        "grid-placement-text"
    );

document.getElementById(
    "grid-cancel"
).onclick = gridCancelPlacement;

document.addEventListener(
    "keydown",
    event => {

        if (event.key === "Escape") {

            gridCancelPlacement();
        }
    }
);

// ==========================================
// AMELIORATION DU PANNEAU ENERGIE
// ==========================================

const gridOriginalRefresh = energyRefresh;

energyRefresh = function() {

    gridOriginalRefresh();

    if (!energyPanel.classList.contains("open")) {
        return;
    }

    const content = document.getElementById(
        "energy-content"
    );

    if (!content) return;

    const viewButton =
        document.createElement("button");

    viewButton.className = "grid-action";

    viewButton.textContent = gridTechnicalView
        ? "Masquer la vue technique"
        : "Afficher la vue technique";

    viewButton.onclick = () => {

        gridTechnicalView = !gridTechnicalView;

        energyRefresh();
    };

    content.prepend(viewButton);

    for (const button of content.querySelectorAll(
        "[data-energy-buy]"
    )) {

        const type = button.dataset.energyBuy;

        const remaining = gridUnplaced(type);

        if (remaining > 0) {

            button.disabled = false;

            button.textContent =
                "Placer gratuitement (" +
                remaining + " disponible(s))";

        } else {

            button.textContent =
                "Construire - " +
                ENERGY_SOURCES[type].cost
                    .toLocaleString("fr-BE") +
                " EUR";
        }
    }
};

// ==========================================
// DETECTION DE LA PARCELLE CLIQUEE
// ==========================================

function gridTileFromPointer(event) {

    const canvas = game.canvas;

    const rect =
        canvas.getBoundingClientRect();

    const sx =
        (event.clientX - rect.left) *
        game.scale.gameSize.width /
        rect.width;

    const sy =
        (event.clientY - rect.top) *
        game.scale.gameSize.height /
        rect.height;

    const p =
        gridScene.cameras.main.getWorldPoint(
            sx, sy
        );

    const x = Math.floor(
        p.x / 64 + p.y / 32
    );

    const y = Math.floor(
        p.y / 32 - p.x / 64
    );

    return { x, y };
}

function gridPointer(event) {

    if (!gridScene) return;

    const tile = gridTileFromPointer(event);

    const plant = gridAt(tile.x, tile.y);

    if (!gridPlacement && !plant) return;

    if (event.button !== 0) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    if (gridPlacement) {

        gridPlace(tile.x, tile.y);

    } else {

        gridMessage(
            ENERGY_SOURCES[plant.type].name +
            " : " +
            GRID_TYPES[plant.type] +
            " kW - " +
            (
                gridPlantConnected(plant)
                    ? "Raccordee"
                    : "Non raccordee"
            )
        );
    }
}

// ==========================================
// INITIALISATION
// ==========================================

function initPowerGrid() {

    const scene =
        game.scene.getScenes(true)[0];

    if (!scene || !graphics) {

        setTimeout(initPowerGrid, 250);
        return;
    }

    gridScene = scene;

    gridGraphics = scene.add.graphics();

    gridGraphics.setDepth(8);

    game.canvas.addEventListener(
        "pointerdown",
        gridPointer,
        true
    );

    scene.events.on(
        "update",
        gridRender
    );

    scene.events.once("shutdown", () => {

        scene.events.off(
            "update",
            gridRender
        );

        game.canvas.removeEventListener(
            "pointerdown",
            gridPointer,
            true
        );

        gridGraphics = null;
        gridScene = null;
    });

    gridScan();
    energyRefresh();

    console.log(
        "Papia City V0.7.2 : reseau actif"
    );
}

setTimeout(initPowerGrid, 1500);
