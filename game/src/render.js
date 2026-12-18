// DOM rendering: huge readable cards, telegraphed intent, forecast panel.
import { SUITS, suitById, cardById, COMBOS } from "./cards.js";
import { RIVALS } from "./rivals.js";
import { activeCombos, forecastPlay } from "./engine.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardHtml(card, opts = {}) {
  const suit = suitById(card.suit);
  const cls = ["card", opts.size || "", opts.selected ? "sel" : "", opts.dim ? "dim" : "", opts.dealt ? "dealt" : ""].join(" ");
  const delay = opts.delay ? `style="--d:${opts.delay}ms;--suit:${suit.color};--soft:${suit.soft}"` : `style="--suit:${suit.color};--soft:${suit.soft}"`;
  return `<button class="${cls}" ${delay} ${opts.attrs || ""} aria-label="${esc(card.name)}">
    <span class="cost">${card.cost}</span><span class="suitmark">${suit.mark}</span>
    <span class="glyph">${card.glyph}</span>
    <span class="cname">${esc(card.name)}</span>
    <span class="csuit">${suit.mark} ${suit.label} · ${card.verb.toUpperCase()}</span>
    <span class="ctext">${esc(card.text)}</span>
    <span class="cstats">⚔ ${card.power} &nbsp;⬢ ${card.guard}</span></button>`;
}
const hullBar = (cur, max, cls) =>
  `<span class="bar ${cls}"><i style="width:${Math.max(0, (cur / max) * 100)}%"></i></span>`;

export function renderTitle(deckSize) {
  const ladder = RIVALS.map((r, i) =>
    `<div class="rung"><b style="color:${r.hue}">${i + 1}. ${esc(r.name)}</b><span>${esc(r.title)} · hull ${r.hull}</span></div>`).join("");
  const suits = SUITS.map((s) => `<span class="suitchip" style="--suit:${s.color}">${s.mark} ${s.label}</span>`).join("");
  return `<section class="screen title-screen">
    <div class="stars"></div>
    <h1>ORBITAL<br>DOCKYARD</h1>
    <p class="tagline">112 CARDS · 8 RIVALS · 28 COMBOS · DRAFT BETWEEN DUELS</p>
    <div class="suits">${suits}</div>
    <p class="how">Read the rival's telegraphed intent, counter it with shield or race it with
    strikes, chain suit + job combos, then draft 1 of 3 new cards after every duel.
    Duels run 5–9 turns: hull 40 vs 34–64. Click a card or press 1–5, Space ends turn.</p>
    <button id="start" class="bigbtn">▶ &nbsp;START CAMPAIGN — BERTH 1</button>
    <div class="ladder">${ladder}</div>
    <p class="foot">Draft 1 of 3 after every duel · your deck: ${deckSize} cards from the 112-card pool · combos like
    ${COMBOS[24].name}, ${COMBOS[0].name}, ${COMBOS[14].name} (+25 more)</p>
  </section>`;
}

export function renderBattle(st, selected) {
  const foeCards = st.foe.hand.map((id, i) =>
    cardHtml(cardById(id), { size: "foe", dealt: true, delay: i * 70 })).join("");
  const yourCards = st.you.hand.map((id, i) => {
    const c = cardById(id);
    return cardHtml(c, { size: "you", selected: i === selected, dim: c.cost > st.you.energy,
      dealt: true, delay: i * 70, attrs: `data-play="${i}"` });
  }).join("");
  const played = st.played.length
    ? st.played.map((id) => { const c = cardById(id), s = suitById(c.suit);
        return `<span class="playedchip" style="--suit:${s.color}">${s.mark} ${esc(c.name)}</span>`; }).join("")
    : `<span class="playedchip empty">played this turn → chain suits + jobs for combos</span>`;
  const combos = activeCombos(st.played);
  const comboHtml = combos.length
    ? combos.map((c) => `<span class="combochip">✦ ${esc(c.name)} +${c.dmg}⚔ +${c.shield}⬢</span>`).join("")
    : `<span class="combochip off">28 combos: suit pairs, job pairs, chains…</span>`;
  const f = selected >= 0 ? forecastPlay(st, selected) : null;
  const forecast = f
    ? `<b>FORECAST</b> ${esc(f.card.name)} → <b class="dmg">${f.dmg} damage</b>, +${f.shield} shield` +
      (f.fresh.length ? `, fires <b class="combo-name">${f.fresh.map((c) => esc(c.name)).join(", ")}</b>` : "") +
      `<br><span class="counter">Counter: ${esc(f.counter)}</span>`
    : `<b>FORECAST</b> hover / tap a card: damage, combo and counter vs intent appear here.`;
  return `<section class="screen battle">
    <header class="topbar">
      <div class="foe-id"><span class="avatar" style="--hue:${st.rival.hue}">⬢</span>
        <div><b>${esc(st.rival.name)}</b><small>${esc(st.rival.title)} · ${esc(st.rival.quirk)}</small></div></div>
      <div class="foe-hull">RIVAL HULL <b>${st.foe.hull}/${st.foe.maxHull}</b> ⬢${st.foe.shield}
        ${hullBar(st.foe.hull, st.foe.maxHull, "foe")}</div>
      <div class="intent">⚠ INTENT NEXT: <b>${esc(st.intent.label)}</b><small>${esc(st.intent.hint)}</small></div>
      <div class="score">TURN ${st.turn}<br>SCORE ${st.score}</div>
    </header>
    <div class="foe-hand">${foeCards}</div>
    <div class="midlane">
      <div class="you-stats">YOUR HULL <b>${st.you.hull}/${st.you.maxHull}</b> ⬢${st.you.shield}
        ${hullBar(st.you.hull, st.you.maxHull, "you")}
        <span class="energy">${"●".repeat(st.you.energy)}${"○".repeat(Math.max(0, st.you.maxEnergy - st.you.energy))} ENERGY ${st.you.energy}/${st.you.maxEnergy}</span></div>
      <div class="lane"><div class="played">${played}</div><div class="combos">${comboHtml}</div></div>
      <div class="forecast">${forecast}</div>
      <button id="endturn" class="endbtn">END TURN ⏎</button>
    </div>
    <div class="your-hand">${yourCards}</div>
    <footer class="log">${esc(st.log[0] || "Your move, dockmaster.")} &nbsp;·&nbsp; keys 1–5 play · Space end turn · deck ${st.you.deck.length} · discard ${st.you.discard.length}</footer>
  </section>`;
}

export function renderDraft(st, choices, deckSize) {
  const cards = choices.map((id, i) =>
    cardHtml(cardById(id), { size: "draft", dealt: true, delay: i * 120, attrs: `data-draft="${i}"` })).join("");
  return `<section class="screen draft-screen"><div class="stars"></div>
    <h2>DUEL WON — DRAFT 1 OF 3</h2>
    <p class="tagline">${esc(st.rival.name)} yields the berth. Pick a card for your deck (${deckSize} → ${deckSize + 1} of 112), or repair instead.</p>
    <div class="draft-row">${cards}</div>
    <button id="repair" class="bigbtn alt">✚ REPAIR +10 HULL INSTEAD</button>
    <p class="foot">Next: ${esc(RIVALS[Math.min(7, st.rivalIndex + 1)].name)} · combos fired so far: ${st.combosFired.join(", ") || "none yet"}</p>
  </section>`;
}

export function renderEnd(won, st, deckSize) {
  return `<section class="screen end-screen ${won ? "won" : "lost"}"><div class="stars"></div>
    <div class="end-glyph">${won ? "⬢" : "✕"}</div>
    <h2>${won ? "HARBOURMASTER OF THE DOCKYARD" : "YOUR HULL BREAKS UP"}</h2>
    <p class="tagline">${won ? "ALL 8 RIVALS BEATEN" : `FELL AT ${esc(st.rival.title.toUpperCase())} — ${esc(st.rival.name).toUpperCase()}`}</p>
    <div class="end-stats">
      <span>Score <b>${st.score}</b></span><span>Turns <b>${st.turn}</b></span>
      <span>Deck <b>${deckSize} / 112 cards</b></span><span>Combos fired <b>${st.combosFired.length} / 28</b></span>
    </div>
    <p class="how">${won ? "The dockyard lights spell your name. Draft a meaner deck and run it again."
      : "The intent was telegraphed — brace the strike, race the repair, chain the combo. Try again."}</p>
    <button id="again" class="bigbtn">↻ &nbsp;${won ? "NEW CAMPAIGN" : "RETRY CAMPAIGN"}</button>
  </section>`;
}
