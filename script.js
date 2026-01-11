// ======================================================================
// 🟦 BLOC 0 — VARIABLES GLOBALES & OUTILS MULTI‑JOUEURS
// ======================================================================

// Ces variables seront réinitialisées après le choix du nombre de joueurs
let players = [];
let playersState = [];
let playersHands = [];

let currentPlayer = 0;

const WIN_KM = 100;

let discardPile = [];
let deck = [];
let pendingAction = null;

// ======================================================================
// 🔵 BLOC 1 — JOUEURS & ÉTATS
// ======================================================================

// Création d’un état vierge pour un joueur
function createPlayerState() {
    return {
        km: 0,
        blockedName: null,
        blockedBy: null,
        protection: [],
        skipTurn: false,
        reverseNextDistance: false
    };
}

// ======================================================================
// 🟩 BLOC 2 — DECK & CARTES
// ======================================================================

// Générateur de cartes
function createCards(count, data) {
    return Array.from({ length: count }, () => ({ ...data }));
}

// Création du deck complet
function generateDeck() {
    deck = [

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

    shuffleDeck();
}

// Mélange du deck
function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}
// ======================================================================
// 🟧 BLOC 3 — LOG & AFFICHAGE
// ======================================================================

// Affichage dans le journal
function log(msg) {
    const box = document.getElementById("log");
    const line = document.createElement("div");
    line.textContent = msg;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
}

// Icônes pour les cartes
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

// Icônes des nuisances actives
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

// Icônes des protections actives
function getProtectionIcon(name) {
    const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    switch (normalized) {
        case "super pneus": return "🛞🛡";
        case "antivol": return "🔒🚲";
        default: return "🛡";
    }
}

// Récupération des protections du joueur
function getPlayerProtections(i) {
    const prot = playersState[i].protection;
    if (!prot || prot.length === 0) return "";
    return prot.map(p => getProtectionIcon(p)).join(" ");
}

// Récupération de la nuisance active du joueur
function getPlayerNuisance(i) {
    const n = playersState[i].blockedName;
    if (!n) return "";
    return `${getNuisanceIcon(n)} ${n}`;
}

// Effet de clignotement de la barre + icône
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

// Mise à jour de l’affichage global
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

// Affichage de la main du joueur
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
// 🟨 BLOC 4 — SÉLECTION DE CIBLE
// ======================================================================

// pendingAction = {
//     type: "nuisible" | "catastrophe" | "camera",
//     cardIndex: index dans la main,
//     card: la carte jouée,
//     attacker: currentPlayer
// }

function openTargetSelection(action) {
    pendingAction = action;

    const box = document.getElementById("targetSelectBox");
    const btns = document.getElementById("targetButtons");

    btns.innerHTML = "";

    players.forEach((name, i) => {
        if (i !== currentPlayer) {
            const b = document.createElement("button");
            b.textContent = name;
            b.addEventListener("click", () => resolveTarget(i));
            btns.appendChild(b);
        }
    });

    box.style.display = "block";
}

function closeTargetSelection() {
    document.getElementById("targetSelectBox").style.display = "none";
    pendingAction = null;
}

function resolveTarget(targetIndex) {
    if (!pendingAction) return;

    const { type, cardIndex, card, attacker } = pendingAction;

    closeTargetSelection();

    if (type === "nuisible") {
        applyNuisible(cardIndex, attacker, targetIndex);
        return;
    }

    if (type === "catastrophe") {
        applyCatastrophe(cardIndex, attacker, targetIndex);
        return;
    }

    if (type === "camera") {
        applyCameraReturn(cardIndex, attacker, targetIndex);
        return;
    }
}
// ======================================================================
// 🟥 BLOC 5 — LOGIQUE DES CARTES (MULTI‑JOUEURS + CIBLE)
// ======================================================================

function playCard(index) {
    const card = playersHands[currentPlayer][index];
    const state = playersState[currentPlayer];

    // ================================================================
    // 🔵 5.1 — PRÉ‑CONTRÔLES & DÉFAUSSE AUTOMATIQUE
    // ================================================================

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

        // Caméra cachée inutile
        if (card.type === "special" && !state.blockedName) {
            log("Caméra cachée ne peut pas être utilisée maintenant. Défausse automatique.");
            return endTurn(index, currentPlayer);
        }
    }

    // ================================================================
    // 🟩 5.2 — CARTES DISTANCE
    // ================================================================

    if (card.type === "distance") {

        if (state.reverseNextDistance) {
            state.km -= card.value;
            if (state.km < 0) state.km = 0;

            log(players[currentPlayer] +
                " recule de " + card.value + " km à cause du GPS commandé chez Teemu !");
            state.reverseNextDistance = false;

            return endTurn(index, currentPlayer);
        }

        state.km += card.value;
        log(players[currentPlayer] + " avance de " + card.value + " km.");

        if (state.km >= WIN_KM) {
            alert(players[currentPlayer] + " gagne la course !");
        }

        return endTurn(index, currentPlayer);
    }

    // ================================================================
    // 🟧 5.3 — CARTES NUISIBLES (AVEC SÉLECTION DE CIBLE)
    // ================================================================

    if (card.type === "nuisible") {

        // Ouvre la sélection de cible
        return openTargetSelection({
            type: "nuisible",
            cardIndex: index,
            card,
            attacker: currentPlayer
        });
    }

    // ================================================================
    // 🟦 5.4 — RÉPARATIONS & PROTECTIONS
    // ================================================================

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

    // ================================================================
    // 🟪 5.5 — CATASTROPHE (AVEC SÉLECTION DE CIBLE)
    // ================================================================

    if (card.type === "catastrophe") {

        return openTargetSelection({
            type: "catastrophe",
            cardIndex: index,
            card,
            attacker: currentPlayer
        });
    }

    // ================================================================
    // ⭐ 5.6 — CAMÉRA CACHÉE (AVEC SÉLECTION DE CIBLE SI PLUSIEURS)
    // ================================================================

    if (card.type === "special") {

        const attacker = state.blockedBy;

        if (state.blockedName && attacker !== null && attacker !== undefined) {

            // Si un seul attaquant → renvoi direct
            if (typeof attacker === "number") {
                return applyCameraReturn(index, currentPlayer, attacker);
            }

            // Si plusieurs attaquants → sélection de cible
            return openTargetSelection({
                type: "camera",
                cardIndex: index,
                card,
                attacker: currentPlayer
            });
        }

        log("Caméra cachée ne peut pas être utilisée maintenant.");
        return endTurn(index, currentPlayer);
    }
}
// ======================================================================
// 🟪 BLOC 5 — APPLICATION DES EFFETS (NUISIBLES / CATASTROPHE / CAMÉRA)
// ======================================================================

// -----------------------------------------------------------
// 🟥 NUISIBLES
// -----------------------------------------------------------
function applyNuisible(cardIndex, attacker, target) {
    const card = playersHands[attacker][cardIndex];
    const targetState = playersState[target];

    // Déjà bloqué
    if (targetState.blockedName) {
        log("❌ Impossible : " + players[target] +
            " est déjà bloqué par " + targetState.blockedName + ".");
        return endTurn(cardIndex, attacker);
    }

    // Protégé ?
    if (targetState.protection.includes(card.name)) {
        log(players[target] + " est protégé contre " + card.name + ".");
        return endTurn(cardIndex, attacker);
    }

    // Effets spéciaux
    if (card.name === "Chien méchant") {
        targetState.skipTurn = true;
        log(players[target] + " devra passer son prochain tour !");
        return endTurn(cardIndex, target);
    }

    if (card.name === "GPS commandé chez Teemu") {
        targetState.reverseNextDistance = true;
        log(players[target] + " va reculer lors de sa prochaine distance !");
        return endTurn(cardIndex, target);
    }

    // Nuisible classique
    targetState.blockedName = card.name;
    targetState.blockedBy = attacker;

    log(players[target] + " est bloqué par " + card.name + ".");

    return endTurn(cardIndex, target);
}

// -----------------------------------------------------------
// 💥 CATASTROPHE
// -----------------------------------------------------------
function applyCatastrophe(cardIndex, attacker, target) {
    const card = playersHands[attacker][cardIndex];
    const targetState = playersState[target];

    // Protection spéciale (si un jour tu l'ajoutes)
    if (targetState.protection.includes("Protection spéciale")) {
        log(players[target] + " est protégé contre la catastrophe !");
        return endTurn(cardIndex, attacker);
    }

    // Vérifie si la cible a une caméra cachée
    const camIndex = playersHands[target].findIndex(
        c => c.type === "special" && c.name === "Caméra cachée"
    );

    if (camIndex !== -1) {

        log(players[target] +
            " utilise Caméra cachée et renvoie la catastrophe !");

        // Défausse la caméra
        discardPile.push(playersHands[target][camIndex]);
        playersHands[target].splice(camIndex, 1);

        // L’attaquant subit l’effet
        playersState[attacker].km = 0;
        playersHands[attacker] = playersHands[attacker].map(() => ({
            type: "distance",
            name: "5 km",
            value: 5
        }));

        log(players[attacker] +
            " perd tous ses kilomètres et sa main devient des cartes 5 km !");

        return endTurn(cardIndex, attacker);
    }

    // Sinon la cible subit l’effet
    targetState.km = 0;
    playersHands[target] = playersHands[target].map(() => ({
        type: "distance",
        name: "5 km",
        value: 5
    }));

    log(players[target] +
        " perd tous ses kilomètres et sa main devient des cartes 5 km !");

    return endTurn(cardIndex, target);
}

// -----------------------------------------------------------
// 🎥 CAMÉRA CACHÉE — renvoi de nuisance
// -----------------------------------------------------------
function applyCameraReturn(cardIndex, defender, targetAttacker) {
    const card = playersHands[defender][cardIndex];
    const defenderState = playersState[defender];

    const nuisance = defenderState.blockedName;

    log(players[defender] +
        " utilise Caméra cachée et renvoie : " + nuisance);

    // Retire la nuisance du défenseur
    defenderState.blockedName = null;
    defenderState.blockedBy = null;

    // Applique la nuisance à l’attaquant choisi
    playersState[targetAttacker].blockedName = nuisance;
    playersState[targetAttacker].blockedBy = defender;

    return endTurn(cardIndex, targetAttacker);
}
// ======================================================================
// 🟦 BLOC 6 — FIN DE TOUR (MULTI‑JOUEURS)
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
    currentPlayer = (currentPlayer + 1) % players.length;

    // 4. Gestion du Chien méchant
    if (playersState[currentPlayer].skipTurn) {
        log(players[currentPlayer] +
            " perd automatiquement son tour à cause du Chien méchant !");
        playersState[currentPlayer].skipTurn = false;

        // Passe au joueur suivant
        currentPlayer = (currentPlayer + 1) % players.length;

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
// 🟩 BLOC 7 — INITIALISATION (AVEC SÉLECTION DU NOMBRE DE JOUEURS)
// ======================================================================

document.getElementById("startGameBtn").addEventListener("click", () => {
    const count = parseInt(document.getElementById("playerCountSelect").value);

    // Création des joueurs avec noms personnalisés
players = [];

for (let i = 0; i < count; i++) {
    let name = prompt("Nom du joueur " + (i + 1) + " :");

    // Si le joueur laisse vide → nom par défaut
    if (!name || name.trim() === "") {
        name = "Joueur " + (i + 1);
    }

    players.push(name.trim());
}


    // États
    playersState = players.map(() => createPlayerState());

    // Mains
    playersHands = players.map(() => []);

    // Deck
    generateDeck();

    // Distribuer 6 cartes à chaque joueur
    for (let i = 0; i < 6; i++) {
        for (let p = 0; p < players.length; p++) {
            playersHands[p].push(deck.shift());
        }
    }

    // Masquer l’overlay
    document.getElementById("playerSelectOverlay").style.display = "none";

    log("La partie commence !");
    updateDisplay();
});
