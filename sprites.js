
// ==========================================
// PAPIA CITY V0.7.4.2 - MOTEUR DE SPRITES
// ==========================================

let spriteScene = null;
let spriteReady = false;
let citySprites = [];

const SPRITE_CONFIG = {

    house: {
        key: "house-01",
        path: "assets/buildings/house-01.png",
        width: 62,
        offsetX: 0,
        offsetY: 30
    },

    shop: {
        key: "shop-01",
        path: "assets/buildings/shop-01.png",
        width: 66,
        offsetX: 0,
        offsetY: 30
    },

    factory: {
        key: "factory-01",
        path: "assets/buildings/factory-01.png",
        width: 70,
        offsetX: 0,
        offsetY: 30
    },

    apartment: {
        key: "apartment-01",
        path: "assets/buildings/apartment-01.png",
        width: 48,
        offsetX: 0,
        offsetY: 30
    }

};

// ==========================================
// CHARGEMENT DES IMAGES
// ==========================================

function initCitySprites() {

    const scene = game.scene.getScenes(true)[0];

    if (!scene || !graphics) {

        setTimeout(initCitySprites, 250);
        return;
    }

    spriteScene = scene;

    for (const config of Object.values(SPRITE_CONFIG)) {

        scene.load.image(
            config.key,
            config.path
        );
    }

    scene.load.once("complete", () => {

        spriteReady = true;

        renderWorld();

        console.log(
            "Papia City : sprites charges"
        );
    });

    scene.load.start();
}

// ==========================================
// AFFICHAGE DES BATIMENTS
// ==========================================

function drawCitySprite(type, x, y) {

    const config = SPRITE_CONFIG[type];

    if (
        !spriteReady ||
        !config ||
        !spriteScene.textures.exists(config.key)
    ) {
        return false;
    }

    const sprite = spriteScene.add.image(

        x + config.offsetX,
        y + config.offsetY,

        config.key
    );

    sprite.setOrigin(0.5, 1);

    sprite.setScale(
        config.width / sprite.width
    );

    sprite.setDepth(
        graphics.depth + 0.1
    );

    citySprites.push(sprite);

    return true;
}

// ==========================================
// NETTOYAGE
// ==========================================

function clearCitySprites() {

    for (const sprite of citySprites) {

        sprite.destroy();
    }

    citySprites = [];
}

// ==========================================
// INTEGRATION AU MOTEUR EXISTANT
// ==========================================

const spriteOriginalDrawBuilding =
    drawBuilding;

drawBuilding = function(type, x, y, ...args) {

    if (drawCitySprite(type, x, y)) {

        return;
    }

    return spriteOriginalDrawBuilding.call(
        this, type, x, y, ...args
    );
};

const spriteOriginalRenderWorld =
    renderWorld;

renderWorld = function(...args) {

    clearCitySprites();

    return spriteOriginalRenderWorld.apply(
        this, args
    );
};

// ==========================================
// INITIALISATION
// ==========================================

setTimeout(initCitySprites, 1800);
