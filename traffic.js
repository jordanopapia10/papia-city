
// ==========================================
// PAPIA CITY V0.6.1 - CIRCULATION AUTOMOBILE
// ==========================================

let trafficGraphics = null;
let trafficCars = [];
let trafficRoads = [];
let trafficLastScan = 0;
let trafficInitialized = false;

const TRAFFIC_MAX_CARS = 60;

const TRAFFIC_COLORS = [
    0xd65c50,
    0x527fa9,
    0xe9e9e4,
    0xe4b34e,
    0x344454,
    0x729b87,
    0xc3b4a0,
    0x885d91
];

// ==========================================
// DETECTION DU RESEAU ROUTIER
// ==========================================

function trafficNeighbors(x, y) {

    return [
        { x: x + 1, y: y },
        { x: x - 1, y: y },
        { x: x, y: y + 1 },
        { x: x, y: y - 1 }
    ].filter(p => hasRoad(p.x, p.y));
}

function trafficScanRoads() {

    trafficRoads = [];

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            if (
                hasRoad(x, y) &&
                trafficNeighbors(x, y).length > 0
            ) {
                trafficRoads.push({ x, y });
            }
        }
    }

    // Retirer les voitures dont la route
    // a ete demolie.

    trafficCars = trafficCars.filter(car =>
        hasRoad(car.from.x, car.from.y) &&
        hasRoad(car.to.x, car.to.y)
    );
}

function trafficRandom(items) {

    return items[
        Math.floor(Math.random() * items.length)
    ];
}

// ==========================================
// CREATION DES VEHICULES
// ==========================================

function trafficCreateCar() {

    if (!trafficRoads.length) return null;

    const start = trafficRandom(trafficRoads);

    const neighbors = trafficNeighbors(
        start.x,
        start.y
    );

    if (!neighbors.length) return null;

    return {
        from: { ...start },
        to: { ...trafficRandom(neighbors) },

        progress: Math.random(),

        speed: 0.65 + Math.random() * 0.45,

        color: trafficRandom(TRAFFIC_COLORS),

        size: 0.85 + Math.random() * 0.25
    };
}

function trafficAdjustPopulation() {

    const population = state.population || 0;

    const target = Math.min(
        TRAFFIC_MAX_CARS,
        Math.floor(population / 4),
        Math.ceil(trafficRoads.length / 2)
    );

    while (trafficCars.length < target) {

        const car = trafficCreateCar();

        if (!car) break;

        trafficCars.push(car);
    }

    if (trafficCars.length > target) {
        trafficCars.length = target;
    }
}

// ==========================================
// DEPLACEMENTS AUTONOMES
// ==========================================

function trafficNextDirection(car) {

    const previous = car.from;
    const current = car.to;

    let options = trafficNeighbors(
        current.x,
        current.y
    );

    if (!options.length) return false;

    // Eviter les demi-tours sauf dans
    // les impasses.

    const forward = options.filter(p =>
        p.x !== previous.x ||
        p.y !== previous.y
    );

    if (forward.length) {
        options = forward;
    }

    car.from = { ...current };
    car.to = { ...trafficRandom(options) };

    return true;
}

function trafficMoveCar(car, dt) {

    if (
        !hasRoad(car.from.x, car.from.y) ||
        !hasRoad(car.to.x, car.to.y)
    ) {
        return false;
    }

    car.progress += dt * car.speed;

    while (car.progress >= 1) {

        car.progress -= 1;

        if (!trafficNextDirection(car)) {
            return false;
        }
    }

    return true;
}

// ==========================================
// DESSIN DES VEHICULES
// ==========================================

function trafficPolygon(points, color, alpha = 1) {

    trafficGraphics.fillStyle(color, alpha);

    trafficGraphics.fillPoints(
        points.map(p => ({
            x: p[0],
            y: p[1]
        })),
        true
    );
}

function trafficDrawCar(car) {

    const a = iso(car.from.x, car.from.y);
    const b = iso(car.to.x, car.to.y);

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const distance = Math.hypot(dx, dy);

    if (!distance) return;

    const ux = dx / distance;
    const uy = dy / distance;

    const nx = -uy;
    const ny = ux;

    // Position sur la voie de droite

    const laneOffset = 2.8;

    const x =
        a.x + dx * car.progress +
        nx * laneOffset;

    const y =
        a.y + 16 + dy * car.progress +
        ny * laneOffset;

    const s = car.size;

    function point(forward, side, height = 0) {

        return [
            x + ux * forward * s +
                nx * side * s,

            y + uy * forward * s +
                ny * side * s - height
        ];
    }

    // Ombre

    trafficPolygon([
        point(-6, -2.5),
        point(6, -2.5),
        point(6, 3.5),
        point(-6, 3.5)
    ], 0x17232b, 0.25);

    // Bas de caisse

    trafficPolygon([
        point(-6, -2.7, 1),
        point(6, -2.7, 1),
        point(6, 2.7, 1),
        point(-6, 2.7, 1)
    ], 0x29343b);

    // Carrosserie

    trafficPolygon([
        point(-6, -2.6, 3),
        point(6, -2.6, 3),
        point(6, 2.6, 3),
        point(-6, 2.6, 3)
    ], car.color);

    // Habitacle

    trafficPolygon([
        point(-3, -2, 4),
        point(3, -2, 4),
        point(3, 2, 4),
        point(-3, 2, 4)
    ], 0x344c5c);

    // Toit

    trafficPolygon([
        point(-1.5, -1.9, 5),
        point(1.5, -1.9, 5),
        point(1.5, 1.9, 5),
        point(-1.5, 1.9, 5)
    ], car.color);

    // Phares avant

    const light1 = point(5.5, -1.8, 3);
    const light2 = point(5.5, 1.8, 3);

    trafficGraphics.fillStyle(0xffedb5, 1);

    trafficGraphics.fillCircle(
        light1[0], light1[1], 0.8
    );

    trafficGraphics.fillCircle(
        light2[0], light2[1], 0.8
    );

    // Feux arriere

    const rear1 = point(-5.5, -1.8, 3);
    const rear2 = point(-5.5, 1.8, 3);

    trafficGraphics.fillStyle(0xd84444, 1);

    trafficGraphics.fillCircle(
        rear1[0], rear1[1], 0.7
    );

    trafficGraphics.fillCircle(
        rear2[0], rear2[1], 0.7
    );
}

// ==========================================
// BOUCLE D'ANIMATION
// ==========================================

function trafficUpdate(time, delta) {

    if (!trafficGraphics) return;

    const dt = Math.min(delta / 1000, 0.05);

    // Actualiser le reseau chaque seconde.

    if (time - trafficLastScan >= 1000) {

        trafficLastScan = time;

        trafficScanRoads();
        trafficAdjustPopulation();
    }

    trafficCars = trafficCars.filter(car =>
        trafficMoveCar(car, dt)
    );

    trafficGraphics.clear();

    // Dessiner du fond vers le premier plan.

    const sortedCars = [...trafficCars].sort(
        (a, b) => {

            const depthA =
                a.from.x + a.from.y +
                (
                    a.to.x + a.to.y -
                    a.from.x - a.from.y
                ) * a.progress;

            const depthB =
                b.from.x + b.from.y +
                (
                    b.to.x + b.to.y -
                    b.from.x - b.from.y
                ) * b.progress;

            return depthA - depthB;
        }
    );

    for (const car of sortedCars) {
        trafficDrawCar(car);
    }
}

// ==========================================
// INTEGRATION DANS PHASER
// ==========================================

function initTraffic() {

    if (trafficInitialized) return;

    const activeScene = game.scene
        .getScenes(true)[0];

    if (!activeScene || !graphics) {

        setTimeout(initTraffic, 250);
        return;
    }

    trafficInitialized = true;

    trafficGraphics = activeScene.add.graphics();

    trafficGraphics.setDepth(
        graphics.depth + 1
    );

    trafficScanRoads();
    trafficAdjustPopulation();

    activeScene.events.on(
        "update",
        trafficUpdate
    );

    activeScene.events.once("shutdown", () => {

        activeScene.events.off(
            "update",
            trafficUpdate
        );

        trafficGraphics = null;
        trafficInitialized = false;
        trafficCars = [];
    });

    console.log(
        "Papia City V0.6.1 : circulation active"
    );
}

setTimeout(initTraffic, 500);
