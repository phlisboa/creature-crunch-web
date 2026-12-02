import { generateItem } from '../data/items.js';

const KEY = 'philosofist.save.v1';

export function xpForLevel(l) { return Math.round(60 * Math.pow(l, 1.55)); }

function fresh() {
  return {
    hero: 'diogenes',
    level: 1, xp: 0, gold: 0,
    unlocked: 1, cleared: {},
    equipped: { weapon: generateItem(1, 0, 'weapon'), head: null, body: null, feet: null, relic: null },
    bag: [],
    rivals: [],
    stats: { kills: 0, bestStyle: 'D', legendaries: 0 },
    seenIntro: false,
  };
}

let data = null;
export const Save = {
  get() {
    if (data) return data;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (!data || !data.equipped) data = fresh();
    return data;
  },
  write() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: keep in memory */ } },
  reset() { data = fresh(); this.write(); return data; },
  BAG_SIZE: 30,
};
