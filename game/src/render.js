// DOM rendering for Kite & Cannon. One render(state, ui) rebuilds the table
// from state; CSS animations give dealt/played cards their weight. Cards are
// cream on a deep-navy sky table so cost, power and suit glyph stay legible
// shrunk to thumbnail size.

import { LANES, SUITS, cardDef } from "./cards.js";
import { START_LIFE, cardPowerInLane, cardShield, laneTotals } from "./state.js";
import { isMuted } from "./audio.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function suitTag(def) {
  const suit = SUITS[def.suit];
  return `<span class="suit-tag" style="background:${suit.colour};color:${suit.ink}">${suit.glyph} ${suit.name}</span>`;
}

// A full hand card: cost coin top-left, giant suit glyph, name, rules text,
// power bottom-right. `extra` shows chain/combo power already earned.
export function handCardHTML(card, index, ui, affordable) {
  const def = cardDef(card.defId);
  const suit = SUITS[def.suit];
  const selected = ui.selectedUid === card.uid;
  return `<button class="card hand-card suit-${def.suit} ${selected ? "selected" : ""} ${affordable ? "" : "unaffordable"}"
      data-action="select" data-uid="${card.uid}" style="--i:${index};--suit:${suit.colour}"
      aria-label="${esc(def.name)}, cost ${def.cost}, power ${def.power}">
    <span class="cost-coin">${def.cost}</span>
    <span class="card-glyph" style="color:${suit.colour}">${suit.glyph}</span>
    <span class="card-name">${esc(def.name)}</span>
    ${suitTag(def)}
    <span class="card-text">${esc(def.text)}</span>
    <span class="card-foot">
      ${def.shield ? `<span class="shield-badge">🛡 ${def.shield}</span>` : "<span></span>"}
      <span class="power-badge">⚔ ${def.power}</span>
    </span>
    <span class="key-hint">${index + 1}</span>
  </button>`;
}

// A compact card sitting in a lane or in Vex's face-up hand.
export function miniCardHTML(card, laneId, index) {
  const def = cardDef(card.defId);
  const suit = SUITS[def.suit];
  const power = laneId ? cardPowerInLane(card, laneId) : def.power;
  const shield = cardShield(card);
  return `<div class="card mini-card suit-${def.suit}" style="--i:${index};--suit:${suit.colour}"
      title="${esc(def.name)} — ${esc(def.text)}">
    <span class="cost-coin small">${def.cost}</span>
    <span class="mini-glyph" style="color:${suit.colour}">${suit.glyph}</span>
    <span class="mini-name">${esc(def.name)}</span>
    <span class="mini-foot">${shield ? `<span class="shield-badge">🛡${shield}</span>` : ""}<span class="power-badge">⚔${power}</span></span>
  </div>`;
}

function lifeBar(name, life, foe) {
  const pct = Math.max(0, Math.min(100, (life / START_LIFE) * 100));
  return `<div class="life-wrap ${foe ? "foe" : ""}">
    <span class="life-name">${name}</span>
    <span class="life-track"><span class="life-fill" style="width:${pct}%"></span></span>
    <span class="life-num">♥ ${Math.max(0, life)}<small>/${START_LIFE}</small></span>
  </div>`;
}

function laneHTML(state, lane, ui) {
  const totals = laneTotals(state, lane.id);
  const intentHere = state.intent && state.intent.kind === "cannonade" && state.intent.lane === lane.id;
  const diff = totals.player.power - totals.vex.power;
  const verdict = diff > 0 ? `you deal ${Math.max(0, diff - totals.vex.shield)}`
    : diff < 0 ? `you take ${Math.max(0, -diff - totals.player.shield)}` : "tied";
  const targetable = ui.selectedUid && state.phase === "player";
  return `<section class="lane ${intentHere ? "intent-lane" : ""} ${targetable ? "targetable" : ""}"
      data-action="lane" data-lane="${lane.id}" aria-label="${lane.name} lane">
    <header class="lane-head">
      <span class="lane-name">${lane.name}</span>
      <span class="lane-bonus">${lane.bonus}</span>
    </header>
    <div class="lane-row vex-row">
      ${state.lanes[lane.id].vex.map((c, i) => miniCardHTML(c, lane.id, i)).join("") || '<span class="lane-empty">—</span>'}
      ${intentHere ? `<span class="cannon-marker">💥 +${state.intent.amount}</span>` : ""}
    </div>
    <div class="lane-vs">
      <span class="vs-vex">VEX ⚔${totals.vex.power}${totals.vex.shield ? ` 🛡${totals.vex.shield}` : ""}</span>
      <span class="vs-verdict ${diff > 0 ? "good" : diff < 0 ? "bad" : ""}">${verdict}</span>
      <span class="vs-you">YOU ⚔${totals.player.power}${totals.player.shield ? ` 🛡${totals.player.shield}` : ""}</span>
    </div>
    <div class="lane-row player-row">
      ${state.lanes[lane.id].player.map((c, i) => miniCardHTML(c, lane.id, i)).join("") || '<span class="lane-empty">—</span>'}
    </div>
    ${targetable ? `<span class="lane-play-hint">▶ play here (${lane.id === "rigging" ? "Q" : lane.id === "deck" ? "W" : "E"})</span>` : ""}
  </section>`;
}

function chainMeter(state) {
  const side = state.player;
  if (!side.chainSuit || side.chainCount < 1) return `<span class="chain-meter idle">CHAIN — play same suit in a row for +power</span>`;
  const suit = SUITS[side.chainSuit];
  const next = Math.min(3, side.chainCount);
  return `<span class="chain-meter" style="--suit:${suit.colour}">CHAIN x${side.chainCount} ${suit.glyph} · next ${suit.name} +${next}</span>`;
}

function gustPips(state) {
  const cap = Math.min(6, 2 + state.round);
  let pips = "";
  for (let i = 0; i < cap; i++) pips += `<span class="gust-pip ${i < state.player.gust ? "on" : ""}">▲</span>`;
  return `<span class="gust-wrap">GUST ${pips} <b>${state.player.gust}</b></span>`;
}

function titleOverlay(state) {
  const fan = ["storm-sail", "chain-shot", "brass-crane", "iron-anchor", "crosswind"]
    .map((id, i) => `<div class="fan-card" style="--r:${(i - 2) * 9}deg;--i:${i}">${miniCardHTML({ uid: `fan-${id}`, defId: id, bonus: 0, shieldBonus: 0 }, null, i)}</div>`)
    .join("");
  const legend = Object.values(SUITS)
    .map((s) => `<span class="legend-suit" style="background:${s.colour};color:${s.ink}">${s.glyph} ${s.name}</span>`).join("");
  return `<div class="overlay title-overlay">
    <div class="fan">${fan}</div>
    <h1 class="game-title">KITE <span>&amp;</span> CANNON</h1>
    <p class="game-subtitle">3 lanes · 24 cards · telegraphed broadsides — a sky-pirate duel vs Captain Vex</p>
    <div class="legend">${legend}</div>
    <ol class="how-to">
      <li><b>Vex commits first</b> — her hand and intent are face-up. Read them, then counter.</li>
      <li><b>Win lanes:</b> higher lane power deals the difference to the enemy ship (♥ ${START_LIFE}). Shield soaks it.</li>
      <li><b>Chain suits:</b> same suit in a row gains +1, +2, +3 power. Spend Gust, sink Vex first.</li>
    </ol>
    <button class="big-button" data-action="start">⚓ SET SAIL — START DUEL</button>
    <p class="controls-line">Click a card, then a lane · Keys 1–5 select · Q/W/E play to lane · Space ends turn</p>
  </div>`;
}

function overOverlay(state) {
  const won = state.winner === "player";
  const s = state.stats;
  const confetti = won
    ? Array.from({ length: 42 }, (_, i) => `<span class="confetti" style="--x:${(i * 37) % 100}%;--d:${(i % 9) * 0.14}s;--r:${(i * 53) % 360}deg;background:${["#12b5a5", "#f06423", "#e8a812", "#8b5cf6", "#f5e6c4"][i % 5]}"></span>`).join("")
    : "";
  return `<div class="overlay over-overlay ${won ? "won" : "lost"}">
    ${confetti}
    <div class="over-glyph">${won ? "🏴‍☠️" : "🌊"}</div>
    <h1 class="over-title">${won ? "VEX SINKS! YOU WIN" : "YOUR SHIP SINKS"}</h1>
    <p class="over-line">${won
      ? `Captain Vex's sky-ship breaks apart over the clouds. Final life ♥ ${Math.max(0, state.player.life)} to ♥ 0.`
      : `Vex sails off with your cargo. Final life ♥ 0 to ♥ ${Math.max(0, state.vex.life)}.`}</p>
    <div class="stat-grid">
      <div class="stat"><b>${state.round}</b><span>rounds</span></div>
      <div class="stat"><b>x${s.biggestChain}</b><span>biggest chain</span></div>
      <div class="stat"><b>${s.damageDealt}</b><span>damage dealt</span></div>
      <div class="stat"><b>${s.cardsPlayed}</b><span>cards played</span></div>
    </div>
    <button class="big-button" data-action="restart">↻ PLAY AGAIN (R)</button>
  </div>`;
}

export function render(root, state, ui) {
  const intent = state.intent;
  const lastLog = state.log.slice(-2);
  root.innerHTML = `
  <div class="table ${ui.shake ? "shake" : ""}">
    <div class="sky-decor" aria-hidden="true"><span class="cloud c1"></span><span class="cloud c2"></span><span class="cloud c3"></span><span class="mast"></span></div>
    <header class="top-bar">
      <div class="brand">🪁 KITE &amp; CANNON <small>3 lanes · 24 cards</small></div>
      ${lifeBar("CAPTAIN VEX", state.vex.life, true)}
      <div class="opp-hand" aria-label="Vex hand, face up">
        <span class="opp-label">VEX HAND<br>(face-up)</span>
        ${state.vex.hand.map((c, i) => miniCardHTML(c, null, i)).join("")}
      </div>
      <div class="top-tools">
        <span class="round-badge">ROUND ${state.round}</span>
        <button class="tool-button" data-action="mute" title="Sound on/off">${isMuted() ? "🔇" : "🔊"}</button>
        <button class="tool-button" data-action="restart" title="Restart duel">↻</button>
      </div>
    </header>
    ${intent ? `<div class="intent-banner">
      <span class="intent-title">⚠ ${esc(intent.title)}</span>
      <span class="intent-counter">${esc(intent.counter)}</span>
    </div>` : ""}
    <section class="lanes">${LANES.map((lane) => laneHTML(state, lane, ui)).join("")}</section>
    <div class="rule-line">Higher lane power deals the difference to the enemy ship · Shield soaks it first · Vex committed first — now counter her.</div>
    <section class="player-zone">
      <div class="player-bar">
        ${lifeBar("YOUR SHIP", state.player.life, false)}
        ${gustPips(state)}
        ${chainMeter(state)}
        <span class="deck-counts">Deck ${state.player.deck.length} · Discard ${state.player.discard.length}</span>
      </div>
      <div class="hand-row">
        <div class="hand" aria-label="Your hand">
          ${state.player.hand.map((c, i) => handCardHTML(c, i, ui, state.player.gust >= cardDef(c.defId).cost)).join("")}
        </div>
        <button class="end-turn" data-action="end-turn" ${state.phase !== "player" ? "disabled" : ""}>
          END TURN<span>lanes clash ⚔</span>
        </button>
      </div>
      <div class="log-line">${lastLog.map((l) => `<span>${esc(l)}</span>`).join("")}</div>
    </section>
    <div class="floaters">${(ui.floaters || []).map((f) => `<span class="floater ${f.cls}" style="left:${f.x}%;top:${f.y}%">${esc(f.text)}</span>`).join("")}</div>
    ${ui.screen === "title" ? titleOverlay(state) : ""}
    ${ui.screen === "over" || state.phase === "over" ? overOverlay(state) : ""}
  </div>`;
}
