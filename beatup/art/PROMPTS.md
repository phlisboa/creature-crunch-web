# Prompts de animação dos heróis (Philosofist)

Cada imagem = **uma ação** de **um herói**, com vários quadros em grade, fundo verde puro.
O jogo recorta tudo sozinho (`tools/slice_anim.py`) e troca a animação procedural pelos quadros desenhados.
Ação que ainda não tem imagem continua funcionando com a animação procedural.

## Onde salvar

```
C:\Users\PhLis\Desktop\Port - Crunch\Philosofist-arte\diogenes\correr.png
C:\Users\PhLis\Desktop\Port - Crunch\Philosofist-arte\hypatia\correr.png
C:\Users\PhLis\Desktop\Port - Crunch\Philosofist-arte\tesla\correr.png
```

Use **exatamente** os nomes da tabela (`parado`, `andar`, `correr`, `pulo`, `combo`, `aereo`, `dano`, `levantar`, `agarrao`, `especial`, `vitoria`).
PNG, JPG ou WEBP servem. Se a IA errar metade dos quadros, gere em duas partes: `correr.png` (quadros 1 a 4) e `correr_2.png` (quadros 5 a 8). O recorte junta as partes na ordem.

## Qual ferramenta usar

1. **Gemini (Nano Banana Pro)**: a melhor opção, porque aceita a **imagem de referência**. Anexe sempre `<heroi>_referencia.png` (está na Biblioteca do projeto, pasta `philosofist/referencias`) e cole o prompt.
2. **Bing Image Creator / Canva**: não aceitam referência, então a consistência cai. Use só se o Gemini acabar.

Dicas que mais fazem diferença:
- **Uma ação por imagem.** Grades de 6 a 8 quadros funcionam; acima de 8 a IA começa a misturar poses.
- Se um quadro sair errado, peça no mesmo chat: *"Same sheet, keep everything identical, but redo frame 3 so that ..."*.
- Depois que um herói tiver um `correr.png` bom, **anexe-o junto com a referência** nos próximos prompts desse herói. Isso trava o estilo.
- Peça a proporção indicada (16:9 para 4x2, 3:2 para 3x2, 1:1 para 2x2).

## Ordem de prioridade

1. `correr` · 2. `pulo` · 3. `andar` · 4. `parado` · 5. `combo` · 6. `aereo` · 7. `dano` · 8. `levantar` · 9. `agarrao` · 10. `especial` · 11. `vitoria`

São 11 imagens por herói (33 no total). Só as 4 primeiras já mudam a cara do jogo.

---

## Bloco base (vai no início de TODO prompt)

Troque `[HERÓI]` pelo bloco do personagem logo abaixo.

```
Use the attached image as the exact character reference: same person, same face, same hair, same outfit, same colors, same body proportions and the same hand-painted illustration style (detailed painted 2D game sprite, clean dark ink outline, soft painterly shading, 1990s Japanese RPG painted-sprite look). [HERÓI]

Create a SPRITE SHEET for a 2D side-scrolling beat 'em up. Rules for every frame:
- full body visible, character facing RIGHT, side view (3/4 profile), exactly the same size and scale in every frame
- every frame drawn standing on the same invisible ground line of its row (do NOT draw jump height; only the body pose changes)
- frames arranged in a clean grid, read left to right then top to bottom, with wide empty gaps so no frame touches or overlaps another
- flat pure chroma green background (#00FF00) everywhere, no floor shadow, no scenery, no text, no numbers, no frame borders, no motion lines
- smooth, readable animation: each frame is a clear in-between of the previous one, strong silhouettes, exaggerated dynamic poses like a fighting game
```

### Blocos de herói

**Diógenes**
```
The character is Diogenes: muscular old Greek philosopher, bald top with long wild grey hair and long grey beard, tanned skin, ragged cream linen tunic over one shoulder, rope belt, bandaged fists, leather sandals, a small bronze oil lamp with a flame hanging from his belt (keep the lamp in every frame).
```

**Hipátia**
```
The character is Hypatia of Alexandria: athletic young woman, dark hair in a bun with a gold headband, tanned skin, white sleeveless Greek dress with a deep-blue sash and gold-trimmed blue apron with a round astrolabe emblem, gold belt, leather sandals. Graceful martial-arts style, like a dancer who fights.
```

**Tesla**
```
The character is Nikola Tesla: slim tall man, slicked-back black hair, thin mustache, black three-piece suit with long tailcoat, white shirt, white gloves, black shoes. Blue electric sparks crackle around his gloved fists in every frame (small, close to the hands only).
```

---

## Prompts por ação

Cole: **bloco base + bloco do herói + o texto da ação**.

### 1. `correr` (8 quadros, grade 4x2, 16:9)
```
Action: RUN CYCLE, 8 frames, grid of 4 columns x 2 rows, seamless loop (frame 8 flows back into frame 1).
Strong forward lean, fists pumping, opposite arm and leg, long strides, hair and clothes trailing behind.
1) right foot contact, heel strikes far in front, left arm forward
2) down: body lowest, right knee bent absorbing weight
3) passing: left leg swings past the right, body rising
4) up / flight: both feet off the ground, body highest, legs fully spread
5) left foot contact, heel strikes far in front, right arm forward
6) down: body lowest, left knee bent
7) passing: right leg swings past the left
8) up / flight: both feet off the ground, legs spread
```

### 2. `pulo` (6 quadros, grade 3x2, 3:2)
```
Action: JUMP, 6 frames, grid of 3 columns x 2 rows, in this exact order:
1) anticipation: deep crouch, knees bent, arms pulled back, ready to spring
2) takeoff: body fully stretched upward, toes leaving the ground, arms thrown up
3) rising: knees coming up, arms up, hair and clothes dragged downward
4) apex: tucked pose, knees high near the chest, fists in guard, clothes floating
5) falling: legs extending down to land, arms out for balance, hair and clothes flying upward
6) landing: deep squat absorbing the impact, one hand almost touching the ground
```

### 3. `andar` (8 quadros, grade 4x2, 16:9)
```
Action: WALK CYCLE in fighting guard, 8 frames, grid of 4 columns x 2 rows, seamless loop.
Confident street-fighter walk, fists up in guard, slight body bob.
1) right foot contact 2) down 3) passing 4) up 5) left foot contact 6) down 7) passing 8) up
```

### 4. `parado` (6 quadros, grade 3x2, 3:2)
```
Action: IDLE FIGHTING STANCE breathing loop, 6 frames, grid of 3 columns x 2 rows, seamless loop.
Same guard stance in all frames; only subtle motion: chest rising and falling, shoulders and fists bobbing slightly, hair and cloth swaying. Feet stay planted in the same place.
```

### 5. `combo` (8 quadros, grade 4x2, 16:9)
```
Action: 4-HIT COMBO, 8 frames, grid of 4 columns x 2 rows, in this exact order:
1) jab wind-up: lead fist pulled back slightly
2) jab impact: lead arm fully extended, fast straight punch
3) cross wind-up: hips and shoulders twisted back, rear fist loaded
4) cross impact: rear arm fully extended, body rotated into the punch, back heel lifted
5) uppercut wind-up: crouched low, fist near the hip
6) uppercut impact: exploding upward, fist high above the head, body stretched, front foot lifting
7) kick wind-up: knee raised high, chambered
8) kick impact: powerful side kick, leg fully extended straight forward at chest height
```

### 6. `aereo` (6 quadros, grade 3x2, 3:2)
```
Action: AIR KICK and RUNNING ATTACK, 6 frames, grid of 3 columns x 2 rows, in this exact order:
1) flying kick start: in the air, knee chambered
2) flying kick impact: in the air, leg fully extended diagonally down-forward, body leaning back
3) flying kick hold: same kick, slightly relaxed, clothes trailing
4) running attack start: leaning far forward mid-sprint, shoulder lowered
5) running attack impact: shoulder charge / lunging punch with full body weight, rear leg extended behind
6) running attack follow-through: skidding, body still leaning forward
```

### 7. `dano` (6 quadros, grade 3x2, 3:2)
```
Action: GETTING HIT and KNOCKED DOWN, 6 frames, grid of 3 columns x 2 rows, in this exact order:
1) light hit: head snapped back, wincing, body bent backward
2) strong hit: doubled over forward clutching the stomach, eyes shut
3) launched: body thrown backward through the air, arms and legs flailing
4) falling: horizontal in the air, back toward the ground
5) bounce: hitting the ground on the back, legs kicked up from the impact
6) lying flat on the back on the ground, knocked out
```

### 8. `levantar` (4 quadros, grade 2x2, 1:1)
```
Action: GETTING UP from the ground, 4 frames, grid of 2 columns x 2 rows, in this exact order:
1) lying on the back, pushing up on one elbow
2) sitting up, one knee bent, hand on the ground
3) kneeling on one knee, rising, shaking the head
4) standing back in fighting guard, determined
```

### 9. `agarrao` (6 quadros, grade 3x2, 3:2)
```
Action: GRAB, KNEE and THROW (the opponent is NOT drawn, only our character), 6 frames, grid of 3 columns x 2 rows:
1) grabbing: both arms reaching forward at shoulder height, hands clenched as if holding someone by the collar
2) knee strike wind-up: still holding with both hands, knee pulled back
3) knee strike impact: knee driven up and forward at stomach height, still holding
4) throw start: twisting the torso, arms pulling to the side
5) throw middle: body spinning, arms swinging overhead
6) throw release: arms extended forward after hurling, follow-through
```

### 10. `especial` (8 quadros, grade 4x2, 16:9)

**Diógenes** (Rolo do Barril):
```
Action: SPECIAL MOVE "BARREL ROLL", 8 frames, grid of 4 columns x 2 rows, seamless loop:
Diogenes inside a big old wooden barrel (only head, beard and fists sticking out), spinning like a tornado. Frames show the barrel rotating through a full turn: front, three-quarter, side, back, other side, etc. Lamp flame trailing. Dust kicked at the bottom of the barrel in frames 2, 4, 6, 8.
```

**Hipátia** (Órbita Celeste):
```
Action: SPECIAL MOVE "CELESTIAL ORBIT", 8 frames, grid of 4 columns x 2 rows:
1-2) she raises both arms, a glowing golden astrolabe appears above her open hands
3-6) she spins gracefully on one foot, dress flaring, arms open, glowing blue geometric circles and star symbols around her body
7-8) she points forward, commanding, arms extended, light fading
```

**Tesla** (Bobina Viva):
```
Action: SPECIAL MOVE "LIVING COIL", 8 frames, grid of 4 columns x 2 rows:
1-2) he crouches and charges, both fists crackling with growing blue electricity
3-4) he rises with arms spread wide, his whole body outlined in blue electric glow, coat tails lifting
5-6) arms thrust forward, massive blue lightning bolts blasting from both gloves
7-8) recovery: smoke rising from the gloves, straightening his tie, confident smirk
```

### 11. `vitoria` (4 quadros, grade 2x2, 1:1)
```
Action: VICTORY POSE loop, 4 frames, grid of 2 columns x 2 rows:
1) fist raised to the sky 2) fist pumping higher, laughing 3) arms crossed, proud 4) back to fist raised.
```
Variação por herói (acrescente ao final):
- Diógenes: *"he raises his lamp high as if searching for an honest man."*
- Hipátia: *"she twirls a golden compass and smiles."*
- Tesla: *"small arcs of electricity dance between his fingers."*

---

## Depois de salvar

Me avise no thread. Eu puxo os arquivos do seu PC, rodo

```bash
python3 tools/slice_anim.py diogenes --preview
```

confiro o `_preview.png` (alinhamento e escala), ajusto `art/raw/anim/<heroi>/scale.json` se preciso, e republico a demo.
