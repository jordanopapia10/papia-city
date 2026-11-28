
// ==========================================
// PAPIA CITY V0.4 - MENU DE CONSTRUCTION
// ==========================================

const CONSTRUCTION_CATEGORIES = [
    {
        id: "residential",
        name: "Habitat",
        icon: "🏠"
    },
    {
        id: "economy",
        name: "Économie",
        icon: "💼"
    },
    {
        id: "services",
        name: "Services",
        icon: "🏛️"
    },
    {
        id: "network",
        name: "Réseaux",
        icon: "⚡"
    },
    {
        id: "leisure",
        name: "Loisirs",
        icon: "🌳"
    }
];

let constructionCategory = "residential";
let constructionSignature = "";

const constructionStyle =
    document.createElement("style");

constructionStyle.textContent = `
#toolbar {
    display: none !important;
}

#construction-menu {
    flex-shrink: 0;
    background: #14212d;
    border-top: 1px solid #405365;
    color: #f1f5f9;
    padding: 8px 12px;
    z-index: 25;
    user-select: none;
    box-sizing: border-box;
    width: 100%;
}

#construction-menu button {
    font-family: inherit;
    cursor: pointer;
    color: #f1f5f9;
    -webkit-tap-highlight-color: transparent;
}

#construction-items {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding: 4px 0 10px;
    touch-action: pan-x;
}

.construction-item {
    min-width: 115px;
    min-height: 85px;
    background: #253646;
    border: 1px solid #405365;
    border-radius: 12px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    flex-shrink: 0;
}

.construction-item.active {
    background: #245c48;
    border-color: #52b788;
    box-shadow: inset 0 0 0 1px #52b788;
}

.construction-icon {
    font-size: 25px;
}

.construction-name {
    font-size: 12px;
    font-weight: bold;
    text-align: center;
}

.construction-price {
    font-size: 11px;
    color: #a7efc7;
}

.construction-item.locked {
    background: #202b35;
    opacity: 0.65;
}

.construction-lock {
    color: #fbbf24;
    font-size: 10px;
}

.construction-unaffordable {
    color: #f87171;
}

#construction-navigation {
    display: flex;
    align-items: stretch;
    gap: 6px;
    overflow-x: auto;
    touch-action: pan-x;
}

.construction-category,
.construction-action {
    background: #253646;
    border: 1px solid #344454;
    border-radius: 9px;
    padding: 8px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 65px;
    flex: 1;
    white-space: nowrap;
}

.construction-category.active,
.construction-action.active {
    background: #245c48;
    border-color: #52b788;
}

.construction-category span,
.construction-action span {
    font-size: 20px;
}

.construction-category small,
.construction-action small {
    font-size: 10px;
}

.construction-action.danger.active {
    background: #633638;
    border-color: #f87171;
}

#construction-status {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: #9cabb9;
    font-size: 11px;
    padding: 4px 2px 6px;
}

@media(max-width: 650px) {
    #construction-menu {
        padding: 5px 7px;
    }

    .construction-item {
        min-width: 95px;
        min-height: 72px;
        padding: 6px;
    }

    .construction-category,
    .construction-action {
        min-width: 49px;
        padding: 6px;
    }

    .construction-category small,
    .construction-action small {
        font-size: 9px;
    }
}
`;

document.head.appendChild(constructionStyle);

// ==========================================
// CREATION DE L'INTERFACE
// ==========================================

const constructionMenu =
    document.createElement("div");

constructionMenu.id = "construction-menu";

constructionMenu.innerHTML = `
    <div id="construction-status">
        <span id="construction-current">
            Mode sélection
        </span>

        <span id="construction-progress"></span>
    </div>

    <div id="construction-items"></div>

    <div id="construction-navigation"></div>
`;

const oldToolbar =
    document.getElementById("toolbar");

oldToolbar.insertAdjacentElement(
    "afterend",
    constructionMenu
);

// ==========================================
// OUTILS ET PROGRESSION
// ==========================================

function constructionPopulation() {
    return Math.max(
        state.population || 0,
        state.peakPopulation || 0
    );
}

function isBuildingUnlocked(type) {
    const b = CITY_BUILDINGS[type];

    return !b.unlock ||
        constructionPopulation() >= b.unlock;
}

function chooseConstructionTool(type) {
    if (CITY_BUILDINGS[type]) {
        const b = CITY_BUILDINGS[type];

        if (!isBuildingUnlocked(type)) {
            notify(
                "Disponible à partir de " +
                b.unlock + " habitants",
                true
            );
            return;
        }

        if (state.money < b.cost) {
            notify(
                "Budget municipal insuffisant",
                true
            );
            return;
        }
    }

    selectedTool = type;

    closeBuildingPanel();

    renderConstructionMenu(true);
}

// ==========================================
// AFFICHAGE DES BATIMENTS
// ==========================================

function renderConstructionMenu(force = false) {

    const population = constructionPopulation();

    const signature = [
        constructionCategory,
        selectedTool,
        population,
        ...Object.values(CITY_BUILDINGS)
            .map(b => state.money >= b.cost)
    ].join("|");

    if (!force &&
        signature === constructionSignature) {
        return;
    }

    constructionSignature = signature;

    const items = document.getElementById(
        "construction-items"
    );

    const navigation = document.getElementById(
        "construction-navigation"
    );

    const previousScroll = items.scrollLeft;
    const previousNavScroll = navigation.scrollLeft;

    const buildings = Object.entries(
        CITY_BUILDINGS
    ).filter(([type, b]) =>
        b.category === constructionCategory
    );

    items.innerHTML = buildings.map(([type, b]) => {

        const unlocked = isBuildingUnlocked(type);
        const affordable = state.money >= b.cost;

        return `
            <button
                class="construction-item
                    ${selectedTool === type
                        ? "active" : ""}
                    ${!unlocked ? "locked" : ""}"
                data-build="${type}">

                <span class="construction-icon">
                    ${b.icon}
                </span>

                <span class="construction-name">
                    ${b.name}
                </span>

                <span class="construction-price
                    ${!affordable
                        ? "construction-unaffordable"
                        : ""}">
                    ${euros(b.cost)}
                </span>

                ${!unlocked ? `
                    <span class="construction-lock">
                        🔒 ${b.unlock} habitants
                    </span>
                ` : ""}

            </button>
        `;

    }).join("");

    navigation.innerHTML = `
        <button class="construction-action
            ${selectedTool === "select"
                ? "active" : ""}"
            data-action="select">

            <span>👆</span>
            <small>Sélection</small>
        </button>

        ${CONSTRUCTION_CATEGORIES.map(c => `
            <button class="construction-category
                ${constructionCategory === c.id
                    ? "active" : ""}"
                data-category="${c.id}">

                <span>${c.icon}</span>
                <small>${c.name}</small>

            </button>
        `).join("")}

        <button class="construction-action danger
            ${selectedTool === "bulldoze"
                ? "active" : ""}"
            data-action="bulldoze">

            <span>🚜</span>
            <small>Démolir</small>

        </button>
    `;

    items.querySelectorAll("[data-build]")
        .forEach(button => {

            button.onclick = () => {
                chooseConstructionTool(
                    button.dataset.build
                );
            };

        });

    navigation.querySelectorAll("[data-category]")
        .forEach(button => {

            button.onclick = () => {
                constructionCategory =
                    button.dataset.category;

                selectedTool = "select";

                closeBuildingPanel();
                renderConstructionMenu(true);

                items.scrollLeft = 0;
            };

        });

    navigation.querySelectorAll("[data-action]")
        .forEach(button => {

            button.onclick = () => {
                chooseConstructionTool(
                    button.dataset.action
                );
            };

        });

    let toolName = "Mode sélection";

    if (selectedTool === "bulldoze") {
        toolName = "Mode démolition";
    }

    if (CITY_BUILDINGS[selectedTool]) {
        toolName = "Construction : " +
            CITY_BUILDINGS[selectedTool].name;
    }

    document.getElementById(
        "construction-current"
    ).textContent = toolName;

    const unlockedCount = Object.keys(
        CITY_BUILDINGS
    ).filter(isBuildingUnlocked).length;

    document.getElementById(
        "construction-progress"
    ).textContent =
        unlockedCount + "/" +
        Object.keys(CITY_BUILDINGS).length +
        " bâtiments débloqués";

    items.scrollLeft = previousScroll;
    navigation.scrollLeft = previousNavScroll;
}

// ==========================================
// ACTUALISATION AUTOMATIQUE
// ==========================================

renderConstructionMenu(true);

setInterval(() => {
    renderConstructionMenu();
}, 1000);

window.dispatchEvent(new Event("resize"));
