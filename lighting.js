
// ==========================================
// PAPIA CITY V0.6.2 - JOUR ET NUIT
// ==========================================

let lightingScene = null;
let lightingTint = null;
let lightingGlow = null;
let lightingInitialized = false;

let lightingHour = 8;
let lightingMode = "auto";
let lightingLastDraw = 0;

const LIGHTING_DAY_DURATION = 180;

// ==========================================
// INTERFACE
// ==========================================

const lightingStyle = document.createElement("style");

lightingStyle.textContent = `
#lighting-clock {
    display: flex;
    align-items: center;
    gap: 7px;
    background: #253646;
    border: 1px solid #405365;
    color: #f1f5f9;
    padding: 8px 12px;
    border-radius: 9px;
    font-size: 13px;
    cursor: pointer;
    white-space: nowrap;
}

#lighting-clock:hover {
    background: #344454;
}
`;

document.head.appendChild(lightingStyle);

const lightingClock = document.createElement("button");

lightingClock.id = "lighting-clock";
lightingClock.textContent = "☀️ 08:00";

document.getElementById("hud")
    .appendChild(lightingClock);

// ==========================================
// MODES D'ECLAIRAGE
// ==========================================

const LIGHTING_MODES = [
    "auto",
    "day",
    "sunset",
    "night"
];

lightingClock.onclick = () => {

    const index = LIGHTING_MODES.indexOf(
        lightingMode
    );

    lightingMode = LIGHTING_MODES[
        (index + 1) % LIGHTING_MODES.length
    ];

    const labels = {
        auto: "Cycle automatique",
        day: "Jour permanent",
        sunset: "Coucher de soleil permanent",
        night: "Nuit permanente"
    };

    notify(labels[lightingMode]);

    lightingLastDraw = -1000;
};

function lightingCurrentHour() {

    if (lightingMode === "day") return 12;
    if (lightingMode === "sunset") return 19;
    if (lightingMode === "night") return 23;

    return lightingHour;
}

// ==========================================
// AMBIANCE LUMINEUSE
// ==========================================

function lightingMix(a, b, t) {

    return a + (b - a) * t;
}

function lightingColorMix(a, b, t) {

    const r = Math.round(lightingMix(
        (a >> 16) & 255,
        (b >> 16) & 255,
        t
    ));

    const g = Math.round(lightingMix(
        (a >> 8) & 255,
        (b >> 8) & 255,
        t
    ));

    const blue = Math.round(lightingMix(
        a & 255,
        b & 255,
        t
    ));

    return (r << 16) | (g << 8) | blue;
}

function lightingAtmosphere(hour) {

    const phases = [
        { hour: 0, color: 0x101c49, alpha: 0.62 },
        { hour: 5, color: 0x182b50, alpha: 0.55 },
        { hour: 7, color: 0xd49a6c, alpha: 0.20 },
        { hour: 9, color: 0xffffff, alpha: 0 },
        { hour: 16, color: 0xffffff, alpha: 0 },
        { hour: 18, color: 0xe9aa55, alpha: 0.15 },
        { hour: 19, color: 0xd87b43, alpha: 0.26 },
        { hour: 21, color: 0x25365d, alpha: 0.48 },
        { hour: 24, color: 0x101c49, alpha: 0.62 }
    ];

    for (let i = 0; i < phases.length - 1; i++) {

        const a = phases[i];
        const b = phases[i + 1];

        if (hour >= a.hour && hour < b.hour) {

            const t =
                (hour - a.hour) /
                (b.hour - a.hour);

            return {
                color: lightingColorMix(
                    a.color, b.color, t
                ),

                alpha: lightingMix(
                    a.alpha, b.alpha, t
                )
            };
        }
    }

    return phases[0];
}

function lightingNightIntensity(hour) {

    if (hour >= 21 || hour < 5) return 1;

    if (hour >= 18 && hour < 21) {
        return (hour - 18) / 3;
    }

    if (hour >= 5 && hour < 8) {
        return 1 - (hour - 5) / 3;
    }

    return 0;
}

// ==========================================
// HALOS LUMINEUX
// ==========================================

function lightingHalo(x, y, radius, intensity) {

    const layers = 6;

    for (let i = layers; i >= 1; i--) {

        const r = radius * i / layers;

        lightingGlow.fillStyle(
            0xffcf73,
            0.025 * intensity
        );

        lightingGlow.fillEllipse(
            x, y,
            r * 2,
            r * 1.15
        );
    }
}

function lightingWindow(x, y, intensity, side = 1) {

    lightingGlow.fillStyle(
        0xffdc91,
        intensity * 0.88
    );

    lightingGlow.fillPoints([
        { x: x, y: y },
        { x: x + 5, y: y + side * 2.5 },
        { x: x + 5, y: y + side * 2.5 + 6 },
        { x: x, y: y + 6 }
    ], true);

    lightingHalo(
        x + 2,
        y + 3,
        9,
        intensity
    );
}

// ==========================================
// ECLAIRAGE DES MAISONS
// ==========================================

function lightingHouse(x, y, intensity) {

    const variant = Math.floor(
        visualSeed(x, y) * 4
    );

    const cy = y + 15;

    lightingWindow(
        x - 14, cy - 14,
        intensity, 1
    );

    lightingWindow(
        x + 7, cy - 9,
        intensity, -1
    );

    if (variant === 1) {

        lightingWindow(
            x - 14, cy - 24,
            intensity, 1
        );

        lightingWindow(
            x + 7, cy - 19,
            intensity, -1
        );
    }
}

// ==========================================
// ECLAIRAGE DES COMMERCES
// ==========================================

function lightingShop(x, y, intensity) {

    const cy = y + 15;

    lightingGlow.fillStyle(
        0xffdda0,
        intensity * 0.85
    );

    lightingGlow.fillPoints([
        { x: x - 18, y: cy - 12 },
        { x: x - 9, y: cy - 7 },
        { x: x - 9, y: cy + 2 },
        { x: x - 18, y: cy - 3 }
    ], true);

    lightingWindow(
        x + 5, cy - 5,
        intensity, -1
    );

    lightingHalo(
        x, cy + 5,
        18, intensity
    );
}

// ==========================================
// ECLAIRAGE DES IMMEUBLES
// ==========================================

function lightingTower(x, y, type, intensity) {

    const floors =
        type === "office" ? 7 : 5;

    const height =
        type === "office" ? 90 : 72;

    const spacing = height / (floors + 1);

    for (let i = 1; i <= floors; i++) {

        const wy =
            y + 8 - height + i * spacing;

        if (visualSeed(x, y, i) > 0.3) {

            lightingGlow.fillStyle(
                0xffdc91,
                intensity * 0.85
            );

            lightingGlow.fillRect(
                x - 14, wy + 1,
                6, 4
            );
        }

        if (visualSeed(x, y, i + 10) > 0.4) {

            lightingGlow.fillStyle(
                0xffdc91,
                intensity * 0.85
            );

            lightingGlow.fillRect(
                x + 8, wy + 1,
                6, 4
            );
        }
    }
}

// ==========================================
// LAMPADAIRES
// ==========================================

function lightingStreetLamp(x, y, intensity) {

    const lx = x - 13;
    const ly = y + 17;

    lightingHalo(
        lx, ly + 2,
        19, intensity
    );

    lightingGlow.lineStyle(
        1.5, 0x56636a, 1
    );

    lightingGlow.lineBetween(
        lx, ly,
        lx, ly - 15
    );

    lightingGlow.lineBetween(
        lx, ly - 15,
        lx + 5, ly - 17
    );

    lightingGlow.fillStyle(
        0xffe6a3,
        intensity
    );

    lightingGlow.fillCircle(
        lx + 5, ly - 17,
        2.2
    );

    lightingHalo(
        lx + 5, ly - 17,
        8, intensity
    );
}

// ==========================================
// DESSIN DE L'ECLAIRAGE
// ==========================================

function lightingRender(hour) {

    if (!lightingGlow) return;

    lightingGlow.clear();

    const intensity =
        lightingNightIntensity(hour);

    if (intensity < 0.02) return;

    for (let depth = 0;
         depth < SIZE * 2 - 1;
         depth++) {

        for (let x = 0; x < SIZE; x++) {

            const y = depth - x;

            if (y < 0 || y >= SIZE) continue;

            const tile = world[x][y];

            if (!tile.building) continue;

            const p = iso(x, y);

            if (tile.building === "road") {

                if ((x + y) % 3 === 0) {

                    lightingStreetLamp(
                        p.x, p.y, intensity
                    );
                }

                continue;
            }

            if (!hasRoadAccess(x, y)) continue;

            if (tile.building === "house") {

                lightingHouse(
                    p.x, p.y, intensity
                );
            }

            if (tile.building === "shop") {

                lightingShop(
                    p.x, p.y, intensity
                );
            }

            if (
                tile.building === "apartment" ||
                tile.building === "office"
            ) {

                lightingTower(
                    p.x, p.y,
                    tile.building,
                    intensity
                );
            }

            if (tile.building === "park") {

                lightingHalo(
                    p.x, p.y + 16,
                    14, intensity * 0.5
                );
            }
        }
    }
}

// ==========================================
// HORLOGE
// ==========================================

function lightingUpdateClock(hour) {

    const h = Math.floor(hour);

    const m = Math.floor(
        (hour - h) * 60
    );

    let icon = "☀️";

    if (hour >= 21 || hour < 6) {
        icon = "🌙";
    } else if (hour >= 18) {
        icon = "🌇";
    } else if (hour < 8) {
        icon = "🌅";
    }

    lightingClock.textContent =
        icon + " " +
        String(h).padStart(2, "0") +
        ":" +
        String(m).padStart(2, "0");

    lightingClock.title =
        "Cliquer pour changer l'ambiance";
}

// ==========================================
// BOUCLE D'ANIMATION
// ==========================================

function lightingUpdate(time, delta) {

    if (!lightingTint || !lightingScene) return;

    const dt = Math.min(delta / 1000, 0.1);

    if (lightingMode === "auto") {

        lightingHour +=
            dt * 24 / LIGHTING_DAY_DURATION;

        lightingHour %= 24;
    }

    const hour = lightingCurrentHour();

    const atmosphere =
        lightingAtmosphere(hour);

    const camera =
        lightingScene.cameras.main;

    const view = camera.worldView;

    lightingTint.setPosition(
        view.x + view.width / 2,
        view.y + view.height / 2
    );

    lightingTint.setSize(
        view.width + 200,
        view.height + 200
    );

    lightingTint.setFillStyle(
        atmosphere.color,
        atmosphere.alpha
    );

    // Actualisation des lumieres
    // quatre fois par seconde.

    if (time - lightingLastDraw >= 250) {

        lightingLastDraw = time;

        lightingRender(hour);
        lightingUpdateClock(hour);
    }
}

// ==========================================
// INTEGRATION PHASER
// ==========================================

function initLighting() {

    if (lightingInitialized) return;

    const activeScene =
        game.scene.getScenes(true)[0];

    if (!activeScene || !graphics) {

        setTimeout(initLighting, 250);
        return;
    }

    lightingInitialized = true;
    lightingScene = activeScene;

    lightingTint = activeScene.add.rectangle(
        0, 0,
        10000, 10000,
        0x101c49, 0
    );

    lightingTint.setDepth(100);

    lightingGlow =
        activeScene.add.graphics();

    lightingGlow.setDepth(101);

    activeScene.events.on(
        "update",
        lightingUpdate
    );

    activeScene.events.once("shutdown", () => {

        activeScene.events.off(
            "update",
            lightingUpdate
        );

        lightingInitialized = false;
        lightingScene = null;
        lightingTint = null;
        lightingGlow = null;
    });

    console.log(
        "Papia City V0.6.2 : eclairage actif"
    );
}

setTimeout(initLighting, 750);
