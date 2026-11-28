
// ==========================================
// PAPIA CITY V0.7.8.1
// ROUTES - RACCORDEMENTS CONTINUS
// ==========================================

let roadsScene = null;
let roadsReady = false;

const roadsPool = new Map();
let roadsUsed = new Set();

const roadsDirections = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 }
];

// ==========================================
// CONNEXIONS
// ==========================================

function roadsMask(x, y) {

    let mask = 0;

    roadsDirections.forEach((d, i) => {

        if (hasRoad(x + d.dx, y + d.dy)) {
            mask |= 1 << i;
        }
    });

    return mask;
}

function roadsIsUrban(x, y) {

    for (let dx = -1; dx <= 1; dx++) {

        for (let dy = -1; dy <= 1; dy++) {

            const nx = x + dx;
            const ny = y + dy;

            if (
                nx < 0 || ny < 0 ||
                nx >= SIZE || ny >= SIZE
            ) continue;

            const building = world[nx][ny].building;

            if (building && building !== "road") {
                return true;
            }
        }
    }

    return false;
}

function roadsRandom(x, y, seed = 0) {

    const n = Math.sin(
        x * 127.1 +
        y * 311.7 +
        seed * 74.7
    ) * 43758.5453;

    return n - Math.floor(n);
}

// ==========================================
// TEXTURES ROUTIERES
// ==========================================

function roadsCreateTexture(mask, urban) {

    const key =
        "road-fixed-" + mask + "-" +
        (urban ? "urban" : "rural");

    if (roadsScene.textures.exists(key)) {
        return key;
    }

    const texture =
        roadsScene.textures.createCanvas(
            key, 260, 132
        );

    const ctx = texture.getContext();

    ctx.clearRect(0, 0, 260, 132);

    ctx.save();

    // Projection isometrique avec marge
    // pour supprimer les micro-coupures.

    ctx.setTransform(
        1, 0.5,
        -1, 0.5,
        130, 2
    );

    const c = 64;

    const active = [];

    for (let i = 0; i < 4; i++) {

        if (mask & (1 << i)) {
            active.push(i);
        }
    }

    if (!active.length) {
        active.push(0, 1);
    }

    // Surface continue :
    // centre + branches connectees.

    function roadShape(width) {

        const h = width / 2;

        ctx.beginPath();

        ctx.rect(
            c - h,
            c - h,
            width,
            width
        );

        for (const i of active) {

            if (i === 0) {

                ctx.rect(
                    c,
                    c - h,
                    65,
                    width
                );
            }

            if (i === 1) {

                ctx.rect(
                    -1,
                    c - h,
                    65,
                    width
                );
            }

            if (i === 2) {

                ctx.rect(
                    c - h,
                    c,
                    width,
                    65
                );
            }

            if (i === 3) {

                ctx.rect(
                    c - h,
                    -1,
                    width,
                    65
                );
            }
        }
    }

    function fillSurface(width, color) {

        roadShape(width);

        ctx.fillStyle = color;
        ctx.fill();
    }

    // Accotements et trottoirs

    fillSurface(
        100,
        urban ? "#999d96" : "#89936b"
    );

    fillSurface(
        92,
        urban ? "#c4c4b8" : "#aaa68c"
    );

    // Bordures

    fillSurface(74, "#858983");

    // Chaussee continue

    fillSurface(68, "#50565b");

    // Texture de l'asphalte

    ctx.save();

    roadShape(68);
    ctx.clip();

    for (let i = 0; i < 1100; i++) {

        const x =
            roadsRandom(mask, i, 1) * 128;

        const y =
            roadsRandom(mask, i, 2) * 128;

        const r =
            roadsRandom(mask, i, 3);

        ctx.fillStyle = r > 0.5
            ? "rgba(220,225,225,0.12)"
            : "rgba(15,20,25,0.16)";

        ctx.fillRect(
            x, y,
            0.6 + r * 1.4,
            0.6 + r
        );
    }

    ctx.restore();

    // Marquages routiers

    const endpoints = [
        [128, 64],
        [0, 64],
        [64, 128],
        [64, 0]
    ];

    ctx.strokeStyle = "#e7e7df";
    ctx.lineWidth = 2;

    for (const i of active) {

        const end = endpoints[i];

        const dx = end[0] - c;
        const dy = end[1] - c;

        const start =
            active.length >= 3 ? 0.85 : 0.35;

        ctx.beginPath();

        ctx.moveTo(
            c + dx * start,
            c + dy * start
        );

        ctx.lineTo(
            c + dx * 0.97,
            c + dy * 0.97
        );

        ctx.stroke();
    }

    // Passages pietons

    if (urban && active.length >= 3) {

        ctx.fillStyle = "#eeeeE5";

        for (const i of active) {

            for (let j = -26; j <= 26; j += 9) {

                if (i < 2) {

                    const x =
                        c + (i === 0 ? 39 : -47);

                    ctx.fillRect(
                        x, c + j,
                        8, 5
                    );

                } else {

                    const y =
                        c + (i === 2 ? 39 : -47);

                    ctx.fillRect(
                        c + j, y,
                        5, 8
                    );
                }
            }
        }
    }

    ctx.restore();

    texture.refresh();

    return key;
}

// ==========================================
// AFFICHAGE
// ==========================================

function roadsDraw(x, y) {

    if (!roadsReady) return false;

    const mask = roadsMask(x, y);
    const urban = roadsIsUrban(x, y);

    const key =
        roadsCreateTexture(mask, urban);

    const id = x + ":" + y;

    roadsUsed.add(id);

    let entry = roadsPool.get(id);

    if (!entry) {

        const p = iso(x, y);

        const image =
            roadsScene.add.image(
                p.x,
                p.y + 16,
                key
            );

        image.setOrigin(0.5, 0.5);

        image.setDisplaySize(65, 33);

        image.setDepth(
            graphics.depth + 0.02
        );

        entry = { image, key };

        roadsPool.set(id, entry);

    } else if (entry.key !== key) {

        entry.image.setTexture(key);
        entry.image.setDisplaySize(65, 33);

        entry.key = key;
    }

    return true;
}

// ==========================================
// INTEGRATION AU MOTEUR
// ==========================================

const roadsOriginalDraw = drawSmartRoad;

drawSmartRoad = function(x, y) {

    if (roadsDraw(x, y)) return;

    return roadsOriginalDraw(x, y);
};

const roadsOriginalRender = renderWorld;

renderWorld = function(...args) {

    roadsUsed = new Set();

    const result =
        roadsOriginalRender.apply(
            this, args
        );

    if (roadsReady) {

        for (const [id, entry] of roadsPool) {

            if (!roadsUsed.has(id)) {

                entry.image.destroy();
                roadsPool.delete(id);
            }
        }
    }

    return result;
};

// ==========================================
// INITIALISATION
// ==========================================

function initRealisticRoads() {

    if (roadsReady) return;

    const activeScene =
        game.scene.getScenes(true)[0];

    if (
        !activeScene ||
        !graphics ||
        !world.length
    ) {

        setTimeout(initRealisticRoads, 250);
        return;
    }

    roadsScene = activeScene;
    roadsReady = true;

    renderWorld();

    console.log(
        "Papia City V0.7.8.1 : routes corrigees"
    );
}

setTimeout(initRealisticRoads, 4000);
