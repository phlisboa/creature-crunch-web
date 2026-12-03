// 5 stages. Each wave locks the camera until cleared (classic belt-scroller rhythm).
// spawn entries: [type, count] ; 'rival' pulls a stored rival if any.

export const STAGES = [
  {
    id: 1, name: 'Ágora Neon', sub: 'Atenas, sempre', boss: 'pitagoras', length: 4400, ilvl: 3,
    theme: { sky: ['#1a0b2e', '#4a1a5e', '#ff4f8b'], far: '#2a1440', mid: '#3a2050', wall: '#4b2c5e', trim: '#ff4fd8', neon: ['#ff4fd8', '#4fe3ff', '#ffe14f'], floor: '#3a3048', floor2: '#2e263a', line: '#58486a', style: 'agora' },
    music: { id: 's1', track: 'main', offset: 0, seed: 11, bpm: 132, root: 45, scale: 'dorian', prog: [0, 0, 5, 6] },
    waves: [
      { x: 700, spawn: [['sofista', 3]] },
      { x: 1500, spawn: [['sofista', 3], ['cetico', 1]] },
      { x: 2300, spawn: [['sofista', 2], ['niilista', 2], ['rival', 1]] },
      { x: 3100, spawn: [['dogmatico', 1], ['sofista', 3]] },
    ],
  },
  {
    id: 2, name: 'Laboratório Alquímico', sub: 'Basileia, 1527', boss: 'paracelso', length: 4600, ilvl: 8,
    theme: { sky: ['#06130e', '#0f2a1e', '#1f5a3a'], far: '#0f2018', mid: '#1a3226', wall: '#3a2e22', trim: '#7cff6a', neon: ['#7cff6a', '#ffb43a', '#c46bff'], floor: '#2e2a22', floor2: '#26221c', line: '#4a4232', style: 'lab' },
    music: { id: 's2', track: 'main', offset: 30, seed: 23, bpm: 126, root: 43, scale: 'phryg', prog: [0, 1, 0, 6] },
    waves: [
      { x: 700, spawn: [['sofista', 3], ['cetico', 1]] },
      { x: 1500, spawn: [['niilista', 3], ['sofista', 1]] },
      { x: 2300, spawn: [['dogmatico', 1], ['cetico', 2], ['rival', 1]] },
      { x: 3200, spawn: [['sofista', 2], ['niilista', 2], ['dogmatico', 1]] },
    ],
  },
  {
    id: 3, name: 'Pomar da Gravidade', sub: 'Woolsthorpe, 1666', boss: 'newton', length: 4800, ilvl: 14,
    theme: { sky: ['#2a1a3a', '#c85a3a', '#ffc46a'], far: '#5a3040', mid: '#6a3a30', wall: '#8a4a32', trim: '#ffd27a', neon: ['#ff5a3a', '#ffd27a', '#7aff8a'], floor: '#5a6a3a', floor2: '#4e5c32', line: '#7a8a4a', style: 'orchard' },
    music: { id: 's3', track: 'main', offset: 58, seed: 37, bpm: 138, root: 48, scale: 'major', prog: [0, 3, 4, 5] },
    waves: [
      { x: 700, spawn: [['sofista', 3], ['niilista', 1]] },
      { x: 1500, spawn: [['cetico', 2], ['dogmatico', 1]] },
      { x: 2300, spawn: [['niilista', 3], ['sofista', 2], ['rival', 1]] },
      { x: 3300, spawn: [['dogmatico', 2], ['cetico', 2]] },
    ],
  },
  {
    id: 4, name: 'Palácio de Inverno', sub: 'São Petersburgo, 1916', boss: 'rasputin', length: 5000, ilvl: 20,
    theme: { sky: ['#050a1a', '#10204a', '#3a5a9a'], far: '#18284a', mid: '#22345a', wall: '#2e4a6e', trim: '#e8d27a', neon: ['#e8d27a', '#9ad8ff', '#ff6a6a'], floor: '#c8d4e8', floor2: '#b4c2dc', line: '#9aa8c4', style: 'winter' },
    music: { id: 's4', track: 'main', offset: 14, seed: 41, bpm: 144, root: 40, scale: 'harm', prog: [0, 5, 3, 4] },
    waves: [
      { x: 700, spawn: [['niilista', 3], ['cetico', 1]] },
      { x: 1600, spawn: [['dogmatico', 2], ['sofista', 2]] },
      { x: 2500, spawn: [['niilista', 2], ['cetico', 2], ['rival', 2]] },
      { x: 3400, spawn: [['dogmatico', 2], ['niilista', 2], ['sofista', 2]] },
    ],
  },
  {
    id: 5, name: 'O Abismo', sub: 'Sils-Maria, além do bem e do mal', boss: 'nietzsche', length: 5200, ilvl: 27,
    theme: { sky: ['#0a0004', '#3a0614', '#a01a2a'], far: '#1a0610', mid: '#2a0a14', wall: '#1e1418', trim: '#ff3a4a', neon: ['#ff3a4a', '#ffffff', '#ff9a3a'], floor: '#2a2024', floor2: '#221a1e', line: '#3e2e34', style: 'abyss' },
    music: { id: 's5', track: 'main', offset: 44, seed: 53, bpm: 150, root: 38, scale: 'minor', prog: [0, 5, 6, 4] },
    waves: [
      { x: 700, spawn: [['niilista', 3], ['dogmatico', 1]] },
      { x: 1600, spawn: [['cetico', 3], ['sofista', 3]] },
      { x: 2500, spawn: [['dogmatico', 2], ['niilista', 3], ['rival', 3]] },
      { x: 3500, spawn: [['dogmatico', 2], ['cetico', 2], ['niilista', 2]] },
    ],
  },
];

export const WALK_TOP = 352;
export const WALK_BOTTOM = 524;
