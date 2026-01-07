 // ======================================================================
// 🔵 BLOC 1 — JOUEURS & ÉTATS
// ======================================================================
// [SECTION 1.1 : Définition des joueurs]
// [SECTION 1.2 : États internes des joueurs]
// [SECTION 1.3 : Mains & défausse]
// ======================================================================

let players = ["Joueur 1", "Joueur 2"];
let currentPlayer = 0;
const WIN_KM = 100;

// 1.2 — États internes
let playersState = [
    { 
        km: 0,
        blockedName: null,
        blockedBy: null,
        protection: [],
        skipTurn: false,
        reverseNextDistance: false
    },
    { 
        km: 0,
        blockedName: null,
        blockedBy: null,
        protection: [],
        skipTurn: false,
        reverseNextDistance: false
    }
];

// 1.3 — Mains & défausse
let playersHands = [[], []];
let discardPile = [];
// ======================================================================
// 🟩 BLOC 2 — DECK & CARTES
// ======================================================================
// [SECTION 2.1 : Génération de cartes]
// [SECTION 2.2 : Deck complet]
// [SECTION 2.3 : Mélange du deck]
// ======================================================================

// 2.1 — Générateur de cartes
function createCards(count, data) {
    return Array.from({ length: count }, () => ({ ...data }));
}

// 2.2 — Deck complet
let deck = [

    // Distance
    ...createCards(8, { type: "distance", name: "5 km", value: 5 }),
    ...createCards(6, { type: "distance", name: "10 km", value: 10 }),
    ...createCards(4, { type: "distance", name: "15 km", value: 15 }),
    ...createCards(4, { type: "distance", name: "20 km", value: 20 }),

    // Nuisibles
    ...createCards(3, { type: "nuisible", name: "Crevaison", effect: "block" }),
    ...createCards(3, { type: "nuisible", name: "Vol de vélo", effect: "block" }),

    // Nuisibles spéciales
    ...createCards(4, { type: "nuisible", name: "Chien méchant", effect: "skip" }),
    ...createCards(4, { type: "nuisible", name: "GPS commandé chez Teemu", effect: "reverse" }),

    // Réparations
    ...createCards(2, { type: "repair", name: "Pompe à vélo", fixes: "Crevaison" }),
    ...createCards(2, { type: "repair", name: "Nouveau vélo", fixes: "Vol de vélo" }),

    // Protections
    { type: "protection", name: "Super pneus", protects: "Crevaison" },
    { type: "protection", name: "Antivol", protects: "Vol de vélo" },

    // Spéciales
    ...createCards(2, { type: "special", name: "Caméra cachée", effect: "camera" }),

    // Catastrophe
    { type: "catastrophe", name: "T’as demandé le chemin à une fille" }
];

// 2.3 — Mélange du deck
function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}
shuffleDeck();

// ======================================================================
// 🟧 BLOC 3 — LOG
// ======================================================================
// [SECTION 3.1 : Fonction d'affichage console/log]
// ======================================================================

function log(msg) {
    const box = document.getElementById("log");
    const line = document.createElement("div");
    line.textContent = msg;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
}

// ======================================================================
// 🟨 BLOC 4 — AFFICHAGE (UI) — VERSION FINALE
// ======================================================================

function updateDisplay() {
    document.getElementById("currentPlayer").textContent =
        "Tour de : " + players[currentPlayer];

    const progress = document.getElementById("allProgress");
    progress.innerHTML = "";

    players.forEach((name, i) => {
        const row = document.createElement("div");
        row.classList.add("progressRow");

        row.innerHTML = `
            <strong>
                ${name} : ${playersState[i].km} km
                <span>${getPlayerNuisance(i)}</span>
                <span>${getPlayerProtections(i)}</span>
            </strong>

            <div class="alertIcon" id="alert-${i}">
                ${playersState[i].blockedName ? getNuisanceIcon(playersState[i].blockedName) : ""}
            </div>

            <div class="progressOuter">
                <div class="progressInner" style="width:${playersState[i].km}%"></div>
            </div>
        `;

        progress.appendChild(row);
    });

    renderHand();
}

// ======================================================================
// Icônes pour toutes les cartes (sauf kilomètres)
// ======================================================================
function getCardIcon(card) {
    const name = card.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    switch (card.type) {

        case "nuisible":
            if (name === "crevaison") return "🛞💥";
            if (name === "vol de velo") return "🚲❌";
            if (name === "chien mechant") return "🐕⚠️";
            if (name === "gps commande chez teemu") return "📡🔄";
            return "🚫";

        case "repair":
            if (name === "pompe a velo") return "🛠🛞";
            if (name === "nouveau velo") return "🚲🛠";
            return "🛠";

        case "protection":
            if (name === "super pneus") return "🛞🛡";
            if (name === "antivol") return "🔒🚲";
            if (name === "protection spéciale") return "🍀🛡";
            return "🛡";

        case "special":
            if (name === "camera cachee") return "🎥🕵️";
            return "🎥";

        case "catastrophe":
            return "💥🙈";

        default:
            return "";
    }
}

// ======================================================================
// Icônes pour les nuisances actives
// ======================================================================
function getNuisanceIcon(name) {
    const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    switch (normalized) {
        case "crevaison": return "🛞💥";
        case "vol de velo": return "🚲❌";
        case "chien mechant": return "🐕⚠️";
        case "gps commande chez teemu": return "📡🔄";
        default: return "🚫";
    }
}

// ======================================================================
// Icônes des protections actives
// ======================================================================
function getProtectionIcon(name) {
    const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    switch (normalized) {
        case "super pneus": return "🛞🛡";
        case "antivol": return "🔒🚲";
        case "protection spéciale": return "🍀🛡";
        default: return "🛡";
    }
}

// ======================================================================
// Récupération des protections du joueur
// ======================================================================
function getPlayerProtections(i) {
    const prot = playersState[i].protection;
    if (!prot || prot.length === 0) return "";
    return prot.map(p => getProtectionIcon(p)).join(" ");
}

// ======================================================================
// Récupération de la nuisance active du joueur
// ======================================================================
function getPlayerNuisance(i) {
    const n = playersState[i].blockedName;
    if (!n) return "";
    return `${getNuisanceIcon(n)} ${n}`;
}

// ======================================================================
// Effet de clignotement de la barre + icône
// ======================================================================
function flashProgressBar(playerIndex) {
    const rows = document.querySelectorAll(".progressRow");
    const row = rows[playerIndex];

    if (!row) return;

    const bar = row.querySelector(".progressInner");
    const icon = row.querySelector(".alertIcon");

    if (bar) bar.classList.add("blink");
    if (icon) icon.classList.add("blink");

    setTimeout(() => {
        if (bar) bar.classList.remove("blink");
        if (icon) icon.classList.remove("blink");
    }, 1200);
}

// ======================================================================
// Affichage de la main du joueur
// ======================================================================
function renderHand() {
    const handDiv = document.getElementById("playerHand");
    handDiv.innerHTML = "";

    playersHands[currentPlayer].forEach((card, index) => {
        const div = document.createElement("div");
        div.className = "card " + card.type;

        div.innerHTML = `<strong>${getCardIcon(card)} ${card.name}</strong>`;

        div.addEventListener("click", () => playCard(index));
        handDiv.appendChild(div);
    });
}
// ======================================================================
// 🟥 BLOC 5 — LOGIQUE DES CARTES (VERSION FINALE, OPTION 3, A1)
// ======================================================================

function playCard(index) {
    const card = playersHands[currentPlayer][index];
    const state = playersState[currentPlayer];
    const opponent = currentPlayer === 0 ? 1 : 0;
    const opponentState = playersState[opponent];

    // ==================================================================
    // 🔵 5.1 — PRÉ‑CONTRÔLES & DÉFAUSSE AUTOMATIQUE
    // ==================================================================

    // Si le joueur est bloqué → seules certaines cartes sont autorisées
    if (state.blockedName) {

        // Caméra cachée est toujours autorisée
        if (card.type !== "special") {

            const isRepair = card.type === "repair" && card.fixes === state.blockedName;
            const isProtection = card.type === "protection" && card.protects === state.blockedName;

            if (!isRepair && !isProtection) {
                log(players[currentPlayer] +
                    " est bloqué par " + state.blockedName +
                    " et se défausse de " + card.name + ".");
                return endTurn(index, currentPlayer);
            }
        }
    }

    // 🔥 Défausse automatique des cartes inutiles
    if (card.type !== "distance") {

        // Réparation inutile
        if (card.type === "repair" && !state.blockedName) {
            log(card.name + " est inutile maintenant. Défausse automatique.");
            return endTurn(index, currentPlayer);
        }

        // Protection déjà possédée
        if (card.type === "protection" && state.protection.includes(card.protects)) {
            log("Protection déjà active : " + card.name + ". Défausse automatique.");
            return endTurn(index, currentPlayer);
        }

        // Nuisible impossible (adversaire protégé)
        if (card.type === "nuisible" && opponentState.protection.includes(card.name)) {
            log(players[opponent] + " est protégé contre " + card.name + ". Défausse automatique.");
            return endTurn(index, currentPlayer);
        }

        // Caméra cachée inutile
        if (card.type === "special" && !state.blockedName) {
            log("Caméra cachée ne peut pas être utilisée maintenant. Défausse automatique.");
            return endTurn(index, currentPlayer);
        }
    }

    // ==================================================================
    // 🟩 5.2 — CARTES DISTANCE
    // ==================================================================

    if (card.type === "distance") {

        // GPS → reculer
        if (state.reverseNextDistance) {
            state.km -= card.value;
            if (state.km < 0) state.km = 0;

            log(players[currentPlayer] +
                " recule de " + card.value + " km à cause du GPS commandé chez Teemu !");
            state.reverseNextDistance = false;

            return endTurn(index, currentPlayer);
        }

        // Avance normale
        state.km += card.value;
        log(players[currentPlayer] + " avance de " + card.value + " km.");

        if (state.km >= WIN_KM) {
            alert(players[currentPlayer] + " gagne la course !");
        }

        return endTurn(index, currentPlayer);
    }

    // ==================================================================
    // 🟧 5.3 — CARTES NUISIBLES
    // ==================================================================

    if (card.type === "nuisible") {

        // Déjà bloqué
        if (opponentState.blockedName) {
            log("❌ Impossible : " + players[opponent] +
                " est déjà bloqué par " + opponentState.blockedName + ".");
            return endTurn(index, currentPlayer);
        }

        // Protégé
        if (opponentState.protection.includes(card.name)) {
            log(players[opponent] + " est protégé contre " + card.name);
            return endTurn(index, currentPlayer);
        }

        // Chien méchant
        if (card.name === "Chien méchant") {
            opponentState.skipTurn = true;
            log(players[opponent] + " devra passer son prochain tour !");
            return endTurn(index, opponent);
        }

        // GPS commandé chez Teemu
        if (card.name === "GPS commandé chez Teemu") {
            opponentState.reverseNextDistance = true;
            log(players[opponent] + " va reculer lors de sa prochaine distance !");
            return endTurn(index, opponent);
        }

        // Nuisible classique
        opponentState.blockedName = card.name;
        opponentState.blockedBy = currentPlayer;

        log(players[opponent] + " est bloqué par " + card.name);

        return endTurn(index, opponent);
    }

    // ==================================================================
    // 🟦 5.4 — RÉPARATIONS & PROTECTIONS
    // ==================================================================

    if (card.type === "repair") {

        if (state.blockedName === card.fixes) {
            log(players[currentPlayer] + " répare : " + state.blockedName);
            state.blockedName = null;
            state.blockedBy = null;
            return endTurn(index, currentPlayer);
        }

        log("Cette réparation ne correspond pas.");
        return endTurn(index, currentPlayer);
    }

    if (card.type === "protection") {

        if (!state.protection.includes(card.protects)) {
            state.protection.push(card.protects);
            log(players[currentPlayer] + " gagne la protection : " + card.protects);
        }

        if (state.blockedName === card.protects) {
            log(players[currentPlayer] + " se débarrasse de : " + state.blockedName);
            state.blockedName = null;
            state.blockedBy = null;
        }

        return endTurn(index, currentPlayer);
    }

    // ==================================================================
    // 🟪 5.5 — SPÉCIALES (CAMÉRA CACHÉE) & CATASTROPHE
    // ==================================================================

    // ⭐ CATASTROPHE — "T’as demandé le chemin à une fille"
    if (card.type === "catastrophe") {

        // OPTION 3 : seule une protection spéciale peut bloquer
        if (opponentState.protection.includes("Protection spéciale")) {
            log(players[opponent] + " est protégé contre la catastrophe !");
            return endTurn(index, currentPlayer);
        }

        // Vérifie si l’adversaire a Caméra cachée
        const camIndex = playersHands[opponent].findIndex(
            c => c.type === "special" && c.name === "Caméra cachée"
        );

        if (camIndex !== -1) {

            log(players[opponent] +
                " utilise Caméra cachée et renvoie la catastrophe !");

            // Défausse la caméra
            discardPile.push(playersHands[opponent][camIndex]);
            playersHands[opponent].splice(camIndex, 1);

            // L’attaquant subit l’effet
            playersState[currentPlayer].km = 0;
            playersHands[currentPlayer] = playersHands[currentPlayer].map(() => ({
                type: "distance",
                name: "5 km",
                value: 5
            }));

            log(players[currentPlayer] +
                " perd tous ses kilomètres et sa main devient des cartes 5 km !");

            return endTurn(index, currentPlayer);

        } else {

            // L’adversaire subit l’effet
            opponentState.km = 0;
            playersHands[opponent] = playersHands[opponent].map(() => ({
                type: "distance",
                name: "5 km",
                value: 5
            }));

            log(players[opponent] +
                " perd tous ses kilomètres et sa main devient des cartes 5 km !");

            return endTurn(index, opponent);
        }
    }

    // ⭐ CAMÉRA CACHÉE — renvoi de nuisance
    if (card.type === "special") {

        const attacker = state.blockedBy;

        if (state.blockedName && attacker !== null && attacker !== undefined) {

            const nuisance = state.blockedName;

            log(players[currentPlayer] +
                " utilise Caméra cachée et renvoie : " + nuisance);

            state.blockedName = null;
            state.blockedBy = null;

            playersState[attacker].blockedName = nuisance;
            playersState[attacker].blockedBy = currentPlayer;

            return endTurn(index, attacker);
        }

        log("Caméra cachée ne peut pas être utilisée maintenant.");
        return endTurn(index, currentPlayer);
    }
}
// ======================================================================
// 🔄 BLOC 6 — FIN DE TOUR (VERSION FINALE A1)
// ======================================================================
// Gère :
// - défausse
// - pioche
// - changement de joueur
// - skipTurn (Chien méchant)
// - mise à jour de l'affichage
// - clignotement (après updateDisplay)
// ======================================================================

function endTurn(cardIndex, flashIndex = null) {

    // 1. Défausse la carte jouée
    const card = playersHands[currentPlayer][cardIndex];
    discardPile.push(card);
    playersHands[currentPlayer].splice(cardIndex, 1);

    // 2. Pioche une nouvelle carte (main doit rester à 6)
    const newCard = deck.shift();
    if (newCard) {
        playersHands[currentPlayer].push(newCard);
    }

    // 3. Changement de joueur
    currentPlayer = currentPlayer === 0 ? 1 : 0;

    // 4. Gestion du Chien méchant
    if (playersState[currentPlayer].skipTurn) {
        log(players[currentPlayer] +
            " perd automatiquement son tour à cause du Chien méchant !");
        playersState[currentPlayer].skipTurn = false;

        // Passe au joueur suivant
        currentPlayer = currentPlayer === 0 ? 1 : 0;

        // Si le joueur est encore bloqué, on le rappelle
        if (playersState[currentPlayer].blockedName) {
            log(players[currentPlayer] +
                " est toujours bloqué par " +
                playersState[currentPlayer].blockedName + ".");
        }
    }

    // 5. Mise à jour de l'affichage
    updateDisplay();

    // 6. Clignotement (après updateDisplay)
    if (flashIndex !== null) {
        flashProgressBar(flashIndex);
    }
}
// ======================================================================
// 🚀 BLOC 7 — INITIALISATION
// ======================================================================
// Distribue 6 cartes à chaque joueur et lance la partie
// ======================================================================

function startGame() {

    // Distribuer 6 cartes à chaque joueur
    for (let i = 0; i < 6; i++) {
        playersHands[0].push(deck.shift());
        playersHands[1].push(deck.shift());
    }

    log("La partie commence !");
    updateDisplay();
}

// Lancer automatiquement la partie
startGame();
