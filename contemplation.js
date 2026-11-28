
// ==========================================
// PAPIA CITY V0.6.5 - CONTEMPLATION
// ==========================================

let contemplationActive = false;
let contemplationScene = null;
let contemplationCamera = null;
let contemplationPreviousView = null;
let contemplationWakeLock = null;
let contemplationMotion = true;
let contemplationTarget = null;
let contemplationTimer = 0;
let contemplationFullscreen = false;

const CONTEMPLATION_SPEED = 0.12;

// ==========================================
// INTERFACE
// ==========================================

const contemplationStyle =
    document.createElement("style");

contemplationStyle.textContent = `
#contemplation-button {
    background: #253646;
    border: 1px solid #405365;
    color: #f1f5f9;
    padding: 8px 12px;
    border-radius: 9px;
    font-size: 13px;
    cursor: pointer;
    white-space: nowrap;
}

body.contemplation-mode #hud,
body.contemplation-mode #toolbar,
body.contemplation-mode #construction-menu {
    display: none !important;
}

body.contemplation-mode #game-container {
    position: fixed !important;
    inset: 0 !important;
    width: 100vw !important;
    height: 100dvh !important;
    z-index: 9990 !important;
    background: #83a96b;
}

#contemplation-controls {
    display: none;
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 9999;
    gap: 8px;
    opacity: 0.2;
    transition: opacity 0.4s;
}

#contemplation-controls:hover,
#contemplation-controls:focus-within {
    opacity: 1;
}

body.contemplation-mode #contemplation-controls {
    display: flex;
}

#contemplation-controls button {
    background: rgba(20,33,45,0.85);
    border: 1px solid rgba(255,255,255,0.2);
    border-radius: 10px;
    color: white;
    padding: 12px 16px;
    font-size: 13px;
    cursor: pointer;
}

@media (hover: none) {
    #contemplation-controls {
        opacity: 0.65;
    }
}
`;

document.head.appendChild(
    contemplationStyle
);

const contemplationButton =
    document.createElement("button");

contemplationButton.id =
    "contemplation-button";

contemplationButton.textContent =
    "🖼️ Contemplation";

document.getElementById("hud")
    .appendChild(contemplationButton);

const contemplationControls =
    document.createElement("div");

contemplationControls.id =
    "contemplation-controls";

contemplationControls.innerHTML = `
    <button id="contemplation-motion">
        🎥 Caméra auto
    </button>

    <button id="contemplation-light">
        ☀️ Ambiance
    </button>

    <button id="contemplation-exit">
        ✕ Quitter
    </button>
`;

document.body.appendChild(
    contemplationControls
);

// ==========================================
// MAINTIEN DE L'ECRAN ALLUME
// ==========================================

async function contemplationKeepAwake() {

    if (!contemplationActive) return;

    if (!("wakeLock" in navigator)) return;

    if (
        contemplationWakeLock &&
        !contemplationWakeLock.released
    ) return;

    try {

        const lock =
            await navigator.wakeLock.request(
                "screen"
            );

        if (!contemplationActive) {
            await lock.release();
            return;
        }

        contemplationWakeLock = lock;

    } catch (error) {

        console.log(
            "Maintien de l'écran indisponible"
        );
    }
}

async function contemplationReleaseScreen() {

    if (contemplationWakeLock) {

        const lock = contemplationWakeLock;

        contemplationWakeLock = null;

        try {
            await lock.release();
        } catch (error) {}
    }
}

document.addEventListener(
    "visibilitychange",
    () => {

        if (
            contemplationActive &&
            document.visibilityState === "visible"
        ) {

            contemplationKeepAwake();
        }
    }
);

// ==========================================
// DETECTION DU CENTRE DE LA VILLE
// ==========================================

function contemplationFindCity() {

    let sumX = 0;
    let sumY = 0;
    let count = 0;

    const buildings = [];

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            const tile = world[x][y];

            if (
                !tile.building ||
                tile.building === "road"
            ) continue;

            const p = iso(x, y);

            sumX += p.x;
            sumY += p.y;

            count++;

            buildings.push({
                x: p.x,
                y: p.y
            });
        }
    }

    if (!count) {

        const center = iso(
            Math.floor(SIZE / 2),
            Math.floor(SIZE / 2)
        );

        return {
            x: center.x,
            y: center.y,
            buildings: []
        };
    }

    return {
        x: sumX / count,
        y: sumY / count,
        buildings
    };
}

// ==========================================
// CAMERA AUTOMATIQUE
// ==========================================

function contemplationChooseTarget() {

    const city = contemplationFindCity();

    let targetX = city.x;
    let targetY = city.y;

    if (city.buildings.length > 3) {

        const building = city.buildings[
            Math.floor(
                Math.random() *
                city.buildings.length
            )
        ];

        targetX =
            city.x * 0.6 +
            building.x * 0.4;

        targetY =
            city.y * 0.6 +
            building.y * 0.4;
    }

    const zoom =
        city.buildings.length > 40
            ? 0.9 + Math.random() * 0.4
            : 1.15 + Math.random() * 0.45;

    contemplationTarget = {
        x: targetX,
        y: targetY - 15,
        zoom
    };
}

function contemplationUpdate(time, delta) {

    if (
        !contemplationActive ||
        !contemplationMotion ||
        !contemplationCamera
    ) return;

    const dt = Math.min(
        delta / 1000, 0.1
    );

    contemplationTimer += dt;

    if (
        !contemplationTarget ||
        contemplationTimer >= 25
    ) {

        contemplationTimer = 0;

        contemplationChooseTarget();
    }

    const camera = contemplationCamera;
    const target = contemplationTarget;

    const factor =
        1 - Math.exp(
            -CONTEMPLATION_SPEED * dt
        );

    const centerX =
        camera.scrollX + camera.width / 2;

    const centerY =
        camera.scrollY + camera.height / 2;

    const nextX =
        centerX +
        (target.x - centerX) * factor;

    const nextY =
        centerY +
        (target.y - centerY) * factor;

    const nextZoom =
        camera.zoom +
        (target.zoom - camera.zoom) *
        factor * 0.5;

    camera.setZoom(nextZoom);

    camera.centerOn(nextX, nextY);
}

// ==========================================
// REDIMENSIONNEMENT DU JEU
// ==========================================

function contemplationResize() {

    const container =
        document.getElementById(
            "game-container"
        );

    if (!container) return;

    requestAnimationFrame(() => {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (width > 0 && height > 0) {

            game.scale.resize(
                width, height
            );
        }
    });
}

// ==========================================
// ACTIVER LA CONTEMPLATION
// ==========================================

function enterContemplation() {

    if (contemplationActive) return;

    contemplationScene =
        game.scene.getScenes(true)[0];

    if (!contemplationScene) return;

    contemplationCamera =
        contemplationScene.cameras.main;

    contemplationPreviousView = {

        x: contemplationCamera.scrollX +
            contemplationCamera.width / 2,

        y: contemplationCamera.scrollY +
            contemplationCamera.height / 2,

        zoom: contemplationCamera.zoom,

        tool: selectedTool
    };

    selectedTool = "select";

    if (
        typeof closeBuildingPanel === "function"
    ) {
        closeBuildingPanel();
    }

    contemplationActive = true;
    contemplationMotion = true;
    contemplationTimer = 0;

    document.getElementById(
        "contemplation-motion"
    ).textContent = "🎥 Caméra auto";

    document.body.classList.add(
        "contemplation-mode"
    );

    contemplationChooseTarget();

    contemplationScene.events.on(
        "update",
        contemplationUpdate
    );

    contemplationResize();

    // Plein ecran si disponible

    if (
        document.documentElement.requestFullscreen &&
        !document.fullscreenElement
    ) {

        document.documentElement
            .requestFullscreen()
            .then(() => {

                if (contemplationActive) {

                    contemplationFullscreen = true;

                    contemplationResize();

                } else if (
                    document.fullscreenElement
                ) {

                    document.exitFullscreen()
                        .catch(() => {});
                }
            })
            .catch(() => {});
    }

    contemplationKeepAwake();
}

// ==========================================
// QUITTER LA CONTEMPLATION
// ==========================================

function exitContemplation() {

    if (!contemplationActive) return;

    contemplationActive = false;

    document.body.classList.remove(
        "contemplation-mode"
    );

    if (contemplationScene) {

        contemplationScene.events.off(
            "update",
            contemplationUpdate
        );
    }

    contemplationReleaseScreen();

    if (
        contemplationFullscreen &&
        document.fullscreenElement
    ) {

        document.exitFullscreen()
            .catch(() => {});
    }

    contemplationFullscreen = false;

    contemplationResize();

    if (
        contemplationCamera &&
        contemplationPreviousView
    ) {

        const previous =
            contemplationPreviousView;

        selectedTool = previous.tool;

        requestAnimationFrame(() => {

            contemplationCamera.setZoom(
                previous.zoom
            );

            contemplationCamera.centerOn(
                previous.x,
                previous.y
            );
        });
    }

    if (
        typeof renderConstructionMenu ===
        "function"
    ) {

        renderConstructionMenu(true);
    }

    contemplationTarget = null;
}

// ==========================================
// COMMANDES
// ==========================================

contemplationButton.onclick =
    enterContemplation;

document.getElementById(
    "contemplation-exit"
).onclick = exitContemplation;

document.getElementById(
    "contemplation-motion"
).onclick = () => {

    contemplationMotion =
        !contemplationMotion;

    document.getElementById(
        "contemplation-motion"
    ).textContent = contemplationMotion
        ? "🎥 Caméra auto"
        : "📍 Caméra fixe";

    if (contemplationMotion) {

        contemplationChooseTarget();

        contemplationTimer = 0;
    }
};

document.getElementById(
    "contemplation-light"
).onclick = () => {

    const clock =
        document.getElementById(
            "lighting-clock"
        );

    if (clock) clock.click();
};

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Escape" &&
            contemplationActive
        ) {

            exitContemplation();
        }
    }
);

document.addEventListener(
    "fullscreenchange",
    () => {

        if (
            contemplationActive &&
            contemplationFullscreen &&
            !document.fullscreenElement
        ) {

            exitContemplation();
        }

        contemplationResize();
    }
);

window.addEventListener(
    "resize",
    () => {

        if (contemplationActive) {
            contemplationResize();
        }
    }
);

console.log(
    "Papia City V0.6.5 : contemplation disponible"
);
