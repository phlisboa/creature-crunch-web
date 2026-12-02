// Heroes, enemies and bosses. All historical figures here died long ago (public domain persons),
// portrayed as respectful cartoon parodies.

export const HEROES = {
  diogenes: {
    id: 'diogenes', name: 'Diógenes', title: 'O Cínico de Sínope', era: '412–323 a.C.',
    blurb: 'Morava num barril e procurava, com uma lanterna, um homem honesto. Brigão de rua nato.',
    special: { name: 'Rolo do Barril', desc: 'Gira dentro do barril atropelando todos ao redor.' },
    stats: { hp: 120, atk: 11, speed: 1.0, crit: 5 },
    look: {
      skin: '#c98d5a', hair: '#9a948c', hairStyle: 'sides', beard: 'long', beardColor: '#b8b2a8', brow: '#6a645c',
      shirt: '#c9b48a', sleeves: 'none', robe: true, robeColor: '#b49c70', robeLen: 13, pants: '#c98d5a', shoes: '#6b4a2a',
      gloves: '#c98d5a', belt: '#6b4a2a', lantern: true,
    },
  },
  hypatia: {
    id: 'hypatia', name: 'Hipátia', title: 'A Matemática de Alexandria', era: 'c. 355–415',
    blurb: 'Astrônoma, matemática e filósofa. Calcula a trajetória exata do seu chute.',
    special: { name: 'Órbita Celeste', desc: 'Astrolábios orbitam ao seu redor, cortando inimigos.' },
    stats: { hp: 100, atk: 10, speed: 1.15, crit: 12 },
    look: {
      skin: '#b07850', hair: '#1e1410', hairStyle: 'bun', brow: '#1e1410',
      shirt: '#e8e4f0', sleeves: 'short', robe: true, robeColor: '#4a6fd0', robeLen: 16, pants: '#b07850', shoes: '#c9a24a',
      gloves: '#b07850', belt: '#c9a24a', headgear: { type: 'band', color: '#e8c24a' }, sash: '#4a6fd0',
    },
  },
  tesla: {
    id: 'tesla', name: 'Tesla', title: 'O Mago da Eletricidade', era: '1856–1943',
    blurb: 'Inventor visionário. Cada soco carrega alguns milhares de volts.',
    special: { name: 'Bobina Viva', desc: 'Descarga elétrica em cadeia que atinge toda a tela.' },
    stats: { hp: 105, atk: 12, speed: 1.05, crit: 8 },
    look: {
      skin: '#e0b48e', hair: '#16121a', hairStyle: 'slick', mustache: true, brow: '#16121a',
      shirt: '#23232e', sleeves: 'long', pants: '#1c1c26', shoes: '#0e0e12', gloves: '#e8e8e8', belt: null, tie: '#8a2030',
    },
  },
};

// enemy archetypes ("schools of bad thinking")
export const ENEMIES = {
  sofista: {
    name: 'Sofista', hp: 40, atk: 6, speed: 70, xp: 12, gold: [2, 7], reach: 34, poise: 0, ai: 'brawler',
    looks: [
      { skin: '#d9a77c', hair: '#3a2416', hairStyle: 'short', shirt: '#b03a3a', sleeves: 'short', robe: true, robeColor: '#e6dcc8', robeLen: 11, pants: '#3a3a52', shoes: '#222', gloves: '#d9a77c', belt: '#222' },
      { skin: '#8d5a3a', hair: '#111', hairStyle: 'mohawk', shirt: '#2f8a5a', sleeves: 'none', pants: '#2a2a3a', shoes: '#111', gloves: '#8d5a3a', belt: '#c9a24a' },
      { skin: '#e8c0a0', hair: '#b04a1a', hairStyle: 'short', shirt: '#d07a20', sleeves: 'short', pants: '#24304a', shoes: '#333', gloves: '#e8c0a0', headgear: { type: 'cap', color: '#2a2a2a' } },
    ],
  },
  niilista: {
    name: 'Niilista', hp: 32, atk: 9, speed: 115, xp: 15, gold: [3, 8], reach: 30, poise: 0, ai: 'dasher',
    looks: [
      { skin: '#e8dcd0', hair: '#111', hairStyle: 'short', shirt: '#18181e', sleeves: 'long', pants: '#101014', shoes: '#000', gloves: '#18181e', headgear: { type: 'beanie', color: '#3a3a44' }, brow: '#000' },
      { skin: '#c8a888', hair: '#5a1a5a', hairStyle: 'mohawk', shirt: '#2a1a2e', sleeves: 'long', pants: '#141018', shoes: '#000', gloves: '#2a1a2e' },
    ],
  },
  dogmatico: {
    name: 'Dogmático', hp: 130, atk: 14, speed: 48, xp: 35, gold: [8, 18], reach: 42, poise: 3, ai: 'brute', s: 1.28,
    looks: [
      { s: 1.28, wide: 1.3, thick: 1.25, fist: 1.2, skin: '#c08860', hair: '#222', hairStyle: 'bald', beard: 'short', beardColor: '#2a1a10', shirt: '#6a2a1a', sleeves: 'none', pants: '#3a2a1a', shoes: '#1a1010', gloves: '#5a4a3a', belt: '#c9a24a' },
      { s: 1.28, wide: 1.3, thick: 1.25, fist: 1.2, skin: '#7a4a30', hair: '#222', hairStyle: 'bald', shirt: '#30406a', sleeves: 'none', robe: true, robeColor: '#30406a', pants: '#222', shoes: '#111', gloves: '#5a4a3a', belt: '#aaa' },
    ],
  },
  cetico: {
    name: 'Cético', hp: 36, atk: 7, speed: 75, xp: 14, gold: [3, 9], reach: 30, poise: 0, ai: 'thrower',
    looks: [
      { skin: '#d8b090', hair: '#444', hairStyle: 'short', shirt: '#5a5a3a', sleeves: 'long', robe: true, robeColor: '#5a5a3a', robeLen: 18, pants: '#3a3a2a', shoes: '#222', gloves: '#d8b090', headgear: { type: 'hood', color: '#4a4a30' } },
      { skin: '#a87850', hair: '#444', hairStyle: 'short', shirt: '#3a5a6a', sleeves: 'long', robe: true, robeColor: '#3a5a6a', robeLen: 18, pants: '#2a3a4a', shoes: '#222', gloves: '#a87850', headgear: { type: 'hood', color: '#2a4a5a' } },
    ],
  },
};

export const BOSSES = {
  pitagoras: {
    name: 'Pitágoras', title: 'O Senhor dos Números', hp: 520, atk: 13, speed: 70, xp: 300, gold: [80, 120], reach: 40, poise: 4,
    moves: ['combo', 'spread', 'dash', 'combo', 'spread'], quote: 'Tudo é número... inclusive a sua derrota!',
    proj: 'triangle',
    look: { s: 1.15, skin: '#d8a880', hair: '#e8e8e8', hairStyle: 'sides', beard: 'long', beardColor: '#f0f0f0', shirt: '#f2f0e8', sleeves: 'short', robe: true, robeColor: '#f2f0e8', robeLen: 20, pants: '#d8a880', shoes: '#8a6a3a', gloves: '#d8a880', headgear: { type: 'wreath', color: '#3aa040' }, sash: '#7a3ac0' },
  },
  paracelso: {
    name: 'Paracelso', title: 'O Alquimista Rebelde', hp: 760, atk: 16, speed: 72, xp: 450, gold: [120, 180], reach: 40, poise: 4,
    moves: ['combo', 'potion', 'potion', 'dash', 'heal'], quote: 'A dose faz o veneno. E eu trouxe uma dose cavalar!',
    proj: 'potion',
    look: { s: 1.15, skin: '#e0b090', hair: '#5a3a1a', hairStyle: 'short', beard: 'short', beardColor: '#5a3a1a', shirt: '#8a1a1a', sleeves: 'long', robe: true, robeColor: '#6a1010', robeLen: 18, pants: '#3a1010', shoes: '#2a1a0a', gloves: '#3a2a1a', headgear: { type: 'fez', color: '#a02020' }, belt: '#c9a24a' },
  },
  newton: {
    name: 'Isaac Newton', title: 'O Gravitacional', hp: 1000, atk: 19, speed: 78, xp: 650, gold: [160, 240], reach: 42, poise: 5,
    moves: ['combo', 'apples', 'dash', 'apples', 'slam'], quote: 'Toda ação tem uma reação igual e oposta. Prepare-se para a minha!',
    proj: 'apple',
    look: { s: 1.15, skin: '#ecc8a8', hair: '#e8e0d0', hairStyle: 'wig', shirt: '#3a2a4a', sleeves: 'long', pants: '#2a1a3a', shoes: '#111', gloves: '#f0f0f0', belt: null, robe: true, robeColor: '#3a2a4a', robeLen: 12, tie: '#f0f0f0' },
  },
  rasputin: {
    name: 'Rasputin', title: 'O Monge Imortal', hp: 1250, atk: 22, speed: 82, xp: 900, gold: [220, 320], reach: 42, poise: 6, revive: true,
    moves: ['combo', 'orb', 'dash', 'grab', 'orb', 'summon'], quote: 'Veneno, balas, rio gelado... e agora VOCÊ? Hahaha!',
    proj: 'orb',
    look: { s: 1.22, skin: '#e0c0a0', hair: '#141010', hairStyle: 'long', beard: 'long', beardColor: '#141010', shirt: '#121014', sleeves: 'long', robe: true, robeColor: '#121014', robeLen: 22, pants: '#121014', shoes: '#000', gloves: '#e0c0a0', belt: '#6a5a2a', brow: '#000' },
  },
  nietzsche: {
    name: 'Nietzsche', title: 'O Martelo do Abismo', hp: 1700, atk: 26, speed: 88, xp: 1400, gold: [350, 500], reach: 44, poise: 7,
    moves: ['combo', 'abyss', 'dash', 'slam', 'summon', 'abyss', 'spread'], quote: 'Quando você olha muito tempo para o abismo... o abismo te dá um soco.',
    proj: 'abyss',
    look: { s: 1.22, skin: '#e8c8a8', hair: '#3a2a1a', hairStyle: 'short', mustache: 'huge', beardColor: '#3a2a1a', shirt: '#2a2a30', sleeves: 'long', pants: '#22222a', shoes: '#0a0a0a', gloves: '#2a2a30', tie: '#5a1010', brow: '#2a1a0a' },
  },
};

const RIVAL_NAMES = ['Zé Retórica', 'Biscoito Sofista', 'Marreta Dogma', 'Tião Paradoxo', 'Chico Falácia', 'Dona Antítese', 'Nico Niilismo', 'Lelé Silogismo', 'Juca Dialética', 'Toninho Sofisma'];
const RIVAL_TITLES = ['Ladrão de Dracmas', 'Que Te Nocauteou', 'Rei da Quebrada', 'O Arrogante', 'Fura-Olho'];
export function rivalName() {
  return {
    name: RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)],
    title: RIVAL_TITLES[Math.floor(Math.random() * RIVAL_TITLES.length)],
  };
}
