
// ==========================================
// PAPIA CITY V0.6.3 - HABITANTS
// ==========================================

let pedestrianGraphics = null;
let pedestrians = [];
let pedestrianRoads = [];
let pedestrianInitialized = false;
let pedestrianLastScan = -2000;
let pedestrianNextId = 1;

const PEDESTRIAN_MAX = 80;

const PEDESTRIAN_CLOTHES = [
    0x426b91,
    0xb65d50,
    0x527b59,
    0xd4ad57,
    0x8c719c,
    0xe2ddd1,
    0x344454,
    0xc98e69
];

const PEDESTRIAN_SKIN = [
    0xf0c6a2,
    0xd6a47d,
    0xb98059,
    0x895b43
];

function pedestrianRandom(items) {
    return items[
        Math.floor(Math.random() * items.length)
    ];
}

// ==========================================
// DETECTION DES TROTTOIRS
// ==========================================

function pedestrianNeighbors(x, y) {

    return [
        { x: x + 1, y: y },
        { x: x - 1, y: y },
        { x: x, y: y + 1 },
        { x: x, y: y - 1 }
    ].filter(p => hasRoad(p.x, p.y));
}

function pedestrianScanRoads() {

    pedestrianRoads = [];

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            if (
                hasRoad(x, y) &&
                pedestrianNeighbors(x, y).length
            ) {
                pedestrianRoads.push({ x, y });
            }
        }
    }

    pedestrians = pedestrians.filter(p =>
        hasRoad(p.from.x, p.from.y) &&
        hasRoad(p.to.x, p.to.y)
    );
}

// ==========================================
// CREATION DES HABITANTS
// ==========================================

function pedestrianCreate() {

    if (!pedestrianRoads.length) return null;

    const start =
        pedestrianRandom(pedestrianRoads);

    const neighbors =
        pedestrianNeighbors(start.x, start.y);

    if (!neighbors.length) return null;

    return {

        id: pedestrianNextId++,

        from: { ...start },

        to: {
            ...pedestrianRandom(neighbors)
        },

        progress: Math.random(),

        speed: 0.18 + Math.random() * 0.16,

        side: Math.random() > 0.5 ? 1 : -1,

        clothes: pedestrianRandom(
            PEDESTRIAN_CLOTHES
        ),

        skin: pedestrianRandom(
            PEDESTRIAN_SKIN
        ),

        hair: pedestrianRandom([
            0x49382d,
            0x292929,
            0x9c7951,
            0xccc1a9
        ]),

        size: 0.85 + Math.random() * 0.3,

        phase: Math.random() * Math.PI * 2,

        pause: 0,

        home: null,
        workplace: null,
        destination: null,

        activity: "walking"
    };
}

// ==========================================
// ACTIVITE SELON L'HEURE
// ==========================================

function pedestrianActivityFactor() {

    const hour =
        typeof lightingCurrentHour === "function"
            ? lightingCurrentHour()
            : 12;

    if (hour < 5) return 0.08;
    if (hour < 7) return 0.25;
    if (hour < 9) return 0.85;
    if (hour < 12) return 0.65;
    if (hour < 14) return 1;
    if (hour < 16) return 0.7;
    if (hour < 19) return 1;
    if (hour < 21) return 0.6;
    if (hour < 23) return 0.25;

    return 0.1;
}

function pedestrianAdjustPopulation() {

    const population = state.population || 0;

    const factor = pedestrianActivityFactor();

    const target = Math.min(
        PEDESTRIAN_MAX,
        Math.floor(population * 0.4 * factor),
        pedestrianRoads.length * 2
    );

    // Apparition progressive

    if (pedestrians.length < target) {

        const p = pedestrianCreate();

        if (p) pedestrians.push(p);
    }

    // Diminution progressive

    if (pedestrians.length > target) {
        pedestrians.pop();
    }
}

// ==========================================
// DEPLACEMENTS
// ==========================================

function pedestrianNextDirection(p) {

    const previous = p.from;
    const current = p.to;

    let options = pedestrianNeighbors(
        current.x, current.y
    );

    if (!options.length) return false;

    const forward = options.filter(n =>
        n.x !== previous.x ||
        n.y !== previous.y
    );

    if (forward.length) {
        options = forward;
    }

    p.from = { ...current };

    p.to = {
        ...pedestrianRandom(options)
    };

    // Certains habitants s'arretent
    // momentanement.

    if (Math.random() < 0.12) {

        p.pause = 1 + Math.random() * 3;

        p.activity = "standing";
    }

    return true;
}

function pedestrianMove(p, dt) {

    if (
        !hasRoad(p.from.x, p.from.y) ||
        !hasRoad(p.to.x, p.to.y)
    ) {
        return false;
    }

    if (p.pause > 0) {

        p.pause -= dt;

        return true;
    }

    p.activity = "walking";

    p.progress += p.speed * dt;

    p.phase += dt * 11;

    while (p.progress >= 1) {

        p.progress -= 1;

        if (!pedestrianNextDirection(p)) {
            return false;
        }
    }

    return true;
}

// ==========================================
// POSITION SUR LE TROTTOIR
// ==========================================

function pedestrianPosition(p) {

    const a = iso(p.from.x, p.from.y);
    const b = iso(p.to.x, p.to.y);

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const length = Math.hypot(dx, dy) || 1;

    const nx = -dy / length;
    const ny = dx / length;

    const offset = 7.5 * p.side;

    return {

        x: a.x + dx * p.progress +
            nx * offset,

        y: a.y + 16 + dy * p.progress +
            ny * offset,

        direction: dx >= 0 ? 1 : -1
    };
}

// ==========================================
// DESSIN DES HABITANTS
// ==========================================

function pedestrianDraw(p) {

    const pos = pedestrianPosition(p);

    const x = pos.x;
    const y = pos.y;
    const s = p.size;

    const walking = p.pause <= 0;

    const stride = walking
        ? Math.sin(p.phase) * 1.5 * s
        : 0;

    const bounce = walking
        ? Math.abs(Math.sin(p.phase)) * 0.6
        : 0;

    const g = pedestrianGraphics;

    // Ombre

    g.fillStyle(0x17232b, 0.25);

    g.fillEllipse(
        x + 1, y + 1,
        6 * s, 3 * s
    );

    // Jambes animees

    g.lineStyle(
        1.5 * s, 0x344454, 1
    );

    g.lineBetween(
        x - 0.8 * s,
        y - 3.5 * s,
        x - 0.8 * s + stride,
        y
    );

    g.lineBetween(
        x + 0.8 * s,
        y - 3.5 * s,
        x + 0.8 * s - stride,
        y
    );

    // Corps

    g.fillStyle(p.clothes, 1);

    g.fillRoundedRect(
        x - 2 * s,
        y - 8 * s - bounce,
        4 * s,
        5 * s,
        1 * s
    );

    // Bras

    g.lineStyle(
        1.1 * s, p.clothes, 1
    );

    g.lineBetween(
        x - 1.5 * s,
        y - 7 * s - bounce,
        x - 3 * s - stride * 0.3,
        y - 4 * s
    );

    g.lineBetween(
        x + 1.5 * s,
        y - 7 * s - bounce,
        x + 3 * s + stride * 0.3,
        y - 4 * s
    );

    // Tete

    g.fillStyle(p.skin, 1);

    g.fillCircle(
        x,
        y - 10 * s - bounce,
        2.1 * s
    );

    // Cheveux

    g.fillStyle(p.hair, 1);

    g.fillEllipse(
        x,
        y - 11 * s - bounce,
        4.1 * s,
        2.1 * s
    );
}

// ==========================================
// BOUCLE D'ANIMATION
// ==========================================

function pedestrianUpdate(time, delta) {

    if (!pedestrianGraphics) return;

    const dt = Math.min(delta / 1000, 0.05);

    if (time - pedestrianLastScan >= 1000) {

        pedestrianLastScan = time;

        pedestrianScanRoads();

        pedestrianAdjustPopulation();
    }

    pedestrians = pedestrians.filter(p =>
        pedestrianMove(p, dt)
    );

    pedestrianGraphics.clear();

    const sorted = [...pedestrians].sort(
        (a, b) =>
            pedestrianPosition(a).y -
            pedestrianPosition(b).y
    );

    for (const p of sorted) {
        pedestrianDraw(p);
    }
}

// ==========================================
// INTEGRATION PHASER
// ==========================================

function initPedestrians() {

    if (pedestrianInitialized) return;

    const activeScene =
        game.scene.getScenes(true)[0];

    if (!activeScene || !graphics) {

        setTimeout(initPedestrians, 250);

        return;
    }

    pedestrianInitialized = true;

    pedestrianGraphics =
        activeScene.add.graphics();

    // Au-dessus des voitures,
    // mais sous l'eclairage nocturne.

    pedestrianGraphics.setDepth(
        graphics.depth + 2
    );

    pedestrianScanRoads();

    pedestrianAdjustPopulation();

    activeScene.events.on(
        "update",
        pedestrianUpdate
    );

    activeScene.events.once("shutdown", () => {

        activeScene.events.off(
            "update",
            pedestrianUpdate
        );

        pedestrianGraphics = null;
        pedestrianInitialized = false;
        pedestrians = [];
    });

    console.log(
        "Papia City V0.6.3 : habitants actifs"
    );
}

setTimeout(initPedestrians, 1000);
