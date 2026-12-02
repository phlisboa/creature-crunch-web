// Diablo-style loot: rarities, affixes and IDEIAS (combo-rewriting legendary powers).

export const RARITIES = [
  { id: 0, name: 'Comum', color: '#d8d8d8', hex: 0xd8d8d8, affixes: [0, 0], weight: 60 },
  { id: 1, name: 'Mágico', color: '#5ea8ff', hex: 0x5ea8ff, affixes: [1, 2], weight: 28 },
  { id: 2, name: 'Raro', color: '#ffd84a', hex: 0xffd84a, affixes: [3, 4], weight: 9 },
  { id: 3, name: 'Épico', color: '#c46bff', hex: 0xc46bff, affixes: [4, 4], weight: 2.6 },
  { id: 4, name: 'Lendário', color: '#ff8a1f', hex: 0xff8a1f, affixes: [5, 5], weight: 0.6 },
];

export const SLOTS = ['weapon', 'head', 'body', 'feet', 'relic'];
export const SLOT_NAMES = { weapon: 'Punhos', head: 'Cabeça', body: 'Corpo', feet: 'Pés', relic: 'Relíquia' };

const BASES = {
  weapon: ['Cesto de Couro', 'Soqueira de Bronze', 'Manoplas', 'Luvas de Pancrácio', 'Punhos de Ferro'],
  head: ['Coroa de Louros', 'Elmo Hoplita', 'Faixa do Ginásio', 'Capuz do Eremita', 'Chapéu de Alquimista'],
  body: ['Túnica', 'Manto', 'Toga', 'Couraça', 'Peplo Sagrado'],
  feet: ['Sandálias', 'Grevas', 'Botas de Viagem', 'Sapatilhas de Corrida'],
  relic: ['Amuleto', 'Pergaminho', 'Astrolábio', 'Ampulheta', 'Prisma'],
};

// stat keys: atk, hp, def(%), crit(%), critDmg(%), aspd(%), speed(%), leech(%), gold(%), mf(%), fury(%), thorns, burn(%)
export const AFFIXES = [
  { k: 'atk', pre: 'Brutal', suf: 'da Força', roll: (l) => 2 + l * 0.9, fmt: (v) => `+${v} Ataque` },
  { k: 'hp', pre: 'Robusto', suf: 'de Hércules', roll: (l) => 10 + l * 6, fmt: (v) => `+${v} Vida` },
  { k: 'def', pre: 'Blindado', suf: 'de Esparta', roll: (l) => 2 + l * 0.35, fmt: (v) => `+${v}% Defesa`, cap: 25 },
  { k: 'crit', pre: 'Preciso', suf: 'de Arquimedes', roll: (l) => 2 + l * 0.3, fmt: (v) => `+${v}% Crítico`, cap: 20 },
  { k: 'critDmg', pre: 'Letal', suf: 'de Aquiles', roll: (l) => 10 + l * 2, fmt: (v) => `+${v}% Dano Crítico` },
  { k: 'aspd', pre: 'Frenético', suf: 'do Relâmpago', roll: (l) => 4 + l * 0.4, fmt: (v) => `+${v}% Vel. de Ataque`, cap: 25 },
  { k: 'speed', pre: 'Veloz', suf: 'de Hermes', roll: (l) => 4 + l * 0.3, fmt: (v) => `+${v}% Vel. de Movimento`, cap: 20 },
  { k: 'leech', pre: 'Vampírico', suf: 'de Lâmia', roll: (l) => 1 + l * 0.12, fmt: (v) => `${v}% Roubo de Vida`, cap: 8 },
  { k: 'gold', pre: 'Dourado', suf: 'de Midas', roll: (l) => 10 + l * 2, fmt: (v) => `+${v}% Dracmas` },
  { k: 'mf', pre: 'Afortunado', suf: 'de Tique', roll: (l) => 8 + l * 1.5, fmt: (v) => `+${v}% Achar Itens Mágicos` },
  { k: 'fury', pre: 'Furioso', suf: 'de Ares', roll: (l) => 10 + l * 1.5, fmt: (v) => `+${v}% Ganho de Fúria` },
  { k: 'thorns', pre: 'Espinhoso', suf: 'da Medusa', roll: (l) => 3 + l * 1.2, fmt: (v) => `Reflete ${v} de dano` },
  { k: 'burn', pre: 'Ardente', suf: 'de Prometeu', roll: (l) => 5 + l * 0.6, fmt: (v) => `${v}% chance de Queimar`, cap: 40 },
];

// IDEIAS: legendary/epic powers that rewrite how you fight (the core innovation).
export const IDEAS = {
  eterno: { name: 'Eterno Retorno', author: 'Nietzsche', desc: 'Seus socos retornam: cada jab ecoa um 2º golpe fantasma.' },
  maca: { name: 'Maçã de Newton', author: 'Newton', desc: 'Ao aterrissar de uma voadora, gera uma onda de gravidade.' },
  bobina: { name: 'Bobina de Tesla', author: 'Tesla', desc: 'Golpes críticos disparam raios em cadeia em 2 inimigos.' },
  pedra: { name: 'Pedra Filosofal', author: 'Paracelso', desc: 'Todo golpe tem 20% de chance de transmutar dracmas.' },
  cogito: { name: 'Cogito, Ergo Sum', author: 'Descartes', desc: 'Penso, logo existo: 1x por fase, renasce com 60% de vida.' },
  caverna: { name: 'Sombra da Caverna', author: 'Platão', desc: 'O finalizador invoca sua sombra, que repete o golpe.' },
  navalha: { name: 'Navalha de Occam', author: 'Ockham', desc: 'O 1º golpe em inimigos com vida cheia causa dano triplo.' },
  barril: { name: 'Barril de Diógenes', author: 'Diógenes', desc: 'O especial dura o dobro e puxa inimigos para você.' },
  fogo: { name: 'Fogo de Heráclito', author: 'Heráclito', desc: 'Tudo flui: o finalizador do combo lança uma bola de fogo.' },
  harmonia: { name: 'Harmonia das Esferas', author: 'Pitágoras', desc: 'A cada 10 golpes no combo, cura 6% da vida.' },
};
const IDEA_KEYS = Object.keys(IDEAS);

const LEGENDARY_NAMES = {
  weapon: ['Punhos do Logos', 'Cestus de Teseu', 'Manoplas da Razão Pura'],
  head: ['Coroa do Rei-Filósofo', 'Elmo de Atena', 'Louros de Olímpia'],
  body: ['Manto de Zenão', 'Toga do Senado Eterno', 'Couraça de Leônidas'],
  feet: ['Sandálias Aladas', 'Passos de Aristóteles (Peripatéticos)', 'Botas do Eterno Retorno'],
  relic: ['Olho de Hórus', 'Tábua de Esmeralda', 'Mecanismo de Antikythera'],
};

let uid = 1;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function rollRarity(mult = 1, minRarity = 0) {
  // mult > 1 shifts weight away from common (style rank + magic find)
  const w = RARITIES.map((r, i) => (i === 0 ? r.weight / mult : r.weight * Math.pow(mult, 0.6 + i * 0.25)));
  for (let i = 0; i < minRarity; i++) w[i] = 0;
  const total = w.reduce((a, b) => a + b, 0);
  let x = Math.random() * total;
  for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; }
  return 0;
}

export function generateItem(ilvl, rarity, slot = pick(SLOTS)) {
  const R = RARITIES[rarity];
  const base = pick(BASES[slot]);
  const item = { id: uid++ + '-' + Date.now().toString(36), slot, base, rarity, ilvl, stats: {}, idea: null };
  // implicit stat by slot
  const imp = {
    weapon: { atk: Math.round(3 + ilvl * 1.3) },
    head: { hp: Math.round(12 + ilvl * 7) },
    body: { hp: Math.round(8 + ilvl * 5), def: Math.round(2 + ilvl * 0.3) },
    feet: { speed: Math.round(2 + ilvl * 0.15), def: Math.round(1 + ilvl * 0.2) },
    relic: { crit: Math.round(1 + ilvl * 0.15), fury: Math.round(5 + ilvl) },
  }[slot];
  const qual = 1 + rarity * 0.15;
  for (const k in imp) item.stats[k] = Math.round(imp[k] * qual * rnd(0.85, 1.15));
  const n = Math.round(rnd(R.affixes[0], R.affixes[1]));
  const pool = [...AFFIXES].sort(() => Math.random() - 0.5).slice(0, n);
  for (const a of pool) {
    let v = Math.round(a.roll(ilvl) * rnd(0.7, 1.15) * (1 + rarity * 0.08));
    if (a.cap) v = Math.min(a.cap, v);
    item.stats[a.k] = (item.stats[a.k] || 0) + Math.max(1, v);
  }
  if (rarity === 4 || (rarity === 3 && Math.random() < 0.5) || (slot === 'relic' && rarity >= 2 && Math.random() < 0.35)) {
    item.idea = pick(IDEA_KEYS);
  }
  // name
  if (rarity === 4) item.name = pick(LEGENDARY_NAMES[slot]);
  else if (rarity === 0) item.name = base;
  else {
    const p = pool[0], q = pool[1];
    item.name = `${base}${p ? ' ' + p.pre : ''}${q && rarity >= 2 ? ' ' + q.suf : ''}`;
  }
  item.power = itemPower(item);
  return item;
}

const WEIGHT = { atk: 3, hp: 0.35, def: 2.2, crit: 2.5, critDmg: 0.6, aspd: 1.8, speed: 1.4, leech: 4, gold: 0.4, mf: 0.5, fury: 0.5, thorns: 0.8, burn: 1.2 };
export function itemPower(item) {
  let p = 0;
  for (const k in item.stats) p += (WEIGHT[k] || 1) * item.stats[k];
  if (item.idea) p += 40 + item.ilvl * 2;
  return Math.round(p);
}

export function statLine(k, v) {
  const a = AFFIXES.find((x) => x.k === k);
  return a ? a.fmt(v) : `${k} ${v}`;
}

// stat totals for a hero (base + level + gear)
export function computeStats(hero, save) {
  const lvl = save.level;
  const st = {
    maxHp: Math.round(hero.stats.hp + (lvl - 1) * 14),
    atk: hero.stats.atk + (lvl - 1) * 2.2,
    def: 0, crit: hero.stats.crit, critDmg: 50, aspd: 0, speed: 0, leech: 0, gold: 0, mf: 0, fury: 0, thorns: 0, burn: 0,
    ideas: new Set(),
  };
  for (const slot of SLOTS) {
    const it = save.equipped[slot];
    if (!it) continue;
    for (const k in it.stats) {
      if (k === 'hp') st.maxHp += it.stats[k];
      else st[k] = (st[k] || 0) + it.stats[k];
    }
    if (it.idea) st.ideas.add(it.idea);
  }
  st.def = Math.min(60, st.def);
  st.crit = Math.min(60, st.crit);
  st.aspd = Math.min(50, st.aspd);
  st.speed = Math.min(40, st.speed);
  st.atk = Math.round(st.atk);
  st.speedMul = hero.stats.speed * (1 + st.speed / 100);
  return st;
}

// gear tints for the paper-doll hero
export function applyGearToLook(look, save) {
  const L = { ...look };
  const eq = save.equipped;
  const col = (it) => it && ['#a8a8a8', '#4a8ae8', '#e8c030', '#a850e8', '#ff8a1f'][it.rarity];
  if (eq.weapon) L.gloves = col(eq.weapon);
  if (eq.head) L.headgear = { type: { 'Coroa de Louros': 'wreath', 'Elmo Hoplita': 'cap', 'Faixa do Ginásio': 'band', 'Capuz do Eremita': 'hood', 'Chapéu de Alquimista': 'wizard' }[eq.head.base] || 'crown', color: col(eq.head) };
  if (eq.body && eq.body.rarity >= 1) L.sash = col(eq.body);
  if (eq.feet) L.shoes = col(eq.feet);
  if (eq.relic && eq.relic.rarity >= 2) L.belt = col(eq.relic);
  return L;
}
