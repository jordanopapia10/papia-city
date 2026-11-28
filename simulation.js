
const SAVE_KEY = "papia-city-world-v08";
const DAY_DURATION = 5000;

let state = {
    money: 50000,
    population: 0,
    jobs: 0,
    day: 1,
    happiness: 70,
    income: 0,
    expenses: 0,
    lastUpdate: Date.now()
};

// Recensement des bâtiments

function countBuildings() {
    const counts = {
        road: 0,
        house: 0,
        shop: 0,
        factory: 0,
        park: 0
    };

    for (const column of world) {
        for (const tile of column) {
            if (tile.building &&
                counts[tile.building] !== undefined) {
                counts[tile.building]++;
            }
        }
    }

    return counts;
}

// Simulation économique et démographique

function simulateDay() {
    const buildings = countBuildings();

    const housing = buildings.house * 5;

    state.jobs =
        buildings.shop * 4 +
        buildings.factory * 12;

    // Bonheur des habitants

    const unemployment = Math.max(
        0,
        Math.floor(state.population * 0.6) - state.jobs
    );

    state.happiness = Math.max(0, Math.min(100,
        70 +
        buildings.park * 4 -
        buildings.factory * 2 -
        unemployment
    ));

    // Evolution de la population

    const attractiveness = Math.min(
        housing,
        5 + Math.floor(state.jobs / 0.6)
    );

    if (
        state.population < attractiveness &&
        state.happiness >= 40
    ) {
        state.population += Math.min(
            2,
            attractiveness - state.population
        );
    }

    if (state.population > housing) {
        state.population = housing;
    }

    if (
        state.happiness < 35 &&
        state.population > 0
    ) {
        state.population--;
    }

    // Activité économique

    const workers = Math.min(
        state.jobs,
        Math.floor(state.population * 0.6)
    );

    const activity = state.jobs > 0
        ? workers / state.jobs
        : 0;

    // Recettes fiscales

    state.income =
        state.population * 8 +
        Math.floor(buildings.shop * 35 * activity) +
        Math.floor(buildings.factory * 90 * activity);

    // Dépenses municipales

    state.expenses =
        buildings.road * 2 +
        buildings.house * 3 +
        buildings.shop * 5 +
        buildings.factory * 10 +
        buildings.park * 8;

    // Budget municipal

    state.money += state.income - state.expenses;

    state.day++;
    state.lastUpdate = Date.now();
}

// Mise à jour de l'interface

function updateHUD() {
    const buildings = countBuildings();

    state.jobs =
        buildings.shop * 4 +
        buildings.factory * 12;

    state.population = Math.min(
        state.population,
        buildings.house * 5
    );

    document.getElementById("money").textContent =
        Math.floor(state.money).toLocaleString("fr-BE") + " €";

    document.getElementById("population").textContent =
        state.population;

    document.getElementById("jobs").textContent =
        state.jobs;

    document.getElementById("date").textContent =
        "Jour " + state.day;
}

// Sauvegarde locale

function saveGame() {
    try {
        localStorage.setItem(
            SAVE_KEY,
            JSON.stringify({
                state: state,
                world: world
            })
        );
    } catch (error) {
        console.warn("Sauvegarde impossible", error);
    }
}

// Chargement et progression hors ligne

function loadGame() {
    try {
        const saved = localStorage.getItem(SAVE_KEY);

        if (!saved) return;

        const data = JSON.parse(saved);

        if (
            !Array.isArray(data.world) ||
            data.world.length !== SIZE ||
            !data.world.every(column =>
                Array.isArray(column) &&
                column.length === SIZE
            ) ||
            !data.state
        ) {
            return;
        }

        state = {
            ...state,
            ...data.state
        };

        world = data.world;

        const elapsed = Math.max(
            0,
            Date.now() - state.lastUpdate
        );

        // Une journée hors ligne par minute.
        // Maximum 120 journées par absence.

        const missedDays = Math.min(
            120,
            Math.floor(elapsed / 60000)
        );

        const previousMoney = state.money;
        const previousPopulation = state.population;

        for (let i = 0; i < missedDays; i++) {
            simulateDay();
        }

        state.lastUpdate = Date.now();

        if (missedDays > 0) {
            const profit = state.money - previousMoney;
            const growth =
                state.population - previousPopulation;

            setTimeout(() => {
                alert(
                    "Bienvenue dans votre ville !\n\n" +
                    missedDays + " jours se sont écoulés.\n" +
                    "Evolution du budget : " +
                    profit.toLocaleString("fr-BE") + " €\n" +
                    "Evolution de la population : " +
                    growth + " habitants."
                );
            }, 500);
        }

        saveGame();

    } catch (error) {
        console.warn("Chargement impossible", error);
    }
}

window.addEventListener("pagehide", () => {
    if (typeof world !== "undefined" && world.length) {
        saveGame();
    }
});

// ==========================================
// PAPIA CITY V0.2 - ACCESSIBILITE ROUTIERE
// ==========================================

function hasRoadAccess(x, y) {
    return hasRoad(x + 1, y) ||
           hasRoad(x - 1, y) ||
           hasRoad(x, y + 1) ||
           hasRoad(x, y - 1);
}

function countActiveBuildings() {
    const counts = {
        road: 0,
        house: 0,
        shop: 0,
        factory: 0,
        park: 0
    };

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            const type = world[x][y].building;

            if (!type) continue;

            if (type === "road" || hasRoadAccess(x, y)) {
                counts[type]++;
            }
        }
    }

    return counts;
}

simulateDay = function() {
    const active = countActiveBuildings();
    const total = countBuildings();

    const housing = active.house * 5;

    state.jobs =
        active.shop * 4 +
        active.factory * 12;

    const unemployment = Math.max(
        0,
        Math.floor(state.population * 0.6) - state.jobs
    );

    state.happiness = Math.max(0, Math.min(100,
        70 +
        active.park * 4 -
        active.factory * 2 -
        unemployment
    ));

    const attractiveness = Math.min(
        housing,
        5 + Math.floor(state.jobs / 0.6)
    );

    if (
        state.population < attractiveness &&
        state.happiness >= 40
    ) {
        state.population += Math.min(
            2,
            attractiveness - state.population
        );
    }

    state.population = Math.min(
        state.population,
        housing
    );

    if (
        state.happiness < 35 &&
        state.population > 0
    ) {
        state.population--;
    }

    const workers = Math.min(
        state.jobs,
        Math.floor(state.population * 0.6)
    );

    const activity = state.jobs > 0
        ? workers / state.jobs
        : 0;

    state.income =
        state.population * 8 +
        Math.floor(active.shop * 35 * activity) +
        Math.floor(active.factory * 90 * activity);

    state.expenses =
        total.road * 2 +
        total.house * 3 +
        total.shop * 5 +
        total.factory * 10 +
        total.park * 8;

    state.money += state.income - state.expenses;
    state.day++;
    state.lastUpdate = Date.now();
};

updateHUD = function() {
    const active = countActiveBuildings();

    state.jobs =
        active.shop * 4 +
        active.factory * 12;

    state.population = Math.min(
        state.population,
        active.house * 5
    );

    document.getElementById("money").textContent =
        Math.floor(state.money)
            .toLocaleString("fr-BE") + " €";

    document.getElementById("population").textContent =
        state.population;

    document.getElementById("jobs").textContent =
        state.jobs;

    document.getElementById("date").textContent =
        "Jour " + state.day;
};
