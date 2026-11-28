
// ==========================================
// PAPIA CITY V0.7.7
// RIVIERE NATURELLE OPTIMISEE
// ==========================================

let riverScene = null;
let riverReady = false;
let riverLayer = null;
let riverSignature = "";

const riverObjects = [];

const RIVER_VARIANTS = 6;

// ==========================================
// GENERATION DETERMINISTE
// ==========================================

function riverRandom(x, y, seed = 0) {

    const n = Math.sin(
        x * 127.1 +
        y * 311.7 +
        seed * 74.7
    ) * 43758.5453;

    return n - Math.floor(n);
}

// ==========================================
// DETECTION DE L'EAU
// ==========================================

function riverIsWater(x, y) {

    if (
        x < 0 || y < 0 ||
        x >= SIZE || y >= SIZE
    ) return false;

    const tile = world[x][y];

    return (
        tile.terrain === "water" ||
        tile.terrain === "river"
    );
}

// ==========================================
// DETECTION DES BERGES
// ==========================================

function riverBankMask(x, y) {

    let mask = 0;

    if (!riverIsWater(x, y - 1)) mask |= 1;
    if (!riverIsWater(x + 1, y)) mask |= 2;
    if (!riverIsWater(x, y + 1)) mask |= 4;
    if (!riverIsWater(x - 1, y)) mask |= 8;

    return mask;
}

// ==========================================
// TEXTURES AQUATIQUES
// ==========================================

function riverCreateTexture(mask, variant) {

    const key =
        "river-water-" + mask + "-" + variant;

    if (riverScene.textures.exists(key)) {
        return key;
    }

    const texture =
        riverScene.textures.createCanvas(
            key, 128, 64
        );

    const ctx = texture.getContext();

    const corners = [
        [64, 0],
        [128, 32],
        [64, 64],
        [0, 32]
    ];

    ctx.clearRect(0, 0, 128, 64);

    ctx.save();

    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.lineTo(128, 32);
    ctx.lineTo(64, 64);
    ctx.lineTo(0, 32);
    ctx.closePath();
    ctx.clip();

    // Eau profonde

    ctx.fillStyle = "#326e80";
    ctx.fillRect(0, 0, 128, 64);

    // Nuances naturelles

    for (let i = 0; i < 35; i++) {

        const x =
            riverRandom(variant, i, 1) * 128;

        const y =
            riverRandom(variant, i, 2) * 64;

        const r =
            8 + riverRandom(variant, i, 3) * 20;

        const gradient =
            ctx.createRadialGradient(
                x, y, 0,
                x, y, r
            );

        gradient.addColorStop(
            0, "rgba(91,175,177,0.12)"
        );

        gradient.addColorStop(
            1, "rgba(91,175,177,0)"
        );

        ctx.fillStyle = gradient;

        ctx.fillRect(
            x - r, y - r,
            r * 2, r * 2
        );
    }

    // Petites ondulations

    for (let i = 0; i < 20; i++) {

        const x =
            riverRandom(variant, i, 10) * 128;

        const y =
            riverRandom(variant, i, 11) * 64;

        const length =
            5 + riverRandom(variant, i, 12) * 15;

        ctx.strokeStyle =
            "rgba(190,230,225,0.13)";

        ctx.lineWidth = 0.8;

        ctx.beginPath();
        ctx.moveTo(x, y);

        ctx.quadraticCurveTo(
            x + length / 2,
            y - 1.5,
            x + length,
            y
        );

        ctx.stroke();
    }

    // Berges et eau peu profonde

    for (let edge = 0; edge < 4; edge++) {

        if (!(mask & (1 << edge))) continue;

        const a = corners[edge];
        const b = corners[(edge + 1) % 4];

        const mx = (a[0] + b[0]) / 2;
        const my = (a[1] + b[1]) / 2;

        const dx = (64 - mx) * 0.65;
        const dy = (32 - my) * 0.65;

        const gradient =
            ctx.createLinearGradient(
                mx, my,
                mx + dx, my + dy
            );

        gradient.addColorStop(
            0, "#819b6d"
        );

        gradient.addColorStop(
            0.20, "#659d8e"
        );

        gradient.addColorStop(
            0.55, "rgba(76,157,160,0.65)"
        );

        gradient.addColorStop(
            1, "rgba(76,157,160,0)"
        );

        ctx.fillStyle = gradient;

        ctx.beginPath();

        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);

        ctx.lineTo(
            b[0] + dx,
            b[1] + dy
        );

        ctx.lineTo(
            a[0] + dx,
            a[1] + dy
        );

        ctx.closePath();
        ctx.fill();

        // Bordure vegetale irreguliere

        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);

        for (let i = 16; i >= 0; i--) {

            const t = i / 16;

            const px =
                a[0] + (b[0] - a[0]) * t;

            const py =
                a[1] + (b[1] - a[1]) * t;

            const irregularity =
                0.08 +
                riverRandom(
                    variant, i, edge + 30
                ) * 0.17;

            ctx.lineTo(
                px + dx * irregularity,
                py + dy * irregularity
            );
        }

        ctx.closePath();

        ctx.fillStyle = "#718e4c";
        ctx.fill();

        // Rochers

        for (let i = 0; i < 5; i++) {

            const t =
                riverRandom(
                    variant, i, edge + 40
                );

            const px =
                a[0] + (b[0] - a[0]) * t
                + dx * 0.16;

            const py =
                a[1] + (b[1] - a[1]) * t
                + dy * 0.16;

            const r =
                1.5 +
                riverRandom(
                    variant, i, edge + 50
                ) * 2.5;

            ctx.fillStyle =
                "rgba(25,45,38,0.25)";

            ctx.beginPath();

            ctx.ellipse(
                px + 1, py + 1,
                r + 1, r * 0.6,
                0, 0, Math.PI * 2
            );

            ctx.fill();

            ctx.fillStyle = "#92988a";

            ctx.beginPath();

            ctx.ellipse(
                px, py,
                r, r * 0.65,
                0, 0, Math.PI * 2
            );

            ctx.fill();

            ctx.fillStyle = "#bec2ad";

            ctx.beginPath();

            ctx.ellipse(
                px - 0.7, py - 0.7,
                r * 0.6, r * 0.35,
                0, 0, Math.PI * 2
            );

            ctx.fill();
        }

        // Roseaux

        for (let i = 0; i < 7; i++) {

            const t =
                riverRandom(
                    variant, i, edge + 60
                );

            const px =
                a[0] + (b[0] - a[0]) * t
                + dx * 0.10;

            const py =
                a[1] + (b[1] - a[1]) * t
                + dy * 0.10;

            const h =
                4 + riverRandom(
                    variant, i, edge + 70
                ) * 6;

            ctx.strokeStyle = "#536d38";
            ctx.lineWidth = 1.1;

            ctx.beginPath();

            ctx.moveTo(px, py);
            ctx.lineTo(px - 2, py - h);

            ctx.moveTo(px, py);
            ctx.lineTo(px + 1, py - h - 2);

            ctx.moveTo(px, py);
            ctx.lineTo(px + 3, py - h + 1);

            ctx.stroke();
        }
    }

    ctx.restore();

    texture.refresh();

    return key;
}

// ==========================================
// CONSTRUCTION DE LA RIVIERE
// ==========================================

function riverBuild() {

    if (!riverReady) return;

    const signature = world.map(column =>
        column.map(tile =>
            tile.terrain + ":" +
            (tile.building || "")
        ).join(",")
    ).join("|");

    if (signature === riverSignature) return;

    for (const object of riverObjects) {
        object.destroy();
    }

    riverObjects.length = 0;

    for (let x = 0; x < SIZE; x++) {

        for (let y = 0; y < SIZE; y++) {

            if (!riverIsWater(x, y)) continue;

            if (world[x][y].building) continue;

            const p = iso(x, y);

            const mask =
                riverBankMask(x, y);

            const variant = Math.floor(
                riverRandom(x, y, 80) *
                RIVER_VARIANTS
            );

            const key =
                riverCreateTexture(
                    mask, variant
                );

            const image =
                riverScene.add.image(
                    p.x,
                    p.y + 16,
                    key
                );

            image.setDisplaySize(64, 32);

            riverLayer.add(image);

            riverObjects.push(image);
        }
    }

    riverSignature = signature;
}

// ==========================================
// REFLETS ANIMES
// ==========================================

const riverOriginalWaterAnimation =
    natureDrawWater;

natureDrawWater = function() {

    if (!riverReady) {

        return riverOriginalWaterAnimation();
    }

    const g = natureGraphics;

    for (let i = 0; i < natureWater.length; i++) {

        // Limiter le nombre de reflets

        if (i % 3 !== 0) continue;

        const water = natureWater[i];

        const phase =
            natureTime * 0.7 + water.phase;

        const alpha =
            0.05 +
            (Math.sin(phase) + 1) * 0.08;

        const offset =
            Math.sin(phase * 0.5) * 6;

        g.lineStyle(
            0.8,
            0xc5eee5,
            alpha
        );

        g.lineBetween(
            water.x - 7 + offset,
            water.y - 2,

            water.x + 7 + offset,
            water.y - 2
        );

        g.lineStyle(
            0.6,
            0xe0f4ee,
            alpha * 0.6
        );

        g.lineBetween(
            water.x - 4 - offset,
            water.y + 4,

            water.x + 4 - offset,
            water.y + 4
        );
    }
};

// ==========================================
// INTEGRATION AU MOTEUR
// ==========================================

const riverOriginalRender = renderWorld;

renderWorld = function(...args) {

    const result =
        riverOriginalRender.apply(
            this, args
        );

    if (riverReady) {
        riverBuild();
    }

    return result;
};

// ==========================================
// INITIALISATION
// ==========================================

function initRiver() {

    if (riverReady) return;

    const scene =
        game.scene.getScenes(true)[0];

    if (
        !scene ||
        !graphics ||
        !world.length
    ) {

        setTimeout(initRiver, 250);
        return;
    }

    riverScene = scene;

    riverLayer =
        scene.add.container(0, 0);

    // Au-dessus du sol original,
    // sous les sprites et les animations.

    riverLayer.setDepth(
        graphics.depth + 0.01
    );

    riverReady = true;

    riverBuild();

    console.log(
        "Papia City V0.7.7 : riviere naturelle active"
    );
}

setTimeout(initRiver, 3500);
