
// ==========================================
// PAPIA CITY V0.4 - DEVELOPPEMENT URBAIN
// ==========================================

const CITY_BUILDINGS = {
    road: {
        name: "Route",
        icon: "🛣️",
        category: "network",
        cost: 100,
        maintenance: 2
    },
    house: {
        name: "Maison individuelle",
        icon: "🏠",
        category: "residential",
        cost: 1500,
        maintenance: 3,
        housing: 5
    },
    apartment: {
        name: "Immeuble résidentiel",
        icon: "🏢",
        category: "residential",
        cost: 8000,
        maintenance: 18,
        housing: 30,
        unlock: 25
    },
    shop: {
        name: "Commerce de proximité",
        icon: "🏪",
        category: "economy",
        cost: 2500,
        maintenance: 5,
        jobs: 4,
        revenue: 35,
        sector: "commercial"
    },
    supermarket: {
        name: "Supermarché",
        icon: "🛒",
        category: "economy",
        cost: 12000,
        maintenance: 25,
        jobs: 20,
        revenue: 180,
        sector: "commercial",
        unlock: 50
    },
    office: {
        name: "Immeuble de bureaux",
        icon: "🏢",
        category: "economy",
        cost: 15000,
        maintenance: 30,
        jobs: 40,
        revenue: 320,
        sector: "commercial",
        unlock: 100
    },
    factory: {
        name: "Usine industrielle",
        icon: "🏭",
        category: "economy",
        cost: 5000,
        maintenance: 10,
        jobs: 12,
        revenue: 90,
        sector: "industrial",
        happiness: -2
    },
    school: {
        name: "École",
        icon: "🏫",
        category: "services",
        cost: 10000,
        maintenance: 60,
        jobs: 8,
        happiness: 6,
        unlock: 50
    },
    clinic: {
        name: "Clinique",
        icon: "🏥",
        category: "services",
        cost: 15000,
        maintenance: 80,
        jobs: 12,
        happiness: 8,
        unlock: 100
    },
    police: {
        name: "Commissariat",
        icon: "🚓",
        category: "services",
        cost: 8000,
        maintenance: 45,
        jobs: 6,
        happiness: 5,
        unlock: 75
    },
    power: {
        name: "Centrale électrique",
        icon: "⚡",
        category: "network",
        cost: 20000,
        maintenance: 100,
        jobs: 15,
        happiness: -3,
        unlock: 150
    },
    park: {
        name: "Parc municipal",
        icon: "🌳",
        category: "leisure",
        cost: 500,
        maintenance: 8,
        happiness: 4
    }
};

// Compatibilité avec les anciens systèmes

for (const [type, b] of Object.entries(CITY_BUILDINGS)) {
    BUILDINGS[type] = {
        name: b.name,
        cost: b.cost
    };

    DETAILS[type] = {
        name: b.name,
        icon: b.icon,
        maintenance: b.maintenance,
        capacity: b.housing
            ? b.housing + " habitants"
            : b.jobs
                ? b.jobs + " emplois"
                : b.happiness
                    ? "+" + b.happiness + " bonheur"
                    : "Infrastructure",
        revenue: b.housing
            ? b.housing * 8
            : b.revenue || 0
    };
}

// ==========================================
// RECENSEMENT DES BATIMENTS
// ==========================================

function census(activeOnly = false) {
    const counts = {};

    for (const type of Object.keys(CITY_BUILDINGS)) {
        counts[type] = 0;
    }

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            const type = world[x][y].building;

            if (!type || !(type in counts)) continue;

            if (
                !activeOnly ||
                type === "road" ||
                hasRoadAccess(x, y)
            ) {
                counts[type]++;
            }
        }
    }

    return counts;
}

countBuildings = function() {
    return census(false);
};

countActiveBuildings = function() {
    return census(true);
};

// ==========================================
// NOUVELLE ECONOMIE
// ==========================================

cityStats = function() {
    initMunicipality();

    const active = census(true);
    const total = census(false);

    let housing = 0;
    let jobs = 0;
    let expenses = 0;
    let happinessEffect = 0;
    let commercialBase = 0;
    let industrialBase = 0;

    for (const [type, b] of Object.entries(CITY_BUILDINGS)) {
        const n = active[type];

        housing += n * (b.housing || 0);
        jobs += n * (b.jobs || 0);

        expenses += total[type] * b.maintenance;

        happinessEffect += n * (b.happiness || 0);

        if (b.sector === "commercial") {
            commercialBase += n * b.revenue;
        }

        if (b.sector === "industrial") {
            industrialBase += n * b.revenue;
        }
    }

    const workforce = Math.floor(
        state.population * 0.6
    );

    const workers = Math.min(workforce, jobs);

    const unemployment = workforce
        ? (workforce - workers) / workforce * 100
        : 0;

    const activity = jobs ? workers / jobs : 0;

    const taxes = state.taxes;

    const residentialIncome = Math.floor(
        state.population * 8 *
        taxes.residential / 10
    );

    const commercialIncome = Math.floor(
        commercialBase * activity *
        taxes.commercial / 10
    );

    const industrialIncome = Math.floor(
        industrialBase * activity *
        taxes.industrial / 10
    );

    const income =
        residentialIncome +
        commercialIncome +
        industrialIncome;

    const happiness = clampCity(
        70 +
        happinessEffect -
        unemployment * 0.4 -
        (taxes.residential - 10) * 2
    );

    const attractiveness = clampCity(
        happiness -
        (taxes.residential - 10) * 1.5
    );

    return {
        housing,
        jobs,
        workers,
        workforce,
        unemployment,
        residentialIncome,
        commercialIncome,
        industrialIncome,
        income,
        expenses,
        balance: income - expenses,
        happiness,
        attractiveness,

        residentialDemand: clampCity(
            30 + attractiveness * 0.5 +
            (housing
                ? state.population / housing * 30
                : 30) -
            unemployment * 0.5
        ),

        commercialDemand: clampCity(
            35 + state.population * 0.7 -
            (active.shop +
             active.supermarket * 5 +
             active.office * 10) * 12 -
            (taxes.commercial - 10) * 4
        ),

        industrialDemand: clampCity(
            35 + unemployment * 0.8 -
            active.factory * 10 -
            (taxes.industrial - 10) * 4
        )
    };
};

// ==========================================
// PROGRESSION DE LA VILLE
// ==========================================

function cityLevel() {
    const p = state.population;

    if (p >= 10000) return "Métropole";
    if (p >= 2000) return "Grande ville";
    if (p >= 500) return "Petite ville";
    if (p >= 100) return "Bourg";

    return "Village";
}

const levelBadge = document.createElement("span");

levelBadge.style.cssText = `
    font-size: 11px;
    color: #b6c8d6;
    display: block;
    margin-top: 5px;
    letter-spacing: 1px;
`;

document.querySelector(".brand")
    .appendChild(levelBadge);

updateHUD = function() {
    const stats = cityStats();

    state.jobs = stats.jobs;

    state.population = Math.min(
        state.population,
        stats.housing
    );

    state.peakPopulation = Math.max(
        state.peakPopulation || 0,
        state.population
    );

    document.getElementById("money").textContent =
        euros(state.money);

    document.getElementById("population").textContent =
        state.population;

    document.getElementById("jobs").textContent =
        state.jobs;

    document.getElementById("date").textContent =
        "Jour " + state.day;

    levelBadge.textContent = cityLevel();
};

// ==========================================
// GRAPHIQUES DES NOUVEAUX BATIMENTS
// ==========================================

const legacyDrawBuilding = drawBuilding;

function buildingWindows(x, y, height, floors) {
    const spacing = height / (floors + 1);

    for (let i = 1; i <= floors; i++) {
        const wy = y - height + i * spacing;

        graphics.fillStyle(0x446b80);
        graphics.fillRect(x - 15, wy, 8, 6);
        graphics.fillRect(x + 7, wy, 8, 6);

        graphics.fillStyle(0x9bd2e0);
        graphics.fillRect(x - 14, wy + 1, 3, 4);
        graphics.fillRect(x + 8, wy + 1, 3, 4);
    }
}

drawBuilding = function(type, x, y) {

    if (type === "apartment") {
        block(x, y + 4, 23, 12, 72,
            0xd4d8dc, 0xd8d0c3, 0xaaa79f);

        buildingWindows(x, y + 8, 72, 5);

        block(x, y - 64, 10, 5, 6,
            0x9ca6ad, 0x7d8992, 0x67747d);

        return;
    }

    if (type === "office") {
        block(x, y + 3, 24, 12, 90,
            0xc3d3df, 0x6593ac, 0x3e708e);

        buildingWindows(x, y + 6, 90, 7);

        return;
    }

    if (type === "supermarket") {
        block(x, y + 3, 28, 14, 25,
            0xd6d9db, 0xd7d5c9, 0xb3b6b5);

        graphics.fillStyle(0x286f9b);
        graphics.fillRect(x - 22, y - 5, 44, 7);

        graphics.fillStyle(0x76b8ce);
        graphics.fillRect(x - 17, y + 5, 34, 12);

        return;
    }

    if (type === "school") {
        block(x, y + 5, 27, 13, 36,
            0xc5c9cd, 0xc49b70, 0xa57951);

        buildingWindows(x, y + 6, 36, 2);

        graphics.fillStyle(0x344c61);
        graphics.fillRect(x - 5, y + 10, 10, 14);

        return;
    }

    if (type === "clinic") {
        block(x, y + 4, 26, 13, 46,
            0xf2f4f4, 0xe2e8eb, 0xb5c4cc);

        buildingWindows(x, y + 6, 46, 3);

        graphics.fillStyle(0xc84141);
        graphics.fillRect(x - 3, y - 46, 6, 18);
        graphics.fillRect(x - 9, y - 40, 18, 6);

        return;
    }

    if (type === "police") {
        block(x, y + 4, 25, 12, 33,
            0xb9c7d4, 0x849aaf, 0x5d748b);

        buildingWindows(x, y + 5, 33, 2);

        graphics.fillStyle(0x3569be);
        graphics.fillRect(x - 15, y - 5, 30, 5);

        return;
    }

    if (type === "power") {
        block(x, y + 4, 27, 13, 32,
            0xabb3b9, 0x929ca3, 0x6d777e);

        block(x - 10, y - 15, 6, 3, 45,
            0xc5c8ca, 0x9da2a6, 0x747c82);

        block(x + 10, y - 10, 6, 3, 35,
            0xc5c8ca, 0x9da2a6, 0x747c82);

        return;
    }

    legacyDrawBuilding(type, x, y);
};

// ==========================================
// DEBLOCAGE DES BATIMENTS
// ==========================================

const legacyInteract = interact;

interact = function(x, y) {
    const b = CITY_BUILDINGS[selectedTool];

    if (b && b.unlock) {
        const population = Math.max(
            state.population,
            state.peakPopulation || 0
        );

        if (population < b.unlock) {
            notify(
                "Disponible à partir de " +
                b.unlock + " habitants",
                true
            );
            return;
        }
    }

    legacyInteract(x, y);
};

if (graphics && world.length) {
    renderWorld();
    updateHUD();
}
