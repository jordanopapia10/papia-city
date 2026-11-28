
// ==========================================
// PAPIA CITY V0.7.3 - IMPACT ENERGETIQUE
// ==========================================

const POWER_MAINTENANCE = {
    plant: 20,
    wind: 5,
    solar: 8,
    largePlant: 75
};

let powerImpactStats = {
    demand: 0,
    supplied: 0,
    coverage: 100,
    connected: 0,
    disconnected: 0,
    maintenance: 0,
    lostRevenue: 0,
    happinessPenalty: 0
};

// ==========================================
// CALCUL DES RESEAUX INDEPENDANTS
// ==========================================

function powerImpactCalculate() {

    const visited = new Set();
    const networks = [];
    const roadNetworks = new Map();

    let demand = 0;
    let supplied = 0;
    let connected = 0;
    let disconnected = 0;
    let maintenance = 0;
    let virtualProduction = 0;

    // Entretien des installations

    for (const type of Object.keys(GRID_TYPES)) {

        maintenance +=
            (energyState[type] || 0) *
            POWER_MAINTENANCE[type];

        virtualProduction +=
            gridUnplaced(type) *
            GRID_TYPES[type];
    }

    // Identifier chaque reseau routier

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            if (!hasRoad(x, y)) continue;

            const key = gridKey(x, y);

            if (visited.has(key)) continue;

            const network = {
                production: 0,
                demand: 0,
                roads: []
            };

            const queue = [{ x, y }];

            visited.add(key);

            for (let i = 0; i < queue.length; i++) {

                const p = queue[i];

                const roadKey =
                    gridKey(p.x, p.y);

                network.roads.push(p);

                roadNetworks.set(
                    roadKey, network
                );

                for (const n of gridNeighbors(
                    p.x, p.y
                )) {

                    const nextKey =
                        gridKey(n.x, n.y);

                    if (
                        hasRoad(n.x, n.y) &&
                        !visited.has(nextKey)
                    ) {

                        visited.add(nextKey);
                        queue.push(n);
                    }
                }
            }

            networks.push(network);
        }
    }

    // Affecter les centrales aux reseaux

    for (const plant of gridPlants) {

        const neighbors = gridNeighbors(
            plant.x, plant.y
        );

        for (const n of neighbors) {

            const network = roadNetworks.get(
                gridKey(n.x, n.y)
            );

            if (!network) continue;

            network.production +=
                GRID_TYPES[plant.type];

            break;
        }
    }

    // Calculer les besoins des batiments

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            const tile = world[x]?.[y];

            if (!tile || !tile.building) {
                continue;
            }

            const consumption =
                ENERGY_CONSUMPTION[
                    tile.building
                ] || 0;

            if (!consumption) continue;

            demand += consumption;

            const neighbors =
                gridNeighbors(x, y);

            const available = neighbors
                .map(n => roadNetworks.get(
                    gridKey(n.x, n.y)
                ))
                .filter(Boolean);

            available.sort(
                (a, b) =>
                    b.production -
                    a.production
            );

            const network = available[0];

            if (network) {

                network.demand += consumption;

                connected++;

            } else {

                disconnected++;
            }
        }
    }

    // Calcul de l'electricite distribuee

    let remainingDemand = 0;

    for (const network of networks) {

        const delivered = Math.min(
            network.production,
            network.demand
        );

        supplied += delivered;

        remainingDemand +=
            network.demand - delivered;
    }

    // Compatibilite avec les installations
    // virtuelles des anciennes versions

    supplied += Math.min(
        virtualProduction,
        remainingDemand
    );

    const coverage = demand === 0
        ? 100
        : Math.min(
            100,
            supplied / demand * 100
        );

    powerImpactStats = {

        ...powerImpactStats,

        demand,
        supplied,
        coverage,
        connected,
        disconnected,
        maintenance,

        happinessPenalty: Math.round(
            (1 - coverage / 100) * 30
        )
    };

    return powerImpactStats;
}

// ==========================================
// IMPACT SUR LA SIMULATION
// ==========================================

const powerOriginalSimulateDay = simulateDay;

simulateDay = function(...args) {

    const previousPopulation =
        state.population || 0;

    const stats = powerImpactCalculate();

    const factor = stats.coverage / 100;

    const result =
        powerOriginalSimulateDay.apply(
            this, args
        );

    // Perte de recettes fiscales
    // Maximum : 70 %

    const originalIncome =
        Number(state.income) || 0;

    const lostRevenue = Math.max(
        0,
        Math.round(
            originalIncome *
            (1 - factor) * 0.7
        )
    );

    state.money -=
        lostRevenue + stats.maintenance;

    if (typeof state.income === "number") {

        state.income = Math.max(
            0,
            originalIncome - lostRevenue
        );
    }

    if (typeof state.expenses === "number") {

        state.expenses += stats.maintenance;
    }

    // Ralentissement demographique

    const growth = Math.max(
        0,
        state.population -
        previousPopulation
    );

    if (growth > 0) {

        state.population =
            previousPopulation +
            Math.floor(growth * factor);
    }

    // Satisfaction des habitants

    if (typeof state.happiness === "number") {

        state.happiness = Math.max(
            0,
            state.happiness -
            stats.happinessPenalty
        );
    }

    powerImpactStats.lostRevenue =
        lostRevenue;

    return result;
};

// ==========================================
// INTERFACE
// ==========================================

const powerImpactStyle =
    document.createElement("style");

powerImpactStyle.textContent = `
.power-impact-card {
    background: #253646;
    border: 1px solid #405365;
    border-radius: 12px;
    padding: 14px;
    margin-bottom: 16px;
}

.power-impact-title {
    font-size: 14px;
    font-weight: bold;
    margin-bottom: 12px;
}

.power-impact-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
    border-bottom: 1px solid #ffffff0d;
    font-size: 12px;
}

.power-impact-row:last-child {
    border-bottom: none;
}

.power-impact-label {
    color: #a4b7c5;
}

.power-impact-warning {
    padding: 10px;
    margin-top: 12px;
    border-radius: 8px;
    background: #60383a;
    color: #ffd2cd;
    font-size: 12px;
}

.power-impact-good {
    padding: 10px;
    margin-top: 12px;
    border-radius: 8px;
    background: #245643;
    color: #b7efce;
    font-size: 12px;
}
`;

document.head.appendChild(
    powerImpactStyle
);

// ==========================================
// TABLEAU DE BORD
// ==========================================

const powerOriginalRefresh = energyRefresh;

energyRefresh = function() {

    powerOriginalRefresh();

    if (
        typeof world === "undefined" ||
        !world ||
        !world[0] ||
        !world[0][0]
    ) return;

    const stats = powerImpactCalculate();

    energyButton.classList.toggle(
        "deficit",
        stats.coverage < 99.9
    );

    if (!energyPanel.classList.contains(
        "open"
    )) return;

    const content = document.getElementById(
        "energy-content"
    );

    if (!content) return;

    const card =
        document.createElement("div");

    card.className = "power-impact-card";

    const coverageColor =
        stats.coverage >= 99.9
            ? "#52b788"
            : "#f08080";

    card.innerHTML = `

        <div class="power-impact-title">
            Impact sur la ville
        </div>

        <div class="power-impact-row">

            <span class="power-impact-label">
                Couverture reelle
            </span>

            <strong style="color:${coverageColor}">
                ${stats.coverage.toFixed(1)} %
            </strong>

        </div>

        <div class="power-impact-row">

            <span class="power-impact-label">
                Puissance distribuee
            </span>

            <strong>
                ${stats.supplied} /
                ${stats.demand} kW
            </strong>

        </div>

        <div class="power-impact-row">

            <span class="power-impact-label">
                Batiments relies aux routes
            </span>

            <strong>
                ${stats.connected}
            </strong>

        </div>

        <div class="power-impact-row">

            <span class="power-impact-label">
                Batiments isoles
            </span>

            <strong>
                ${stats.disconnected}
            </strong>

        </div>

        <div class="power-impact-row">

            <span class="power-impact-label">
                Entretien journalier
            </span>

            <strong>
                ${stats.maintenance} €
            </strong>

        </div>

        <div class="power-impact-row">

            <span class="power-impact-label">
                Recettes perdues / dernier jour
            </span>

            <strong style="color:#f08080">
                -${stats.lostRevenue} €
            </strong>

        </div>

        <div class="power-impact-row">

            <span class="power-impact-label">
                Impact satisfaction
            </span>

            <strong>
                -${stats.happinessPenalty} pts
            </strong>

        </div>

        <div class="${
            stats.coverage >= 99.9
                ? "power-impact-good"
                : "power-impact-warning"
        }">

            ${
                stats.coverage >= 99.9
                    ? "Reseau operationnel"
                    : "Distribution insuffisante : economie et croissance penalisees."
            }

        </div>

    `;

const oldCard = energyPanel.querySelector(
    ".power-impact-card"
);

if (oldCard) {
    oldCard.remove();
}

energyPanel.insertBefore(card, content);
};

setTimeout(energyRefresh, 2000);

console.log(
    "Papia City V0.7.3 : impact energetique actif"
);
