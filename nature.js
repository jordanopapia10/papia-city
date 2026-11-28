
// ==========================================
// PAPIA CITY V0.6.4 - NATURE VIVANTE
// ==========================================

let natureGraphics = null;
let natureInitialized = false;
let natureTime = 0;
let natureLastScan = -2000;

let natureChimneys = [];
let natureWater = [];
let natureParks = [];
let natureSmoke = [];
let natureBirds = [];

let natureSmokeTimer = 0;
let natureBirdTimer = 0;

const NATURE_MAX_SMOKE = 150;

// ==========================================
// DETECTION DE L'ENVIRONNEMENT
// ==========================================

function natureScanWorld() {

    natureChimneys = [];
    natureWater = [];
    natureParks = [];

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            const tile = world[x][y];
            const p = iso(x, y);

            if (
                tile.terrain === "water" ||
                tile.terrain === "river"
            ) {
                natureWater.push({
                    x: p.x,
                    y: p.y + 16,
                    phase: visualSeed(x, y) * 6.28
                });
            }

            if (tile.building === "park") {

                natureParks.push({
                    x: p.x,
                    y: p.y + 16
                });
            }

            if (tile.building === "house") {

                const variant = Math.floor(
                    visualSeed(p.x, p.y) * 4
                );

                // Seules les maisons avec
                // une cheminee produisent
                // de la fumee.

                if (variant === 0 || variant === 2) {

                    natureChimneys.push({
                        x: p.x - 8,
                        y: p.y - 27,
                        industrial: false
                    });
                }
            }

            if (tile.building === "factory") {

                natureChimneys.push({
                    x: p.x,
                    y: p.y - 48,
                    industrial: true
                });
            }
        }
    }
}

// ==========================================
// VENT
// ==========================================

function natureWind() {

    return 3 + Math.sin(
        natureTime * 0.18
    ) * 2;
}

// ==========================================
// FUMEE DES CHEMINEES
// ==========================================

function natureCreateSmoke() {

    for (const chimney of natureChimneys) {

        if (
            natureSmoke.length >=
            NATURE_MAX_SMOKE
        ) break;

        const probability =
            chimney.industrial ? 0.9 : 0.35;

        if (Math.random() > probability) {
            continue;
        }

        natureSmoke.push({

            x: chimney.x,
            y: chimney.y,

            age: 0,

            life: 3 + Math.random() * 3,

            radius: chimney.industrial
                ? 3 : 1.8,

            speed: 5 + Math.random() * 3,

            color: chimney.industrial
                ? 0x92999c
                : 0xe0e2dd,

            phase: Math.random() * 6.28
        });
    }
}

function natureUpdateSmoke(dt) {

    const wind = natureWind();

    for (const particle of natureSmoke) {

        particle.age += dt;

        particle.x += (
            wind +
            Math.sin(
                particle.age * 2 +
                particle.phase
            )
        ) * dt;

        particle.y -= particle.speed * dt;
    }

    natureSmoke = natureSmoke.filter(
        p => p.age < p.life
    );
}

function natureDrawSmoke() {

    for (const p of natureSmoke) {

        const progress = p.age / p.life;

        const radius =
            p.radius + progress * 5;

        const alpha =
            0.28 * (1 - progress);

        natureGraphics.fillStyle(
            p.color, alpha
        );

        natureGraphics.fillEllipse(
            p.x,
            p.y,
            radius * 2,
            radius * 1.5
        );
    }
}

// ==========================================
// REFLETS DE LA RIVIERE
// ==========================================

function natureDrawWater() {

    const g = natureGraphics;

    for (const water of natureWater) {

        const phase =
            natureTime * 1.1 + water.phase;

        const alpha =
            0.06 +
            (Math.sin(phase) + 1) * 0.06;

        const offset =
            Math.sin(phase * 0.6) * 5;

        g.lineStyle(
            1, 0xc3e6ee, alpha
        );

        g.lineBetween(
            water.x - 8 + offset,
            water.y - 3,

            water.x + 8 + offset,
            water.y - 3
        );

        g.lineStyle(
            0.8, 0xd8f0f3, alpha * 0.7
        );

        g.lineBetween(
            water.x - 4 - offset,
            water.y + 4,

            water.x + 5 - offset,
            water.y + 4
        );
    }
}

// ==========================================
// FONTAINES ANIMEES
// ==========================================

function natureDrawFountains() {

    const g = natureGraphics;

    for (const park of natureParks) {

        // Ondulations concentriques

        for (let i = 0; i < 3; i++) {

            const phase = (
                natureTime * 0.8 +
                i / 3
            ) % 1;

            g.lineStyle(
                0.7,
                0xe0f4fa,
                (1 - phase) * 0.5
            );

            g.strokeEllipse(
                park.x,
                park.y,
                3 + phase * 8,
                2 + phase * 4
            );
        }

        // Gouttelettes de la fontaine

        for (let i = 0; i < 5; i++) {

            const phase = (
                natureTime * 1.5 +
                i / 5
            ) % 1;

            const height =
                Math.sin(
                    phase * Math.PI
                ) * 8;

            const angle =
                i * Math.PI * 2 / 5;

            const dx =
                Math.cos(angle) *
                phase * 4;

            const dy =
                Math.sin(angle) *
                phase * 2;

            g.fillStyle(
                0xd8f3fa,
                0.8 * (1 - phase)
            );

            g.fillCircle(
                park.x + dx,
                park.y + dy - height,
                0.8
            );
        }
    }
}

// ==========================================
// OISEAUX
// ==========================================

function natureCreateBird() {

    if (natureBirds.length >= 5) return;

    const hour =
        typeof lightingCurrentHour === "function"
            ? lightingCurrentHour()
            : 12;

    if (hour < 6 || hour >= 20) return;

    const startX = Math.floor(
        Math.random() * SIZE
    );

    const startY = Math.floor(
        Math.random() * SIZE
    );

    const p = iso(startX, startY);

    const direction =
        Math.random() > 0.5 ? 1 : -1;

    natureBirds.push({

        x: p.x,
        y: p.y - 70,

        vx: direction *
            (18 + Math.random() * 10),

        vy: 4 + Math.random() * 5,

        age: 0,

        life: 12 + Math.random() * 8,

        phase: Math.random() * 6.28
    });
}

function natureUpdateBirds(dt) {

    for (const bird of natureBirds) {

        bird.age += dt;

        bird.x += bird.vx * dt;

        bird.y += (
            bird.vy +
            Math.sin(bird.age) * 2
        ) * dt;
    }

    natureBirds = natureBirds.filter(
        b => b.age < b.life
    );
}

function natureDrawBirds() {

    const g = natureGraphics;

    for (const bird of natureBirds) {

        const flap = Math.sin(
            natureTime * 12 + bird.phase
        ) * 3;

        const alpha = Math.min(
            1,
            bird.age,
            bird.life - bird.age
        );

        g.lineStyle(
            1.3, 0x344454, alpha * 0.8
        );

        g.lineBetween(
            bird.x - 4,
            bird.y - flap,
            bird.x,
            bird.y
        );

        g.lineBetween(
            bird.x,
            bird.y,
            bird.x + 4,
            bird.y - flap
        );
    }
}

// ==========================================
// BOUCLE D'ANIMATION
// ==========================================

function natureUpdate(time, delta) {

    if (!natureGraphics) return;

    const dt = Math.min(
        delta / 1000, 0.05
    );

    natureTime += dt;

    if (time - natureLastScan >= 2000) {

        natureLastScan = time;

        natureScanWorld();
    }

    // Production de fumee

    natureSmokeTimer += dt;

    if (natureSmokeTimer >= 0.65) {

        natureSmokeTimer = 0;

        natureCreateSmoke();
    }

    // Apparition occasionnelle d'oiseaux

    natureBirdTimer += dt;

    if (natureBirdTimer >= 7) {

        natureBirdTimer = 0;

        natureCreateBird();
    }

    natureUpdateSmoke(dt);
    natureUpdateBirds(dt);

    natureGraphics.clear();

    natureDrawWater();
    natureDrawFountains();
    natureDrawSmoke();
    natureDrawBirds();
}

// ==========================================
// INTEGRATION PHASER
// ==========================================

function initNature() {

    if (natureInitialized) return;

    const activeScene =
        game.scene.getScenes(true)[0];

    if (!activeScene || !graphics) {

        setTimeout(initNature, 250);

        return;
    }

    natureInitialized = true;

    natureGraphics =
        activeScene.add.graphics();

    // Au-dessus de la ville,
    // sous l'eclairage nocturne.

    natureGraphics.setDepth(10);

    natureScanWorld();

    activeScene.events.on(
        "update",
        natureUpdate
    );

    activeScene.events.once("shutdown", () => {

        activeScene.events.off(
            "update",
            natureUpdate
        );

        natureInitialized = false;
        natureGraphics = null;
        natureSmoke = [];
        natureBirds = [];
    });

    console.log(
        "Papia City V0.6.4 : nature active"
    );
}

setTimeout(initNature, 1250);
