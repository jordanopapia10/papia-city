
// ==========================================
// PAPIA CITY V0.7.6
// VEGETATION REALISTE OPTIMISEE
// ==========================================

let vegetationScene = null;
let vegetationReady = false;

const vegetationPool = new Map();

let vegetationUsed = new Set();

const VEGETATION_TYPES = {

    oak: {
        key: "tree-oak",
        path: "assets/nature/oak-01.png",
        height: 39
    },

    pine: {
        key: "tree-pine",
        path: "assets/nature/pine-01.png",
        height: 48
    },

    birch: {
        key: "tree-birch",
        path: "assets/nature/birch-01.png",
        height: 43
    },

    cherry: {
        key: "tree-cherry",
        path: "assets/nature/cherry-01.png",
        height: 36
    }

};

// ==========================================
// SELECTION DETERMINISTE
// ==========================================

function vegetationRandom(x, y, seed = 0) {

    const n = Math.sin(
        x * 127.1 +
        y * 311.7 +
        seed * 74.7
    ) * 43758.5453;

    return n - Math.floor(n);
}

function vegetationType(x, y) {

    const value =
        vegetationRandom(x, y, 15);

    if (value < 0.45) return "oak";

    if (value < 0.75) return "pine";

    if (value < 0.95) return "birch";

    return "cherry";
}

// ==========================================
// AFFICHAGE DES ARBRES
// ==========================================

function vegetationDraw(x, y, scale = 1) {

    if (!vegetationReady) return false;

    const type = vegetationType(x, y);

    const config = VEGETATION_TYPES[type];

    if (
        !vegetationScene.textures.exists(
            config.key
        )
    ) return false;

    const id =
        x + ":" + y + ":" + scale;

    vegetationUsed.add(id);

    const variation =
        0.85 +
        vegetationRandom(x, y, 28) * 0.3;

    const height =
        config.height *
        scale *
        variation;

    let entry = vegetationPool.get(id);

    if (!entry) {

        // Ombre naturelle

        const shadow =
            vegetationScene.add.ellipse(
                x + 5 * scale,
                y + 1,
                23 * scale,
                9 * scale,
                0x263b24,
                0.19
            );

        shadow.setDepth(
            graphics.depth + 0.05
        );

        // Sprite de l'arbre

        const image =
            vegetationScene.add.image(
                x,
                y + 4 * scale,
                config.key
            );

        image.setOrigin(0.5, 1);

        image.setScale(
            height / image.height
        );

        image.setDepth(
            graphics.depth + 0.1
        );

        entry = {
            image,
            shadow
        };

        vegetationPool.set(id, entry);
    }

    return true;
}

// ==========================================
// REMPLACEMENT DES ANCIENS ARBRES
// ==========================================

const vegetationOriginalTree = vTree;

vTree = function(
    x, y, scale = 1, variant = 0
) {

    if (
        vegetationDraw(x, y, scale)
    ) return;

    return vegetationOriginalTree(
        x, y, scale, variant
    );
};

// ==========================================
// SYNCHRONISATION AVEC LA CARTE
// ==========================================

const vegetationOriginalRender =
    renderWorld;

renderWorld = function(...args) {

    vegetationUsed = new Set();

    const result =
        vegetationOriginalRender.apply(
            this, args
        );

    // Supprimer uniquement les arbres
    // qui ne sont plus presents.

    if (vegetationReady) {

        for (const [id, entry]
            of vegetationPool) {

            if (
                !vegetationUsed.has(id)
            ) {

                entry.image.destroy();
                entry.shadow.destroy();

                vegetationPool.delete(id);
            }
        }

        // Trier les arbres et les batiments
        // graphiques selon leur position.

        const objects = [];

        for (const entry
            of vegetationPool.values()) {

            objects.push(entry.image);
        }

        if (
            typeof citySprites !==
            "undefined"
        ) {

            objects.push(...citySprites);
        }

        objects.sort(
            (a, b) => a.y - b.y
        );

        const count =
            Math.max(1, objects.length);

        objects.forEach((object, index) => {

            object.setDepth(
                graphics.depth +
                0.1 +
                index / count * 0.7
            );
        });
    }

    return result;
};

// ==========================================
// CHARGEMENT DES TEXTURES
// ==========================================

function initVegetation() {

    const scene =
        game.scene.getScenes(true)[0];

    if (
        !scene ||
        !graphics ||
        !world.length
    ) {

        setTimeout(
            initVegetation, 250
        );

        return;
    }

    if (scene.load.isLoading()) {

        setTimeout(
            initVegetation, 250
        );

        return;
    }

    vegetationScene = scene;

    for (const config
        of Object.values(VEGETATION_TYPES)) {

        scene.load.image(
            config.key,
            config.path
        );
    }

    scene.load.once("complete", () => {

        vegetationReady = true;

        renderWorld();

        console.log(
            "Papia City V0.7.6 : vegetation active"
        );
    });

    scene.load.start();
}

setTimeout(initVegetation, 3000);
