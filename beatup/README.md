# PHILOSOFIST: Pancadaria Filosófica com Loot

> Título provisório. É um beat 'em up no estilo Double Dragon com loot no estilo Diablo. Os heróis e os chefes são
> filósofos, cientistas e místicos da história. O projeto inteiro (código, pixel art, som e música) é feito com Claude.

## Como rodar

```bash
cd beatup
npm install
npm run dev          # http://localhost:5173
npm run build        # build estático em dist/ (qualquer hospedagem)
npm run build:single # um único HTML autossuficiente em dist-single/
```

**Controles:** setas/WASD movem · **J/Z** soco · **K/X/Espaço** pulo · **L/C** especial · **I** bolsa · **Esc** pausa · **M** som.
Gamepad e toque (joystick virtual no celular) também funcionam.
Toque duas vezes numa direção para correr; ataque correndo para dar uma investida.
Ande contra um inimigo atordoado para agarrá-lo: J dá joelhadas e a 3ª arremessa. Pulo ou direção contrária + J arremessa para trás.

## O que já existe (v0.1)

- **3 heróis jogáveis**: Diógenes (o cínico do barril), Hipátia (matemática de Alexandria) e Tesla (o mago da eletricidade). Cada um tem um especial próprio.
- **5 fases com 5 chefes**: Pitágoras, Paracelso, Isaac Newton, Rasputin (revive uma vez) e Nietzsche. Cada chefe tem golpes próprios e uma 2ª fase de fúria.
- **4 tipos de inimigo** ("escolas do mau pensamento"): Sofista, Niilista (investida), Dogmático (superarmadura e carga) e Cético (arremessa pergaminhos).
- Inimigos **Elite** com afixos (Veloz, Blindado, Vampírico, Ardente).
- Combo de 4 golpes, voadora, corrida com investida, agarrão com joelhada e arremesso (o inimigo arremessado derruba os outros), arma no chão (bastão), ânforas e caixotes quebráveis com comida e loot.
- **Loot estilo Diablo**: 5 raridades, 13 afixos, 5 slots e itens lendários com nome único. O loot aparece com feixe de luz e é pego automaticamente (amigável para o jogador casual).
- **Paper doll**: o equipamento muda a aparência do herói.
- Progressão: XP, nível, bolsa com 30 espaços, venda de itens, "equipar melhores" com um botão e save automático.
- **Arte pintada (v0.2)**: heróis e cenário da Ágora ilustrados no estilo SaGa Frontier 2 simplificado. São 6 poses por personagem, animadas com transformações (inclinação, respiração, quique). Personagens ainda sem arte usam o boneco procedural como reserva.
- Enquanto cada escola inimiga não ganha a sua pintura, os inimigos aparecem como "sombras da caverna" (versões tingidas das artes pintadas).
- **Música**: faixa house/funk de arcade gerada por IA (vidIQ) e tocada em loop. Cada fase começa num trecho diferente, e nos menus a faixa toca abafada (filtro passa-baixa). Os efeitos sonoros continuam sintetizados (WebAudio).

## Movimento e game feel (v0.5)

- **Simulação fixa a 60 Hz com interpolação na renderização** ("Fix Your Timestep"): mesma velocidade e sensação em telas de 60, 120 ou 144 Hz, tempos exatos por quadro e base determinística para o multiplayer com rollback.
- **Aceleração e desaceleração**: arranque em ~4 quadros, derrapagem ao parar de correr, freio forte ao inverter, inclinação de arranque e de frenagem.
- **Buffer de comandos** (7 quadros, ~117 ms): soco, pulo e especial apertados um pouco antes (durante hit-stop, recuperação ou aterrissagem) saem no primeiro quadro possível.
- **Cancelamentos**: depois que o golpe acerta, o especial cancela a qualquer momento e o pulo cancela a partir do ponto de cancelamento do golpe.
- **Pulo com altura variável** (soltar cedo = pulo curto), controle aéreo leve, "hang time" no ápice e queda um pouco mais rápida.
- **Hit-stop com tremor** no atingido, **câmera com trauma** (ruído suave em vez de tremida aleatória) e câmera com antecipação na direção do movimento.
- **Interpolação de poses**: transições suavizadas entre ações de locomoção, crossfade entre quadros pintados, achatamento ao virar.
- **Partículas**: anel de impacto com estilhaços na direção do golpe, anel de poeira ao aterrissar, linhas de velocidade na corrida e na investida, poeira de derrapagem.
- Posições subpixel (sem arredondar) para a arte pintada deslizar sem tremer. **`** ou **F3** mostra o FPS.

## As 3 mecânicas inéditas (o "pitch")

### 1. IDEIAS: o loot reescreve o seu jeito de lutar
Itens Épicos e Lendários carregam uma **Ideia**: um conceito filosófico ou científico que **altera o moveset**, e não apenas os números.

| Ideia | Autor | Efeito |
|---|---|---|
| Eterno Retorno | Nietzsche | cada jab ecoa um 2º golpe fantasma |
| Maçã de Newton | Newton | aterrissar da voadora gera uma onda de gravidade |
| Bobina de Tesla | Tesla | críticos soltam raios em cadeia |
| Pedra Filosofal | Paracelso | os golpes transmutam dracmas |
| Cogito, Ergo Sum | Descartes | revive 1x por fase |
| Sombra da Caverna | Platão | o finalizador invoca a sua sombra |
| Navalha de Occam | Ockham | o 1º golpe em inimigo com vida cheia causa dano triplo |
| Barril de Diógenes | Diógenes | o especial dura o dobro e puxa os inimigos |
| Fogo de Heráclito | Heráclito | o finalizador lança uma bola de fogo |
| Harmonia das Esferas | Pitágoras | cada 10 golpes de combo cura 6% |

Ideias se combinam. Com Eterno Retorno, Bobina e Fogo juntos, o build vira outro jogo.

### 2. ESTILO vira LOOT
Um medidor de estilo (D → C → B → A → S → SS → SSS) premia a **variedade** de golpes, os juggles e os arremessos.
Repetir o mesmo golpe rende pouco, e levar dano derruba o medidor. **O rank atual multiplica a chance e a raridade
do loot** (até 3,2x). O jogador casual ganha loot apertando botão, e o jogador habilidoso ganha loot melhor.

### 3. RIVAIS: o inimigo que te nocauteou lembra de você
Quando um inimigo comum te derruba, ele **rouba parte das suas dracmas, ganha um nome e um título** ("Zé Retórica, o
Arrogante") e foge rindo. Depois ele volta em fases futuras como Rival, mais forte e com coroa. Derrotá-lo devolve o
ouro **em dobro** e garante um item Raro ou melhor. Cada morte vira uma história de vingança.
*No MMO:* rivais poderão "migrar" e invadir o mundo de outros jogadores, com recompensa para quem vingar um amigo.

## Como adicionar um personagem pintado
1. Gere uma folha com 6 poses (grade 3x2: parado, andando, soco, chute, dano, caído), todas viradas para a direita, em fundo verde #00FF00. Salve em `art/raw/<id>_sheet.png`.
   Se só houver 1 a 3 ilustrações avulsas, use `tools/compose_sheet.py` para montar a folha.
2. `python3 tools/slice_sheet.py art/raw/<id>_sheet.png src/assets/art/<id> --height 300`
3. Importe o arquivo em `src/gfx/painted.js` e adicione uma entrada em `PAINTED`. Pronto: o jogo usa a arte no lugar do boneco.

## Animação com muitos quadros por ação (v0.3)
Além das 6 poses, cada herói pode ganhar folhas com vários quadros por ação (correr, pulo, combo, dano...).
Os prompts prontos e os nomes de arquivo estão em [`art/PROMPTS.md`](art/PROMPTS.md).
1. Salve as folhas em `art/raw/anim/<id>/<acao>.png` (fundo verde, uma ação por imagem).
2. `python3 tools/slice_anim.py <id> --preview` gera `src/assets/art/<id>_anim.png/.json`. O jogo carrega sozinho.
3. Ação sem folha continua com a animação procedural: squash & stretch, inclinação, cambalhota na corrida+pulo,
   agachamento antes do pulo, aterrissagem, rastro (after-image), smear nos golpes e poeira nos passos.
4. Todo personagem pintado é desenhado por uma **malha deformável** (Phaser 4 Mesh2D, `src/gfx/skin.js`): a coluna
   curva em vez de o corpo girar inteiro, cabelo, barba e roupa seguem uma mola (inércia e balanço), o peito respira
   e, no golpe, o tronco avança com os pés plantados. Vale também para os quadros novos que entrarem.

## Nota sobre personagens reais
Usamos apenas figuras **históricas falecidas há muito tempo**, retratadas como caricaturas respeitosas e paródicas.
**Evitamos pessoas vivas** e figuras cujo espólio licencia nome e imagem comercialmente (ex.: Albert Einstein, cujos
direitos de imagem são licenciados ativamente). Para pensadores contemporâneos, a recomendação é usar versões
paródicas com nomes alterados ou pedir autorização.

## Roadmap sugerido
1. **v0.2 Polimento**: mais quadros de animação, animações de chefe exclusivas, telas de história entre as fases, balanceamento.
2. **v0.3 Conteúdo**: mais heróis (Hipátia e Tesla com combos próprios, Sócrates, Confúcio, Marie Curie, Paracelso jogável), Ideias lendárias de conjunto (sets), modo Tormento (dificuldades infinitas para farm).
3. **v0.4 Retenção casual**: baú diário, missões, conquistas, codex de pensadores (cada chefe desbloqueia uma ficha educativa).
4. **v0.5 Co-op local e online** (2 a 4 jogadores) com servidor autoritativo (ex.: Colyseus) e salas por fase.
5. **v1.0 MMO-lite**: hub social (a Ágora), troca de itens, rivais compartilhados, ranking de estilo por semana.

## Créditos e licenças
- Código, sprites procedurais e efeitos sonoros: originais, gerados neste projeto.
- Ilustrações: geradas com IA (Canva) para este projeto. Música: gerada com IA (vidIQ) para este projeto.
- Engine: [Phaser 4](https://phaser.io) (licença MIT).
- Fonte: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) de CodeMan38 (SIL Open Font License, uso comercial permitido).
