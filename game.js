
const SIZE = 40;
const TW = 64;
const TH = 32;

const BUILDINGS = {
    road:    { cost: 100, name: "Route" },
    house:   { cost: 1500, name: "Maison" },
    shop:    { cost: 2500, name: "Commerce" },
    factory: { cost: 5000, name: "Industrie" },
    park:    { cost: 500, name: "Parc" }
};

let selectedTool = "select";
let world = [];
let scene;
let graphics;
let cursor;
let dragStart = null;
let pinchDistance = null;
let suppressTap = false;

function generateWorld() {
    world = [];

    for (let x = 0; x < SIZE; x++) {
        world[x] = [];

        for (let y = 0; y < SIZE; y++) {
            const river = 30 + Math.sin(y / 5) * 3;
            let terrain = "grass";

            if (Math.abs(x - river) < 1.5) {
                terrain = "water";
            } else if (
                Math.sin(x * 1.3 + y * 0.7) *
                Math.cos(y * 0.9) > 0.38
            ) {
                terrain = "forest";
            }

            world[x][y] = {
                terrain,
                building: null
            };
        }
    }
}

function iso(x, y) {
    return {
        x: (x - y) * TW / 2,
        y: (x + y) * TH / 2
    };
}

function fromIso(x, y) {
    return {
        x: Math.floor(x / TW + y / TH),
        y: Math.floor(y / TH - x / TW)
    };
}

function polygon(points, color, stroke = null) {
    graphics.fillStyle(color, 1);
    graphics.fillPoints(points, true);

    if (stroke !== null) {
        graphics.lineStyle(0.7, stroke, 1);
        graphics.strokePoints(points, true);
    }
}

function diamond(x, y, color, stroke) {
    polygon([
        { x, y },
        { x: x + 32, y: y + 16 },
        { x, y: y + 32 },
        { x: x - 32, y: y + 16 }
    ], color, stroke);
}

function tree(x, y, scale = 1) {
    graphics.fillStyle(0x355d36, 0.25);
    graphics.fillEllipse(x + 4, y + 2, 24 * scale, 10 * scale);

    graphics.fillStyle(0x79583c);
    graphics.fillRect(x - 2, y - 18 * scale, 4, 18 * scale);

    graphics.fillStyle(0x245d36);
    graphics.fillCircle(x, y - 22 * scale, 13 * scale);

    graphics.fillStyle(0x39834a);
    graphics.fillCircle(x - 4, y - 26 * scale, 9 * scale);

    graphics.fillStyle(0x59a15a);
    graphics.fillCircle(x - 6, y - 29 * scale, 5 * scale);
}

function block(x, y, w, d, h, top, left, right) {
    const a = { x, y: y - h };
    const b = { x: x + w, y: y + d - h };
    const c = { x, y: y + d * 2 - h };
    const e = { x: x - w, y: y + d - h };

    polygon([
        e, c,
        { x: c.x, y: c.y + h },
        { x: e.x, y: e.y + h }
    ], left);

    polygon([
        b, c,
        { x: c.x, y: c.y + h },
        { x: b.x, y: b.y + h }
    ], right);

    polygon([a, b, c, e], top);
}

function drawBuilding(type, x, y) {
    if (type === "road") {
        diamond(x, y, 0x555d63, 0x444c50);

        graphics.lineStyle(2, 0xe9dfaa, 1);
        graphics.lineBetween(x - 13, y + 9, x - 5, y + 13);
        graphics.lineBetween(x + 5, y + 19, x + 13, y + 23);
    }

    if (type === "house") {
        block(x, y + 6, 20, 10, 23,
            0xb9c2c7, 0xe9dfca, 0xb6b0a1);

        block(x, y - 19, 23, 11, 5,
            0x536575, 0x45535f, 0x35434f);

        graphics.fillStyle(0x527f98);
        graphics.fillRect(x - 13, y + 1, 7, 9);
        graphics.fillRect(x + 6, y + 1, 7, 9);

        graphics.fillStyle(0x695648);
        graphics.fillRect(x - 3, y + 11, 6, 13);
    }

    if (type === "shop") {
        block(x, y + 3, 25, 12, 27,
            0xd7dce0, 0x9caab5, 0x778b9c);

        graphics.fillStyle(0x71bdd1);
        graphics.fillRect(x - 18, y - 2, 14, 14);
        graphics.fillRect(x + 4, y - 2, 14, 14);

        graphics.fillStyle(0xe4a54d);
        graphics.fillRect(x - 20, y - 9, 40, 5);
    }

    if (type === "factory") {
        block(x, y + 3, 27, 13, 30,
            0x8e9ba3, 0xa59c90, 0x777e84);

        block(x + 10, y - 14, 5, 3, 28,
            0x9a6b55, 0x80503d, 0x674233);

        graphics.fillStyle(0x52636c);
        graphics.fillRect(x - 17, y - 5, 12, 10);
        graphics.fillRect(x + 4, y - 5, 12, 10);
    }

    if (type === "park") {
        diamond(x, y, 0x70ae59, 0x5e9848);

        graphics.lineStyle(4, 0xd4c4a0, 1);
        graphics.lineBetween(x - 20, y + 16, x + 20, y + 16);

        tree(x - 10, y + 10, 0.65);
        tree(x + 13, y + 21, 0.65);
    }
}

function renderWorld() {
    if (!graphics) return;

    graphics.clear();

    // Dessin du terrain
    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            const p = iso(x, y);
            const tile = world[x][y];

            let color = (x + y) % 2 === 0
                ? 0x83a96b
                : 0x7fa466;

            if (tile.terrain === "water") {
                color = (x + y) % 2 === 0
                    ? 0x589bb7
                    : 0x5494af;
            }

            if (tile.terrain === "forest") {
                color = 0x6e995a;
            }

            diamond(p.x, p.y, color,
                tile.terrain === "water"
                    ? 0x579ab5
                    : 0x71965b);
        }
    }

    // Dessin des objets du fond vers l'avant
    for (let depth = 0; depth < SIZE * 2 - 1; depth++) {
        for (let x = 0; x < SIZE; x++) {
            const y = depth - x;

            if (y < 0 || y >= SIZE) continue;

            const p = iso(x, y);
            const tile = world[x][y];

            if (tile.building) {
                drawBuilding(tile.building, p.x, p.y);
            } else if (tile.terrain === "forest") {
                tree(p.x, p.y + 16, 0.85);
            }
        }
    }
}

function interact(x, y) {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) {
        return;
    }

    const tile = world[x][y];

    if (selectedTool === "select") return;

    if (selectedTool === "bulldoze") {
        if (tile.building) {
            tile.building = null;
        } else if (tile.terrain === "forest") {
            tile.terrain = "grass";
        }

        renderWorld();
        updateHUD();
        saveGame();
        return;
    }

    if (tile.terrain === "water" || tile.building) return;

    const building = BUILDINGS[selectedTool];

    if (!building || state.money < building.cost) return;

    state.money -= building.cost;
    tile.building = selectedTool;
    tile.terrain = "grass";

    renderWorld();
    updateHUD();
    saveGame();
}

function create() {
    scene = this;

    graphics = this.add.graphics();
    cursor = this.add.graphics().setDepth(100);

    generateWorld();
    loadGame();
    renderWorld();

    const camera = this.cameras.main;
    camera.setZoom(0.8);
    camera.centerOn(0, 580);

    this.input.addPointer(1);

    this.input.on("pointerdown", pointer => {
        if (this.input.pointer1.isDown &&
            this.input.pointer2.isDown) {
            suppressTap = true;
            dragStart = null;
            return;
        }

        suppressTap = false;

        dragStart = {
            x: pointer.x,
            y: pointer.y,
            scrollX: camera.scrollX,
            scrollY: camera.scrollY,
            moved: false
        };
    });

    this.input.on("pointermove", pointer => {
        const p1 = this.input.pointer1;
        const p2 = this.input.pointer2;

        if (p1.isDown && p2.isDown) {
            suppressTap = true;

            const distance = Phaser.Math.Distance.Between(
                p1.x, p1.y, p2.x, p2.y
            );

            if (pinchDistance && distance > 0) {
                camera.setZoom(
                    Phaser.Math.Clamp(
                        camera.zoom * distance / pinchDistance,
                        0.35, 2.5
                    )
                );
            }

            pinchDistance = distance;
            dragStart = null;
            cursor.clear();
            return;
        }

        if (pinchDistance !== null) {
            pinchDistance = null;
            dragStart = null;
        }

        if (pointer.isDown && dragStart) {
            const dx = pointer.x - dragStart.x;
            const dy = pointer.y - dragStart.y;

            if (Math.abs(dx) + Math.abs(dy) > 8) {
                dragStart.moved = true;
            }

            if (dragStart.moved) {
                camera.scrollX =
                    dragStart.scrollX - dx / camera.zoom;

                camera.scrollY =
                    dragStart.scrollY - dy / camera.zoom;
            }
        }

        const pos = camera.getWorldPoint(pointer.x, pointer.y);
        const tile = fromIso(pos.x, pos.y);

        cursor.clear();

        if (tile.x >= 0 && tile.y >= 0 &&
            tile.x < SIZE && tile.y < SIZE) {
            const p = iso(tile.x, tile.y);

            cursor.lineStyle(2, 0xffffff, 0.9);
            cursor.strokePoints([
                { x: p.x, y: p.y },
                { x: p.x + 32, y: p.y + 16 },
                { x: p.x, y: p.y + 32 },
                { x: p.x - 32, y: p.y + 16 }
            ], true);
        }
    });

    this.input.on("pointerup", pointer => {
        if (!suppressTap && dragStart && !dragStart.moved) {
            const pos = camera.getWorldPoint(
                pointer.x, pointer.y
            );

            const tile = fromIso(pos.x, pos.y);
            interact(tile.x, tile.y);
        }

        dragStart = null;
        pinchDistance = null;
    });

    this.input.on("wheel", (pointer, objects, dx, dy) => {
        camera.setZoom(
            Phaser.Math.Clamp(
                camera.zoom * (dy > 0 ? 0.9 : 1.1),
                0.35, 2.5
            )
        );
    });

    document.querySelectorAll("#toolbar button").forEach(button => {
        button.addEventListener("click", () => {
            selectedTool = button.dataset.tool;

            document.querySelectorAll("#toolbar button")
                .forEach(b => b.classList.remove("active"));

            button.classList.add("active");
        });
    });

    document.querySelector('[data-tool="select"]')
        .classList.add("active");

    updateHUD();

    this.time.addEvent({
        delay: 5000,
        callback: () => {
            simulateDay();
            updateHUD();
            saveGame();
        },
        loop: true
    });
}

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-container",
    backgroundColor: "#54754a",
    scale: {
        mode: Phaser.Scale.RESIZE,
        width: "100%",
        height: "100%"
    },
    render: {
        antialias: true
    },
    scene: { create }
});

// ==========================================
// PAPIA CITY V0.2 - ROUTES INTELLIGENTES
// ==========================================

function hasRoad(x, y) {
    return x >= 0 && y >= 0 &&
        x < SIZE && y < SIZE &&
        world[x][y].building === "road";
}

function drawSmartRoad(x, y) {
    const p = iso(x, y);
    const cx = p.x;
    const cy = p.y + 16;

    const connections = [
        { active: hasRoad(x + 1, y), dx: 16, dy: 8 },
        { active: hasRoad(x - 1, y), dx: -16, dy: -8 },
        { active: hasRoad(x, y + 1), dx: -16, dy: 8 },
        { active: hasRoad(x, y - 1), dx: 16, dy: -8 }
    ];

    diamond(p.x, p.y, 0x8ca77a, 0x71965b);

    const active = connections.filter(c => c.active);

    // Route isolée
    if (active.length === 0) {
        active.push(connections[0], connections[1]);
    }

    // Trottoirs
    graphics.lineStyle(16, 0xb9bdb7, 1);

    for (const c of active) {
        graphics.lineBetween(
            cx, cy,
            cx + c.dx, cy + c.dy
        );
    }

    graphics.fillStyle(0xb9bdb7, 1);
    graphics.fillEllipse(cx, cy, 19, 13);

    // Chaussée
    graphics.lineStyle(12, 0x505a62, 1);

    for (const c of active) {
        graphics.lineBetween(
            cx, cy,
            cx + c.dx, cy + c.dy
        );
    }

    graphics.fillStyle(0x505a62, 1);
    graphics.fillEllipse(cx, cy, 15, 10);

    // Marquages routiers
    graphics.lineStyle(1.3, 0xf0e5b5, 1);

    for (const c of active) {
        graphics.lineBetween(
            cx + c.dx * 0.4,
            cy + c.dy * 0.4,
            cx + c.dx * 0.8,
            cy + c.dy * 0.8
        );
    }
}

const originalDrawBuilding = drawBuilding;

drawBuilding = function(type, x, y) {
    if (type === "road") {
        const tileX = Math.round(x / TW + y / TH);
        const tileY = Math.round(y / TH - x / TW);

        drawSmartRoad(tileX, tileY);
    } else {
        originalDrawBuilding(type, x, y);
    }
};

// ==========================================
// PAPIA CITY V0.2 - ALERTES BATIMENTS
// ==========================================

const previousRenderWorld = renderWorld;

renderWorld = function() {
    previousRenderWorld();

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            const tile = world[x][y];

            if (
                !tile.building ||
                tile.building === "road" ||
                hasRoadAccess(x, y)
            ) continue;

            const p = iso(x, y);
            const ax = p.x;
            const ay = p.y - 42;

            graphics.fillStyle(0x000000, 0.15);
            graphics.fillCircle(ax + 1, ay + 2, 9);

            graphics.fillStyle(0xf59e0b, 1);
            graphics.fillCircle(ax, ay, 9);

            graphics.lineStyle(1.5, 0xffffff, 1);
            graphics.strokeCircle(ax, ay, 9);

            graphics.fillStyle(0xffffff, 1);
            graphics.fillRect(ax - 1.5, ay - 5, 3, 6);
            graphics.fillCircle(ax, ay + 4, 1.5);
        }
    }
};
