
// ==========================================
// PAPIA CITY V0.2.2
// ==========================================

const DETAILS = {
    road: {
        icon: "🛣️",
        name: "Route",
        maintenance: 2,
        capacity: "Infrastructure routière",
        revenue: 0
    },
    house: {
        icon: "🏠",
        name: "Maison individuelle",
        maintenance: 3,
        capacity: "5 habitants",
        revenue: 40
    },
    shop: {
        icon: "🏪",
        name: "Commerce de proximité",
        maintenance: 5,
        capacity: "4 emplois",
        revenue: 35
    },
    factory: {
        icon: "🏭",
        name: "Usine industrielle",
        maintenance: 10,
        capacity: "12 emplois",
        revenue: 90
    },
    park: {
        icon: "🌳",
        name: "Parc municipal",
        maintenance: 8,
        capacity: "+4 points de bonheur",
        revenue: 0
    }
};

let inspectedTile = null;
let notificationTimer;

// Format monétaire

function euros(value) {
    return Math.floor(value)
        .toLocaleString("fr-BE") + " €";
}

// Interface supplémentaire

const upgradeStyle = document.createElement("style");

upgradeStyle.textContent = `
#building-panel {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 290px;
    max-width: calc(100% - 32px);
    max-height: calc(100% - 32px);
    overflow-y: auto;
    background: #1b2836;
    border: 1px solid #405365;
    border-radius: 16px;
    padding: 18px;
    z-index: 20;
    box-shadow: 0 8px 30px #0005;
    color: #f1f5f9;
    touch-action: pan-y;
}

#building-panel[hidden] {
    display: none;
}

.pc-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 14px;
}

.pc-panel-header strong {
    font-size: 17px;
}

.pc-close {
    border: none;
    background: #344454;
    color: white;
    border-radius: 8px;
    padding: 8px 12px;
    cursor: pointer;
}

.pc-detail {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 12px 0;
    border-bottom: 1px solid #344454;
}

.pc-detail span {
    font-size: 12px;
    color: #9cabb9;
}

.pc-detail b {
    font-size: 15px;
}

.pc-status {
    padding: 10px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: bold;
}

.pc-active {
    background: #214c3b;
    color: #a7efc7;
}

.pc-inactive {
    background: #513b21;
    color: #ffce81;
}

.pc-demolish {
    width: 100%;
    padding: 12px;
    margin-top: 16px;
    border: 1px solid #9c5555;
    background: #482b30;
    color: #ffb4b4;
    border-radius: 10px;
    cursor: pointer;
    font-weight: bold;
}

#pc-notification {
    position: absolute;
    top: 16px;
    left: 50%;
    transform: translateX(-50%);
    padding: 12px 20px;
    background: #1b2836;
    border: 1px solid #52b788;
    color: white;
    border-radius: 12px;
    z-index: 30;
    max-width: 90%;
    text-align: center;
    pointer-events: none;
    box-shadow: 0 5px 20px #0004;
}

#toolbar button small {
    display: block;
    margin-top: 5px;
    color: #a6b9c9;
    font-size: 11px;
}
`;

document.head.appendChild(upgradeStyle);

const panel = document.createElement("aside");

panel.id = "building-panel";
panel.hidden = true;

document.getElementById("game-container")
    .appendChild(panel);

const notification = document.createElement("div");

notification.id = "pc-notification";
notification.hidden = true;

document.getElementById("game-container")
    .appendChild(notification);

// Notifications

function notify(message, warning = false) {
    notification.textContent = message;
    notification.style.borderColor =
        warning ? "#f59e0b" : "#52b788";

    notification.hidden = false;

    clearTimeout(notificationTimer);

    notificationTimer = setTimeout(() => {
        notification.hidden = true;
    }, 2500);
}

// Fermer une fiche

function closeBuildingPanel() {
    panel.hidden = true;
    inspectedTile = null;
}

// Démolition avec remboursement

function demolishBuilding(x, y) {
    const tile = world[x][y];

    if (tile.building) {
        const refund = Math.floor(
            BUILDINGS[tile.building].cost * 0.25
        );

        state.money += refund;
        tile.building = null;

        notify("Démolition : +" + euros(refund));

    } else if (tile.terrain === "forest") {
        tile.terrain = "grass";
        notify("Terrain défriché");
    } else {
        return;
    }

    closeBuildingPanel();
    renderWorld();
    updateHUD();
    saveGame();
}

// Fiche détaillée

function showBuildingPanel(x, y) {
    const tile = world[x][y];

    if (!tile.building) {
        closeBuildingPanel();
        return;
    }

    inspectedTile = { x, y };

    const type = tile.building;
    const info = DETAILS[type];
    const cost = BUILDINGS[type].cost;

    const active =
        type === "road" || hasRoadAccess(x, y);

    panel.innerHTML = `
        <div class="pc-panel-header">
            <strong>${info.icon} ${info.name}</strong>
            <button class="pc-close">✕</button>
        </div>

        <div class="pc-status ${
            active ? "pc-active" : "pc-inactive"
        }">
            ${
                active
                    ? "✓ Bâtiment opérationnel"
                    : "⚠ Absence d'accès routier"
            }
        </div>

        <div class="pc-detail">
            <span>Parcelle</span>
            <b>${x + 1} / ${y + 1}</b>
        </div>

        <div class="pc-detail">
            <span>Valeur de construction</span>
            <b>${euros(cost)}</b>
        </div>

        <div class="pc-detail">
            <span>Capacité maximale</span>
            <b>${info.capacity}</b>
        </div>

        <div class="pc-detail">
            <span>Entretien journalier</span>
            <b>${euros(info.maintenance)}</b>
        </div>

        <div class="pc-detail">
            <span>Recettes fiscales maximales / jour</span>
            <b>${euros(active ? info.revenue : 0)}</b>
        </div>

        <button class="pc-demolish">
            Démolir · +${euros(cost * 0.25)}
        </button>
    `;

    panel.querySelector(".pc-close").onclick =
        closeBuildingPanel;

    panel.querySelector(".pc-demolish").onclick =
        () => {
            if (confirm("Démolir ce bâtiment ?")) {
                demolishBuilding(x, y);
            }
        };

    panel.hidden = false;
}

// Routes sans coupures

drawSmartRoad = function(x, y) {
    const p = iso(x, y);
    const cx = p.x;
    const cy = p.y + 16;

    const directions = [
        { active: hasRoad(x + 1, y), dx: 16, dy: 8 },
        { active: hasRoad(x - 1, y), dx: -16, dy: -8 },
        { active: hasRoad(x, y + 1), dx: -16, dy: 8 },
        { active: hasRoad(x, y - 1), dx: 16, dy: -8 }
    ];

    const connections = directions.filter(d => d.active);

    if (connections.length === 0) {
        connections.push(directions[0], directions[1]);
    }

    // Pas de nouveau fond de parcelle :
    // évite de recouvrir les routes voisines.

    graphics.lineStyle(16, 0xb9bdb7, 1);

    for (const d of connections) {
        graphics.lineBetween(
            cx, cy,
            cx + d.dx * 1.08,
            cy + d.dy * 1.08
        );
    }

    graphics.fillStyle(0xb9bdb7, 1);
    graphics.fillCircle(cx, cy, 8);

    graphics.lineStyle(12, 0x505a62, 1);

    for (const d of connections) {
        graphics.lineBetween(
            cx, cy,
            cx + d.dx * 1.08,
            cy + d.dy * 1.08
        );
    }

    graphics.fillStyle(0x505a62, 1);
    graphics.fillCircle(cx, cy, 6);

    graphics.lineStyle(1.3, 0xf0e5b5, 1);

    for (const d of connections) {
        graphics.lineBetween(
            cx + d.dx * 0.35,
            cy + d.dy * 0.35,
            cx + d.dx * 0.75,
            cy + d.dy * 0.75
        );
    }
};

// Dessiner les routes avant les bâtiments

renderWorld = function() {
    if (!graphics) return;

    graphics.clear();

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            const p = iso(x, y);
            const tile = world[x][y];

            let color = (x + y) % 2 === 0
                ? 0x83a96b : 0x7fa466;

            if (tile.terrain === "water") {
                color = (x + y) % 2 === 0
                    ? 0x589bb7 : 0x5494af;
            }

            if (tile.terrain === "forest") {
                color = 0x6e995a;
            }

            diamond(
                p.x, p.y, color,
                tile.terrain === "water"
                    ? 0x579ab5 : 0x71965b
            );
        }
    }

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            if (hasRoad(x, y)) {
                drawSmartRoad(x, y);
            }
        }
    }

    for (let depth = 0; depth < SIZE * 2 - 1; depth++) {
        for (let x = 0; x < SIZE; x++) {
            const y = depth - x;

            if (y < 0 || y >= SIZE) continue;

            const tile = world[x][y];
            const p = iso(x, y);

            if (tile.building === "road") continue;

            if (tile.building) {
                drawBuilding(tile.building, p.x, p.y);
            } else if (tile.terrain === "forest") {
                tree(p.x, p.y + 16, 0.85);
            }
        }
    }

    // Alertes d'accessibilité

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            const tile = world[x][y];

            if (!tile.building ||
                tile.building === "road" ||
                hasRoadAccess(x, y)) continue;

            const p = iso(x, y);
            const ax = p.x;
            const ay = p.y - 42;

            graphics.fillStyle(0xf59e0b, 1);
            graphics.fillCircle(ax, ay, 9);

            graphics.lineStyle(1.5, 0xffffff, 1);
            graphics.strokeCircle(ax, ay, 9);

            graphics.fillStyle(0xffffff, 1);
            graphics.fillRect(ax - 1.5, ay - 5, 3, 6);
            graphics.fillCircle(ax, ay + 4, 1.5);
        }
    }
};

// Nouvelle gestion des interactions

interact = function(x, y) {
    if (x < 0 || y < 0 ||
        x >= SIZE || y >= SIZE) return;

    const tile = world[x][y];

    if (selectedTool === "select") {
        showBuildingPanel(x, y);
        return;
    }

    closeBuildingPanel();

    if (selectedTool === "bulldoze") {
        demolishBuilding(x, y);
        return;
    }

    const building = BUILDINGS[selectedTool];

    if (!building) return;

    if (tile.terrain === "water") {
        notify("Construction impossible sur l'eau", true);
        return;
    }

    if (tile.building) {
        notify("Cette parcelle est déjà occupée", true);
        return;
    }

    if (state.money < building.cost) {
        notify("Budget municipal insuffisant", true);
        return;
    }

    state.money -= building.cost;
    tile.building = selectedTool;
    tile.terrain = "grass";

    renderWorld();
    updateHUD();
    saveGame();

    if (selectedTool !== "road" &&
        !hasRoadAccess(x, y)) {
        notify("Bâtiment construit sans accès routier", true);
    }
};

// Prix dans la barre de construction

document.querySelectorAll("#toolbar button")
    .forEach(button => {

        const type = button.dataset.tool;

        if (BUILDINGS[type]) {
            const price = document.createElement("small");

            price.textContent = euros(BUILDINGS[type].cost);
            button.appendChild(price);
        }

        button.addEventListener(
            "click",
            closeBuildingPanel
        );
    });

if (graphics && world.length) {
    renderWorld();
}
