
// ==========================================
// PAPIA CITY V0.7.8
// ROUTES REALISTES OPTIMISEES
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
// CONNEXIONS ROUTIERES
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

// ==========================================
// ENVIRONNEMENT URBAIN OU RURAL
// ==========================================

function roadsIsUrban(x, y) {

    for (let dx = -1; dx <= 1; dx++) {

        for (let dy = -1; dy <= 1; dy++) {

            const nx = x + dx;
            const ny = y + dy;

            if (
                nx < 0 || ny < 0 ||
                nx >= SIZE || ny >= SIZE
            ) continue;

            const building =
                world[nx][ny].building;

            if (
                building &&
                building !== "road"
            ) return true;
        }
    }

    return false;
}

// ==========================================
// GENERATION DETERMINISTE
// ==========================================

function roadsRandom(x, y, seed = 0) {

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

function roadsCreateTexture(mask, urban) {

    const key =
        "realistic-road-" +
        mask + "-" +
        (urban ? "urban" : "rural");

    if (roadsScene.textures.exists(key)) {

        return key;
    }

    const texture =
        roadsScene.textures.createCanvas(
            key, 256, 128
        );

    const ctx = texture.getContext();

    ctx.clearRect(0, 0, 256, 128);

    ctx.save();

    // Projection isometrique

    ctx.setTransform(
        1, 0.5,
        -1, 0.5,
        128, 0
    );

    ctx.beginPath();
    ctx.rect(0, 0, 128, 128);
    ctx.clip();

    const center = 64;

    const endpoints = [
        [128, 64],
        [0, 64],
        [64, 128],
        [64, 0]
    ];

    const active = [];

    for (let i = 0; i < 4; i++) {

        if (mask & (1 << i)) {

            active.push(i);
        }
    }

    // Route isolee

    if (!active.length) {

        active.push(0, 1);
    }

    // Surface du reseau

    function drawSurface(width, color) {

        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "butt";

        for (const i of active) {

            const end = endpoints[i];

            ctx.beginPath();

            ctx.moveTo(center, center);

            ctx.lineTo(end[0], end[1]);

            ctx.stroke();
        }

        ctx.fillRect(
            center - width / 2,
            center - width / 2,
            width,
            width
        );
    }

    // Accotements ou trottoirs

    drawSurface(
        78,
        urban ? "#999e97" : "#89936b"
    );

    drawSurface(
        72,
        urban ? "#c4c4b8" : "#aaa68c"
    );

    // Bordures de chaussee

    drawSurface(58, "#858983");

    // Asphalte

    drawSurface(52, "#555b60");

    // Detection de la surface asphaltée

    function onRoad(x, y, width = 52) {

        const half = width / 2;

        if (
            Math.abs(x - center) <= half &&
            Math.abs(y - center) <= half
        ) return true;

        for (const i of active) {

            if (
                i === 0 &&
                x >= center &&
                Math.abs(y - center) <= half
            ) return true;

            if (
                i === 1 &&
                x <= center &&
                Math.abs(y - center) <= half
            ) return true;

            if (
                i === 2 &&
                y >= center &&
                Math.abs(x - center) <= half
            ) return true;

            if (
                i === 3 &&
                y <= center &&
                Math.abs(x - center) <= half
            ) return true;
        }

        return false;
    }

    // Texture de l'asphalte

    for (let i = 0; i < 850; i++) {

        const x =
            roadsRandom(mask, i, 1) * 128;

        const y =
            roadsRandom(mask, i, 2) * 128;

        if (!onRoad(x, y, 50)) continue;

        const r =
            roadsRandom(mask, i, 3);

        ctx.fillStyle = r > 0.5
            ? "rgba(220,225,225,0.12)"
            : "rgba(15,20,25,0.16)";

        ctx.fillRect(
            x, y,
            0.6 + r * 1.3,
            0.6 + r
        );
    }

    // Joints des trottoirs

    if (urban) {

        ctx.strokeStyle =
            "rgba(65,70,65,0.20)";

        ctx.lineWidth = 0.8;

        for (const i of active) {

            for (let d = 32; d < 64; d += 9) {

                for (const side of [-1, 1]) {

                    ctx.beginPath();

                    if (i < 2) {

                        const x =
                            center +
                            (i === 0 ? d : -d);

                        ctx.moveTo(
                            x, center + side * 30
                        );

                        ctx.lineTo(
                            x, center + side * 36
                        );

                    } else {

                        const y =
                            center +
                            (i === 2 ? d : -d);

                        ctx.moveTo(
                            center + side * 30, y
                        );

                        ctx.lineTo(
                            center + side * 36, y
                        );
                    }

                    ctx.stroke();
                }
            }
        }
    }

    // Marquages centraux

    ctx.strokeStyle = "#e5e5db";
    ctx.lineWidth = 2;

    for (const i of active) {

        const end = endpoints[i];

        const dx = end[0] - center;
        const dy = end[1] - center;

        const start =
            active.length >= 3 ? 0.78 : 0.45;

        ctx.beginPath();

        ctx.moveTo(
            center + dx * start,
            center + dy * start
        );

        ctx.lineTo(
            center + dx * 0.96,
            center + dy * 0.96
        );

        ctx.stroke();
    }

    // Passages pietons aux carrefours

    if (urban && active.length >= 3) {

        ctx.fillStyle = "#e9e9df";

        for (const i of active) {

            for (let j = -20; j <= 20; j += 8) {

                if (i < 2) {

                    const x =
                        center +
                        (i === 0 ? 37 : -43);

                    ctx.fillRect(
                        x,
                        center + j,
                        6, 4
                    );

                } else {

                    const y =
                        center +
                        (i === 2 ? 37 : -43);

                    ctx.fillRect(
                        center + j,
                        y,
                        4, 6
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
// AFFICHAGE DES ROUTES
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

        image.setDisplaySize(64, 32);

        image.setDepth(
            graphics.depth + 0.02
        );

        entry = {
            image,
            key
        };

        roadsPool.set(id, entry);

    } else if (entry.key !== key) {

        entry.image.setTexture(key);

        entry.image.setDisplaySize(64, 32);

        entry.key = key;
    }

    return true;
}

// ==========================================
// REMPLACEMENT DU RENDU ORIGINAL
// ==========================================

const roadsOriginalDraw =
    drawSmartRoad;

drawSmartRoad = function(x, y) {

    if (roadsDraw(x, y)) return;

    return roadsOriginalDraw(x, y);
};

// ==========================================
// SYNCHRONISATION AVEC LA CARTE
// ==========================================

const roadsOriginalRender =
    renderWorld;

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

        setTimeout(
            initRealisticRoads, 250
        );

        return;
    }

    roadsScene = activeScene;

    roadsReady = true;

    renderWorld();

    console.log(
        "Papia City V0.7.8 : routes realistes actives"
    );
}

setTimeout(initRealisticRoads, 4000);
