
// ==========================================
// PAPIA CITY V0.7.1 - ENERGIE
// ==========================================

const ENERGY_SAVE_KEY = "papia-city-world-v08-energy";

const ENERGY_CONSUMPTION = {
    house: 2,
    apartment: 12,
    shop: 5,
    office: 15,
    factory: 20,
    park: 1,
    school: 8,
    hospital: 25,
    police: 6,
    firestation: 6
};

const ENERGY_SOURCES = {
    plant: {
        name: "Petite centrale",
        icon: "🏭",
        production: 100,
        cost: 7500
    },
    wind: {
        name: "Eolienne",
        icon: "🌬️",
        production: 35,
        cost: 4000
    },
    solar: {
        name: "Parc solaire",
        icon: "☀️",
        production: 60,
        cost: 6000
    },
    largePlant: {
        name: "Grande centrale",
        icon: "⚡",
        production: 500,
        cost: 30000
    }
};

let energyState = {
    plant: 1,
    wind: 0,
    solar: 0,
    largePlant: 0
};

let energyStats = {
    production: 100,
    consumption: 0,
    balance: 100,
    coverage: 100
};

// ==========================================
// SAUVEGARDE
// ==========================================

function energyLoad() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(ENERGY_SAVE_KEY)
        );

        if (!saved) return;

        for (const key of Object.keys(ENERGY_SOURCES)) {
            if (
                Number.isInteger(saved[key]) &&
                saved[key] >= 0
            ) {
                energyState[key] = saved[key];
            }
        }
    } catch (error) {
        console.warn("Energy load", error);
    }
}

function energySave() {
    try {
        localStorage.setItem(
            ENERGY_SAVE_KEY,
            JSON.stringify(energyState)
        );
    } catch (error) {
        console.warn("Energy save", error);
    }
}

energyLoad();

// ==========================================
// CALCUL DE LA CONSOMMATION
// ==========================================

function energyCalculate() {

    let production = 0;
    let consumption = 0;

    for (const key of Object.keys(ENERGY_SOURCES)) {

        production +=
            energyState[key] *
            ENERGY_SOURCES[key].production;
    }

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {

            const tile = world[x]?.[y];

            if (!tile || !tile.building) {
                continue;
            }

            consumption +=
                ENERGY_CONSUMPTION[tile.building]
                || 0;
        }
    }

    energyStats = {
        production,
        consumption,
        balance: production - consumption,

        coverage: consumption === 0
            ? 100
            : Math.min(
                100,
                production / consumption * 100
            )
    };

    return energyStats;
}

// ==========================================
// ACHAT DE CAPACITE ELECTRIQUE
// ==========================================

function energyPurchase(type) {

    const source = ENERGY_SOURCES[type];

    if (!source) return;

    if (state.money < source.cost) {

        if (typeof notify === "function") {
            notify("Fonds insuffisants");
        } else {
            alert("Fonds insuffisants");
        }

        return;
    }

    state.money -= source.cost;

    energyState[type]++;

    energySave();

    if (typeof updateHUD === "function") {
        updateHUD();
    }

    if (typeof saveGame === "function") {
        saveGame();
    }

    energyRefresh();

    if (typeof notify === "function") {
        notify(source.name + " installee");
    }
}

// ==========================================
// STYLE DE L'INTERFACE
// ==========================================

const energyStyle =
    document.createElement("style");

energyStyle.textContent = `
#energy-button {
    background: #253646;
    border: 1px solid #405365;
    color: #f1f5f9;
    border-radius: 9px;
    padding: 8px 12px;
    font-size: 13px;
    cursor: pointer;
    white-space: nowrap;
}

#energy-button.deficit {
    background: #60383a;
    border-color: #b65d50;
    color: #ffd2cd;
}

#energy-panel {
    display: none;
    position: fixed;
    top: 75px;
    right: 16px;
    width: 340px;
    max-width: calc(100vw - 32px);
    max-height: calc(100dvh - 100px);
    overflow-y: auto;
    box-sizing: border-box;
    background: #192836;
    color: #f1f5f9;
    border: 1px solid #405365;
    border-radius: 16px;
    padding: 18px;
    z-index: 5000;
    box-shadow: 0 8px 30px #0005;
    font-family: system-ui, sans-serif;
}

#energy-panel.open {
    display: block;
}

.energy-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 17px;
    font-weight: bold;
    margin-bottom: 18px;
}

.energy-close {
    border: none;
    background: #344454;
    color: white;
    padding: 7px 11px;
    border-radius: 7px;
    cursor: pointer;
}

.energy-label {
    color: #9aafbf;
    font-size: 12px;
}

.energy-value {
    font-size: 23px;
    font-weight: bold;
    margin-top: 5px;
}

.energy-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 16px;
}

.energy-stat {
    background: #253646;
    border-radius: 10px;
    padding: 12px;
}

.energy-bar {
    height: 9px;
    background: #344454;
    border-radius: 8px;
    overflow: hidden;
    margin: 12px 0;
}

.energy-bar-fill {
    height: 100%;
    background: #52b788;
    transition: width 0.3s;
}

.energy-source {
    padding: 13px 0;
    border-bottom: 1px solid #344454;
}

.energy-source-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
}

.energy-buy {
    width: 100%;
    padding: 10px;
    margin-top: 10px;
    border-radius: 8px;
    border: 1px solid #52b788;
    background: #245643;
    color: #d1fae5;
    font-weight: bold;
    cursor: pointer;
}

.energy-buy:disabled {
    opacity: 0.4;
    cursor: default;
}

body.contemplation-mode #energy-panel {
    display: none !important;
}
`;

document.head.appendChild(energyStyle);

// ==========================================
// CREATION DE L'INTERFACE
// ==========================================

const energyButton =
    document.createElement("button");

energyButton.id = "energy-button";
energyButton.textContent = "⚡ Energie";

document.getElementById("hud")
    .appendChild(energyButton);

const energyPanel =
    document.createElement("div");

energyPanel.id = "energy-panel";

energyPanel.innerHTML = `
    <div class="energy-header">
        <span>⚡ Energie</span>
        <button class="energy-close">✕</button>
    </div>

    <div id="energy-content"></div>
`;

document.body.appendChild(energyPanel);

energyButton.onclick = () => {

    energyPanel.classList.toggle("open");

    energyRefresh();
};

energyPanel.querySelector(
    ".energy-close"
).onclick = () => {

    energyPanel.classList.remove("open");
};

energyPanel.addEventListener("click", event => {

    const button = event.target.closest(
        "[data-energy-buy]"
    );

    if (!button || button.disabled) return;

    energyPurchase(button.dataset.energyBuy);
});

// ==========================================
// ACTUALISATION DU TABLEAU DE BORD
// ==========================================

function energyRefresh() {

    if (
        typeof world === "undefined" ||
        !world ||
        !world[0] ||
        !world[0][0]
    ) return;

    const stats = energyCalculate();

    const deficit = stats.balance < 0;

    const color = deficit
        ? "#f08080"
        : "#52b788";

    energyButton.textContent =
        "⚡ " +
        stats.consumption +
        "/" +
        stats.production +
        " kW";

    energyButton.classList.toggle(
        "deficit", deficit
    );

    if (!energyPanel.classList.contains("open")) {
        return;
    }

    let sourcesHTML = "";

    for (const key of Object.keys(ENERGY_SOURCES)) {

        const source = ENERGY_SOURCES[key];

        const disabled =
            state.money < source.cost
                ? "disabled"
                : "";

        sourcesHTML += `
            <div class="energy-source">

                <div class="energy-source-top">
                    <strong>
                        ${source.icon} ${source.name}
                    </strong>
                    <span>×${energyState[key]}</span>
                </div>

                <div class="energy-label"
                     style="margin-top:6px">
                    Production : ${source.production} kW
                </div>

                <button class="energy-buy"
                    data-energy-buy="${key}"
                    ${disabled}>

                    Installer ·
                    ${source.cost.toLocaleString("fr-BE")} €

                </button>

            </div>
        `;
    }

    const usage = stats.production > 0
        ? Math.min(
            100,
            stats.consumption /
            stats.production * 100
        )
        : stats.consumption > 0 ? 100 : 0;

    document.getElementById(
        "energy-content"
    ).innerHTML = `

        <div class="energy-grid">

            <div class="energy-stat">
                <div class="energy-label">
                    Production
                </div>
                <div class="energy-value"
                     style="color:#52b788">
                    ${stats.production} kW
                </div>
            </div>

            <div class="energy-stat">
                <div class="energy-label">
                    Consommation
                </div>
                <div class="energy-value">
                    ${stats.consumption} kW
                </div>
            </div>

            <div class="energy-stat">
                <div class="energy-label">
                    Reserve
                </div>
                <div class="energy-value"
                     style="color:${color}">
                    ${stats.balance} kW
                </div>
            </div>

            <div class="energy-stat">
                <div class="energy-label">
                    Couverture
                </div>
                <div class="energy-value"
                     style="color:${color}">
                    ${Math.round(stats.coverage)} %
                </div>
            </div>

        </div>

        <div class="energy-label">
            Utilisation du reseau
        </div>

        <div class="energy-bar">
            <div class="energy-bar-fill"
                 style="width:${usage}%;
                        background:${color}">
            </div>
        </div>

        <div style="color:${color};
                    font-size:13px;
                    margin-bottom:20px">

            ${deficit
                ? "⚠️ Production insuffisante"
                : "✓ Capacite suffisante"}

        </div>

        <strong>Installations electriques</strong>

        ${sourcesHTML}

    `;
}

// ==========================================
// INITIALISATION
// ==========================================
setInterval(() => {
    energyRefresh();
}, 1000);

setTimeout(() => {
    energyRefresh();
}, 1500);

console.log(
    "Papia City V0.7.1 : energie active"
);
