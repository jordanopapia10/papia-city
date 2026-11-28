
// ==========================================
// PAPIA CITY V0.3 - GESTION MUNICIPALE
// ==========================================

function initMunicipality() {
    state.taxes ??= {
        residential: 10,
        commercial: 10,
        industrial: 10
    };

    state.history ??= [];
}

function clampCity(value, min = 0, max = 100) {
    return Math.max(min, Math.min(max, value));
}

// Calcul des indicateurs municipaux

function cityStats() {
    initMunicipality();

    const active = countActiveBuildings();
    const total = countBuildings();

    const housing = active.house * 5;
    const jobs = active.shop * 4 + active.factory * 12;

    const workforce = Math.floor(
        state.population * 0.6
    );

    const workers = Math.min(jobs, workforce);

    const unemployment = workforce > 0
        ? (workforce - workers) / workforce * 100
        : 0;

    const activity = jobs > 0
        ? workers / jobs
        : 0;

    const taxes = state.taxes;

    const residentialIncome = Math.floor(
        state.population * 8 *
        taxes.residential / 10
    );

    const commercialIncome = Math.floor(
        active.shop * 35 * activity *
        taxes.commercial / 10
    );

    const industrialIncome = Math.floor(
        active.factory * 90 * activity *
        taxes.industrial / 10
    );

    const income =
        residentialIncome +
        commercialIncome +
        industrialIncome;

    const expenses =
        total.road * 2 +
        total.house * 3 +
        total.shop * 5 +
        total.factory * 10 +
        total.park * 8;

    const happiness = clampCity(
        70 +
        active.park * 4 -
        active.factory * 2 -
        unemployment * 0.4 -
        (taxes.residential - 10) * 2
    );

    const attractiveness = clampCity(
        happiness -
        (taxes.residential - 10) * 1.5
    );

    const residentialDemand = clampCity(
        30 +
        attractiveness * 0.5 +
        (housing > 0
            ? state.population / housing * 30
            : 30) -
        unemployment * 0.5
    );

    const commercialDemand = clampCity(
        35 +
        state.population * 0.7 -
        active.shop * 12 -
        (taxes.commercial - 10) * 4
    );

    const industrialDemand = clampCity(
        35 +
        unemployment * 0.8 -
        active.factory * 10 -
        (taxes.industrial - 10) * 4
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
        residentialDemand,
        commercialDemand,
        industrialDemand
    };
}

// Nouveau moteur économique

simulateDay = function() {
    initMunicipality();

    let stats = cityStats();

    const capacity = Math.min(
        stats.housing,
        5 + Math.floor(stats.jobs / 0.6)
    );

    if (
        state.population < capacity &&
        stats.attractiveness >= 40
    ) {
        const growth =
            stats.attractiveness >= 75 ? 2 : 1;

        state.population += Math.min(
            growth,
            capacity - state.population
        );
    }

    state.population = Math.min(
        state.population,
        stats.housing
    );

    if (
        stats.happiness < 35 &&
        state.population > 0
    ) {
        state.population--;
    }

    stats = cityStats();

    state.jobs = stats.jobs;
    state.happiness = stats.happiness;
    state.income = stats.income;
    state.expenses = stats.expenses;

    state.money += stats.balance;
    state.day++;
    state.lastUpdate = Date.now();

    state.history.push({
        day: state.day,
        money: state.money,
        population: state.population,
        balance: stats.balance
    });

    if (state.history.length > 60) {
        state.history.shift();
    }
};

// Interface municipale

const cityStyle = document.createElement("style");

cityStyle.textContent = `
#city-open {
    background: #245c48;
    border: 1px solid #52b788;
    color: #d7fbe8;
    border-radius: 9px;
    padding: 10px 15px;
    font-weight: bold;
    cursor: pointer;
}

#city-overlay {
    position: fixed;
    inset: 0;
    z-index: 100;
    background: #071018b8;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
}

#city-overlay[hidden] {
    display: none;
}

#city-window {
    background: #14212d;
    border: 1px solid #405365;
    border-radius: 18px;
    width: 900px;
    max-width: 100%;
    max-height: 90dvh;
    overflow-y: auto;
    color: #f1f5f9;
    box-shadow: 0 20px 70px #0007;
    touch-action: pan-y;
}

.city-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px;
    border-bottom: 1px solid #344454;
}

.city-header h2 {
    margin: 0 0 5px;
    font-size: 23px;
}

.city-muted {
    color: #9cabb9;
    font-size: 12px;
}

.city-tabs {
    display: flex;
    gap: 8px;
    padding: 12px 20px;
    border-bottom: 1px solid #344454;
    overflow-x: auto;
}

.city-tabs button {
    background: #253646;
    border: 1px solid #344454;
    border-radius: 8px;
    padding: 10px 16px;
    color: white;
    cursor: pointer;
    white-space: nowrap;
}

.city-tabs button.active {
    background: #245c48;
    border-color: #52b788;
}

#city-content {
    padding: 20px;
}

.city-grid {
    display: grid;
    grid-template-columns:
        repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px;
    margin-bottom: 20px;
}

.city-card {
    background: #1d2d3b;
    border: 1px solid #344454;
    border-radius: 12px;
    padding: 16px;
}

.city-card strong {
    display: block;
    margin-top: 8px;
    font-size: 24px;
}

.city-section {
    background: #1d2d3b;
    border: 1px solid #344454;
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 16px;
}

.city-section h3 {
    margin: 0 0 16px;
    font-size: 16px;
}

.city-line {
    display: flex;
    justify-content: space-between;
    gap: 15px;
    padding: 10px 0;
    border-bottom: 1px solid #344454;
    font-size: 14px;
}

.city-positive {
    color: #52b788;
}

.city-negative {
    color: #f87171;
}

.city-meter {
    height: 8px;
    background: #344454;
    border-radius: 10px;
    overflow: hidden;
    margin: 8px 0 16px;
}

.city-meter div {
    height: 100%;
    border-radius: 10px;
    background: #52b788;
}

.city-tax {
    padding: 16px 0;
    border-bottom: 1px solid #344454;
}

.city-tax input {
    width: 100%;
    margin: 18px 0 8px;
    accent-color: #52b788;
}

.city-tax label {
    display: flex;
    justify-content: space-between;
    font-weight: bold;
}

.city-chart {
    width: 100%;
    height: auto;
}

.city-close {
    background: #344454;
    border: 0;
    color: white;
    border-radius: 8px;
    padding: 10px 14px;
    cursor: pointer;
}

@media(max-width: 600px) {
    .city-grid {
        grid-template-columns: repeat(2, 1fr);
    }

    .city-card strong {
        font-size: 19px;
    }

    #city-content {
        padding: 12px;
    }

    .city-tabs {
        padding: 10px;
    }
}
`;

document.head.appendChild(cityStyle);

const cityButton = document.createElement("button");

cityButton.id = "city-open";
cityButton.textContent = "🏛️ Mairie";

document.getElementById("hud")
    .appendChild(cityButton);

const cityOverlay = document.createElement("div");

cityOverlay.id = "city-overlay";
cityOverlay.hidden = true;

cityOverlay.innerHTML = `
    <div id="city-window">

        <div class="city-header">
            <div>
                <h2>🏛️ Hôtel de ville</h2>
                <span class="city-muted">
                    Administration de Papia City
                </span>
            </div>

            <button class="city-close">✕</button>
        </div>

        <div class="city-tabs">
            <button data-tab="overview">
                Vue générale
            </button>
            <button data-tab="finance">
                Finances
            </button>
            <button data-tab="taxes">
                Fiscalité
            </button>
            <button data-tab="population">
                Population
            </button>
        </div>

        <div id="city-content"></div>

    </div>
`;

document.body.appendChild(cityOverlay);

let cityTab = "overview";
let editingTaxes = false;

function cityCard(label, value, color = "") {
    return `
        <div class="city-card">
            <span class="city-muted">${label}</span>
            <strong class="${color}">
                ${value}
            </strong>
        </div>
    `;
}

function cityLine(label, value, color = "") {
    return `
        <div class="city-line">
            <span>${label}</span>
            <b class="${color}">${value}</b>
        </div>
    `;
}

function cityMeter(label, value) {
    value = Math.round(clampCity(value));

    return `
        <div class="city-line">
            <span>${label}</span>
            <b>${value} %</b>
        </div>
        <div class="city-meter">
            <div style="width:${value}%"></div>
        </div>
    `;
}

function signedMoney(value) {
    return (value >= 0 ? "+" : "") + euros(value);
}

// Graphique historique

function financeChart() {
    const history = state.history;

    if (history.length < 2) {
        return `
            <p class="city-muted">
                Historique en cours de collecte...
            </p>
        `;
    }

    const values = history.map(h => h.money);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(1, max - min);

    const points = values.map((value, i) => {
        const x =
            15 + i / (values.length - 1) * 570;

        const y =
            140 - (value - min) / range * 115;

        return x + "," + y;
    }).join(" ");

    return `
        <svg class="city-chart"
             viewBox="0 0 600 175">

            <line x1="15" y1="140"
                  x2="585" y2="140"
                  stroke="#405365"/>

            <line x1="15" y1="80"
                  x2="585" y2="80"
                  stroke="#405365"
                  stroke-dasharray="4 5"/>

            <polyline
                points="${points}"
                fill="none"
                stroke="#52b788"
                stroke-width="3"
                stroke-linejoin="round"/>

            <text x="15" y="165"
                  fill="#9cabb9" font-size="12">
                Jour ${history[0].day}
            </text>

            <text x="585" y="165"
                  text-anchor="end"
                  fill="#9cabb9" font-size="12">
                Jour ${state.day}
            </text>

        </svg>

        ${cityLine("Minimum", euros(min))}
        ${cityLine("Maximum", euros(max))}
    `;
}

// Affichage du tableau de bord

function renderMunicipality() {
    if (cityOverlay.hidden || editingTaxes) return;

    const s = cityStats();
    const content = document.getElementById(
        "city-content"
    );

    const balanceColor = s.balance >= 0
        ? "city-positive"
        : "city-negative";

    document.querySelectorAll(".city-tabs button")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.tab === cityTab
            );
        });

    if (cityTab === "overview") {

        content.innerHTML = `
            <div class="city-grid">
                ${cityCard(
                    "Trésorerie",
                    euros(state.money)
                )}
                ${cityCard(
                    "Solde journalier",
                    signedMoney(s.balance),
                    balanceColor
                )}
                ${cityCard(
                    "Population",
                    state.population + " / " + s.housing
                )}
                ${cityCard(
                    "Chômage",
                    s.unemployment.toFixed(1) + " %"
                )}
            </div>

            <div class="city-section">
                <h3>Qualité de vie</h3>

                ${cityMeter(
                    "Satisfaction",
                    s.happiness
                )}

                ${cityMeter(
                    "Attractivité",
                    s.attractiveness
                )}
            </div>

            <div class="city-section">
                <h3>Demande de développement</h3>

                ${cityMeter(
                    "🏠 Logements",
                    s.residentialDemand
                )}

                ${cityMeter(
                    "🏪 Commerces",
                    s.commercialDemand
                )}

                ${cityMeter(
                    "🏭 Industries",
                    s.industrialDemand
                )}
            </div>
        `;
    }

    if (cityTab === "finance") {

        content.innerHTML = `
            <div class="city-grid">
                ${cityCard(
                    "Recettes / jour",
                    euros(s.income),
                    "city-positive"
                )}
                ${cityCard(
                    "Dépenses / jour",
                    euros(s.expenses),
                    "city-negative"
                )}
                ${cityCard(
                    "Solde / jour",
                    signedMoney(s.balance),
                    balanceColor
                )}
            </div>

            <div class="city-section">
                <h3>Recettes fiscales</h3>

                ${cityLine(
                    "Impôts résidentiels",
                    euros(s.residentialIncome)
                )}

                ${cityLine(
                    "Impôts commerciaux",
                    euros(s.commercialIncome)
                )}

                ${cityLine(
                    "Impôts industriels",
                    euros(s.industrialIncome)
                )}
            </div>

            <div class="city-section">
                <h3>Evolution de la trésorerie</h3>
                ${financeChart()}
            </div>
        `;
    }

    if (cityTab === "population") {

        content.innerHTML = `
            <div class="city-grid">
                ${cityCard(
                    "Habitants",
                    state.population
                )}
                ${cityCard(
                    "Capacité résidentielle",
                    s.housing
                )}
                ${cityCard(
                    "Emplois",
                    s.jobs
                )}
                ${cityCard(
                    "Travailleurs",
                    s.workers
                )}
            </div>

            <div class="city-section">
                <h3>Marché du travail</h3>

                ${cityLine(
                    "Population active",
                    s.workforce
                )}

                ${cityLine(
                    "Travailleurs occupés",
                    s.workers
                )}

                ${cityLine(
                    "Demandeurs d'emploi",
                    s.workforce - s.workers
                )}

                ${cityLine(
                    "Postes vacants",
                    s.jobs - s.workers
                )}

                ${cityMeter(
                    "Taux de chômage",
                    s.unemployment
                )}
            </div>
        `;
    }

    if (cityTab === "taxes") {

        const taxes = state.taxes;

        const categories = [
            ["residential", "🏠 Fiscalité résidentielle"],
            ["commercial", "🏪 Fiscalité commerciale"],
            ["industrial", "🏭 Fiscalité industrielle"]
        ];

        content.innerHTML = `
            <div class="city-section">
                <h3>Politique fiscale municipale</h3>

                <p class="city-muted">
                    Ajustez les taux d'imposition.
                    Le taux de référence est de 10 %.
                </p>

                ${categories.map(([key, label]) => `
                    <div class="city-tax">
                        <label>
                            ${label}
                            <span id="tax-${key}">
                                ${taxes[key]} %
                            </span>
                        </label>

                        <input type="range"
                               min="0"
                               max="25"
                               step="1"
                               value="${taxes[key]}"
                               data-tax="${key}">
                    </div>
                `).join("")}
            </div>

            <div class="city-grid">
                ${cityCard(
                    "Recettes estimées / jour",
                    euros(s.income),
                    "city-positive"
                )}
                ${cityCard(
                    "Solde estimé / jour",
                    signedMoney(s.balance),
                    balanceColor
                )}
                ${cityCard(
                    "Attractivité",
                    Math.round(s.attractiveness) + " %"
                )}
            </div>

            <div class="city-section">
                <p class="city-muted">
                    Une fiscalité résidentielle élevée
                    réduit la satisfaction et
                    l'attractivité de la ville.
                    Les taxes professionnelles
                    influencent les indicateurs
                    de demande économique.
                </p>
            </div>
        `;

        content.querySelectorAll("input[data-tax]")
            .forEach(input => {

                input.addEventListener("input", () => {
                    editingTaxes = true;

                    const key = input.dataset.tax;

                    state.taxes[key] =
                        Number(input.value);

                    document.getElementById(
                        "tax-" + key
                    ).textContent =
                        input.value + " %";
                });

                input.addEventListener("change", () => {
                    editingTaxes = false;
                    saveGame();
                    renderMunicipality();
                });

                input.addEventListener(
                    "pointercancel", () => {
                        editingTaxes = false;
                        saveGame();
                    }
                );
            });
    }
}

// Navigation municipale

cityButton.onclick = () => {
    if (!world.length) return;

    initMunicipality();
    closeBuildingPanel();

    cityOverlay.hidden = false;
    renderMunicipality();
};

cityOverlay.querySelector(".city-close")
    .onclick = () => {
        editingTaxes = false;
        cityOverlay.hidden = true;
        saveGame();
    };

cityOverlay.querySelectorAll("[data-tab]")
    .forEach(button => {
        button.onclick = () => {
            editingTaxes = false;
            cityTab = button.dataset.tab;
            renderMunicipality();
        };
    });

setInterval(() => {
    if (!cityOverlay.hidden &&
        cityTab !== "taxes") {
        renderMunicipality();
    }
}, 2000);
