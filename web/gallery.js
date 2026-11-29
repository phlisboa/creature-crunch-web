// Galeria: capas, mídia, história, elenco, prêmios, críticas e curiosidades do jogo (PT/EN)
(() => {
  const IMG = [
    ['br-capa', 'Capa brasileira (TechToons / MPO), "Dublado em Português"', 'Brazilian box front (TechToons / MPO), "Dubbed in Portuguese"'],
    ['br-contracapa', 'Contracapa brasileira', 'Brazilian box back'],
    ['br-cd-original', 'O CD original brasileiro (MPO Vídeo, fabricado pela Sonopress-Rimo)', 'The original Brazilian CD (MPO Vídeo, made by Sonopress-Rimo)'],
    ['br-supergames-capa', 'Edição Super Games Folha (Folha de S.Paulo)', 'Super Games Folha edition (Folha de S.Paulo newspaper)'],
    ['br-supergames-verso', 'Edição Folha: verso com a configuração mínima', 'Folha edition: back with system requirements'],
    ['br-encarte', 'Edição Folha: encarte de instalação e suporte', 'Folha edition: install and support insert'],
    ['br-cd', 'Edição Folha: o CD', 'Folha edition: the CD'],
    ['us-capa', 'Capa americana (Class6 / TechToons)', 'US box front (Class6 / TechToons)'],
    ['us-contracapa', 'Contracapa americana', 'US box back'],
    ['nl-capa', 'Capa holandesa: Monster Mix (Sugah, 1998)', 'Dutch box front: Monster Mix (Sugah, 1998)'],
    ['nl-contracapa', 'Contracapa holandesa', 'Dutch box back'],
    ['nl-mix', 'Monster Mix (Holanda): arte da tela de instalação do CD', 'Monster Mix (Netherlands): CD setup screen art'],
  ];
  // legendas em holandês (mesma ordem de IMG)
  const IMG_NL = { 'br-capa': 'Braziliaanse voorkant (TechToons / MPO), "Dublado em Português"', 'br-contracapa': 'Braziliaanse achterkant',
    'br-supergames-capa': 'Super Games Folha-uitgave (krant Folha de S.Paulo)', 'br-supergames-verso': 'Folha-uitgave: achterkant met de systeemeisen',
    'br-encarte': 'Folha-uitgave: boekje met installatie en hulp', 'br-cd': 'Folha-uitgave: de cd', 'br-cd-original': 'De originele Braziliaanse cd (MPO Vídeo, gemaakt door Sonopress-Rimo)',
    'nl-capa': 'Nederlandse voorkant: Monster Mix (Sugah, 1998)', 'nl-contracapa': 'Nederlandse achterkant', 'us-capa': 'Amerikaanse voorkant (Class6 / TechToons)',
    'us-contracapa': 'Amerikaanse achterkant', 'nl-mix': 'Monster Mix (Nederland): afbeelding van het installatiescherm van de cd' };
  const TXT = {
    pt: {
      title: 'Galeria', tabs: ['Capas', 'História', 'Elenco', 'Prêmios e críticas', 'Curiosidades', 'Agradecimentos', 'Fontes'], back: 'Voltar', tap: 'Toque numa imagem para ampliar',
      story: `<h4>A história</h4>
<p>Wesley está num dia péssimo. Pedalando debaixo de uma tempestade, ele se abriga num casarão sinistro. Dois braços enormes o jogam para baixo do capacho, e um alçapão leva direto ao laboratório secreto do malvado Dr. Drod.</p>
<p>O "recombobulador genético" do doutor transforma Wesley num meio-garoto, meio-criatura, a última criatura do exército de Drod. Para fugir, ele conta com a ajuda de Brian, um cérebro falante num pote que já foi entregador de pizza.</p>
<p>O único jeito de vencer os monstros que guardam cada cômodo é comer coisas, de ração de gato a móveis, para ganhar poderes de criatura. Os itens ficam guardados... na cueca do Wesley.</p>
<h4>Personagens</h4>
<p><b>Wesley</b>: o garoto que vira monstro (voz original de Martin Short).<br><b>Dr. Drod</b>: o cientista maluco (também Martin Short).<br><b>Brian</b>: o cérebro no pote, parceiro do Wesley (Eugene Levy).<br><b>Os guardiões</b>: criaturas, muitas com um olho no lugar da cabeça, que vigiam os cômodos.</p>`,
      cast: `<h4>Vozes originais (EUA)</h4>
<p><b>Martin Short</b>: Wesley e Dr. Drod<br><b>Eugene Levy</b>: Brian, a Torrada da cozinha e muitos outros</p>
<h4>Equipe</h4>
<p><b>John e Ted Mathot</b>: criação e animação. Os dois vieram de <i>Ren & Stimpy</i>. Ted depois foi para a Pixar, como artista de storyboard em <i>Monstros S.A.</i></p>
<p><b>Ken Segal</b>: roteiro (também escreveu para <i>The Tick</i>)</p>
<p><b>Bill Ungerman</b>, da banda de swing Royal Crown Revue, de Los Angeles: toda a música original</p>
<p><b>Class6 Interactive</b>: estúdio de animação de Hollywood que fazia comerciais, vinhetas e jogos em CD-ROM. O jogo foi financiado pelo grupo de investidores TechToons.</p>
<h4>Versão brasileira</h4>
<p>Lançado no Brasil como <b>Criatura Crunch – O Monstro</b>, totalmente dublado em português. Também saiu em banca, na coleção <b>Super Games Folha</b> da Folha de S.Paulo.</p>
<h4>Versão holandesa</h4>
<p>Lançado na Holanda como <b>Monster Mix</b>, totalmente dublado em holandês. Lá o Wesley se chama <b>Wessel</b> e o Brian se chama <b>Brein</b>. As placas, os livros e os títulos do jogo também foram traduzidos.</p><h4>Dublagem brasileira</h4>
<p><b>Marcelo Campos</b>: Wesley (também o Trunks de <i>Dragon Ball</i> e o Edward Elric de <i>Fullmetal Alchemist</i>)<br><b>Walter Breda</b>: Brian (o Dr. Light de <i>Mega Man</i> e o Sr. Kaiô de <i>Dragon Ball Z</i>)<br><b>Hélio Vaccari</b>: Dr. Drod (o Gandalf de <i>O Senhor dos Anéis</i>)<br><b>Flávio Dias</b> (o Beakman e o Barney)<br><b>Fátima Noya</b> (Gohan e Goten crianças em <i>Dragon Ball Z</i>, a Sango de <i>InuYasha</i>)<br><b>Carlos "Carlinhos" Silveira</b> (o Shaka de <i>Os Cavaleiros do Zodíaco</i>)</p>
<p style="opacity:.8">Fonte: manual em português feito pelo Nightsy.</p>
<h4>Dublagem holandesa</h4>
<p>Adaptação holandesa: <b>The XIIIth production</b>, para a <b>Sugah</b> (1998)<br>Vozes: <b>Boet Schouwink</b> e <b>Erik Kriek</b><br>Talentos vocais: <b>Julie de Bloeme</b> e <b>Tico Andréa</b><br>Estúdio de som: The XIIIth production studio</p>
`,
      awards: `<h4>Prêmio</h4>
<p>🏆 <b>World Animation Celebration 1997</b>: Melhor Direção de Animação em CD-ROM</p>
<h4>O que a crítica disse</h4>
<p><b>The Collection Chamber</b> (Austin Brewer, 2018): "um diamante bruto obscuro". Elogia as vozes e as caretas no estilo <i>Ren & Stimpy</i>, mas avisa que alguns enigmas deixam o jogador sem saber o que fazer. Recomenda para fãs de <i>Ren & Stimpy</i> e de aventuras diferentes.</p>
<p><b>Metzomagic</b> (Gordon Aplin, 2002): ★★★☆☆. "A dublagem é de primeira", e o jogo é "divertido, sem ser memorável". Critica a duração curta e a falta de legendas.</p>
<p>Na época, o jogo vendeu pouco. Hoje tem um público fiel, que o lembra pela animação e pelo humor.</p>`,
      facts: `<ul>
<li>São mais de <b>20.000 desenhos</b> diferentes.</li>
<li>Foi feito em cerca de <b>9 meses</b>, da ideia ao CD final.</li>
<li>Estreou na <b>E3 de 1996</b>, em Los Angeles, e foi vendido por pouco tempo nas lojas CompUSA.</li>
<li>A <b>Universal Cartoon Studios</b> comprou os direitos para fazer um desenho animado, mas desistiu depois de anos de desenvolvimento.</li>
<li>Saiu na Holanda como <b>Monster Mix</b> e no Brasil como <b>Criatura Crunch – O Monstro</b>.</li>
<li>A Class6 tinha mais quatro jogos em produção quando fechou. Nenhum foi terminado.</li>
<li>Configuração mínima no Brasil: 486/66, CD-ROM de velocidade dupla, 16 MB de RAM, vídeo 640x480 e Windows 95.</li>
<li>O jogo tem uma abertura que "quebra a quarta parede" e conversa com o jogador.</li>
<li>Esta versão para navegador tem <b>legendas opcionais</b> em português, inglês e holandês, uma das críticas da época.</li>
</ul>`,
      thanks: `<h4>Agradecimentos</h4>
<p><b>Nightsy (Nightsy Games)</b>: fez o port que deixou o jogo funcionando direito nas versões atuais do Windows (disponível no archive.org), criou o manual em português e a "Versão Atualizada", e traduziu para o português imagens da versão brasileira que tinham ficado em inglês.</p>
<p><b>Class6 Interactive / Class6 Entertainment</b> (Michael Nock): o estúdio que criou o jogo<br><b>Allied Superproductions</b> (John e Ted Mathot): criação e animação<br><b>TechToons Ltd.</b>: editora nos EUA<br><b>MPO Vídeo</b>: editora no Brasil (CD fabricado pela Sonopress-Rimo)<br><b>Sugah</b> e <b>The XIIIth production</b>: edição e dublagem holandesa</p>
<p>A todos os dubladores, tradutores e artistas das versões americana, brasileira e holandesa.</p>
<p style="opacity:.8">CD original brasileiro e capas holandesas: archive.org.</p>
<p>Versão para navegador preservada e editada por <b>Pedro Lisboa</b>.</p>`,
      src: `<p>Informações reunidas de:</p><ul>
<li><a href="https://creaturecrunch.com/index.html" target="_blank" rel="noopener">creaturecrunch.com</a> e <a href="https://creaturecrunch.com/facts.html" target="_blank" rel="noopener">creaturecrunch.com/facts</a></li>
<li><a href="https://collectionchamber.blogspot.com/2018/08/creature-crunch.html" target="_blank" rel="noopener">The Collection Chamber</a></li>
<li><a href="https://metzomagic.com/showArticle.php?index=437" target="_blank" rel="noopener">Metzomagic</a></li></ul>
<p>Capas e mídia: digitalizações enviadas por Pedro Lisboa (via <a href="https://www.mobygames.com/" target="_blank" rel="noopener">MobyGames</a>). Todas as marcas, personagens e conteúdos pertencem aos seus respectivos donos.</p>`,
    },
    en: {
      title: 'Gallery', tabs: ['Covers', 'Story', 'Cast', 'Awards & reviews', 'Trivia', 'Thanks', 'Sources'], back: 'Back', tap: 'Tap an image to enlarge',
      story: `<h4>The story</h4>
<p>Wesley is having a super-bad day. Caught in a storm on a bike ride, he takes shelter in a creepy mansion. Two huge arms throw him under the welcome mat, and a trap door drops him into the secret lab of the evil Dr. Drod.</p>
<p>The doctor's "genetic recombobulizer" turns Wesley into a half-boy, half-creature: the final creature in Drod's army. To escape, he gets help from Brian, a talking brain in a jar who used to deliver pizza.</p>
<p>The only way to beat the monsters guarding each room is to eat things, from cat food to furniture, to gain creature powers. The items are kept... in Wesley's underpants.</p>
<h4>Characters</h4>
<p><b>Wesley</b>: the boy turned monster (voiced by Martin Short).<br><b>Dr. Drod</b>: the mad scientist (also Martin Short).<br><b>Brian</b>: the brain in a jar, Wesley's sidekick (Eugene Levy).<br><b>The guardians</b>: creatures, many with an eyeball for a head, that guard the rooms.</p>`,
      cast: `<h4>Original voices (US)</h4>
<p><b>Martin Short</b>: Wesley and Dr. Drod<br><b>Eugene Levy</b>: Brian, Kitchen Toast and many others</p>
<h4>Crew</h4>
<p><b>John and Ted Mathot</b>: design and animation. Both worked on <i>Ren & Stimpy</i>. Ted later joined Pixar as a storyboard artist on <i>Monsters, Inc.</i></p>
<p><b>Ken Segal</b>: script (also a writer on <i>The Tick</i>)</p>
<p><b>Bill Ungerman</b> of the Los Angeles swing band Royal Crown Revue: all original music</p>
<p><b>Class6 Interactive</b>: a Hollywood animation studio that made commercials, interstitials and CD-ROM games, funded by the TechToons investor group.</p>
<h4>Brazilian version</h4>
<p>Released in Brazil as <b>Criatura Crunch – O Monstro</b>, fully dubbed in Portuguese. It was also sold at newsstands in the <b>Super Games Folha</b> collection from the Folha de S.Paulo newspaper.</p>
<h4>Dutch version</h4>
<p>Released in the Netherlands as <b>Monster Mix</b>, fully dubbed in Dutch. There Wesley is called <b>Wessel</b> and Brian is called <b>Brein</b>. The signs, books and titles in the game were translated too.</p><h4>Brazilian dub</h4>
<p><b>Marcelo Campos</b>: Wesley (also Trunks in <i>Dragon Ball</i> and Edward Elric in <i>Fullmetal Alchemist</i>)<br><b>Walter Breda</b>: Brian (Dr. Light in <i>Mega Man</i>, King Kai in <i>Dragon Ball Z</i>)<br><b>Hélio Vaccari</b>: Dr. Drod (Gandalf in <i>The Lord of the Rings</i>)<br><b>Flávio Dias</b> (Beakman, Barney)<br><b>Fátima Noya</b> (young Gohan and Goten in <i>Dragon Ball Z</i>, Sango in <i>InuYasha</i>)<br><b>Carlos "Carlinhos" Silveira</b> (Shaka in <i>Saint Seiya</i>)</p>
<p style="opacity:.8">Source: Nightsy's Portuguese manual.</p>
<h4>Dutch dub</h4>
<p>Dutch adaptation: <b>The XIIIth production</b>, for <b>Sugah</b> (1998)<br>Voices: <b>Boet Schouwink</b> and <b>Erik Kriek</b><br>Voice talent: <b>Julie de Bloeme</b> and <b>Tico Andréa</b><br>Sound studio: The XIIIth production studio</p>
`,
      awards: `<h4>Award</h4>
<p>🏆 <b>World Animation Celebration 1997</b>: Best Director of Animation for CD-ROM</p>
<h4>What critics said</h4>
<p><b>The Collection Chamber</b> (Austin Brewer, 2018): "an obscure diamond in the rough". Praises the voice work and the <i>Ren & Stimpy</i>-style faces, but warns that some puzzles leave you stuck. Recommended for <i>Ren & Stimpy</i> fans and lovers of offbeat adventures.</p>
<p><b>Metzomagic</b> (Gordon Aplin, 2002): ★★★☆☆. "The voice acting is also top notch", and the game is "amusing, without being memorable". Criticizes the short length and the lack of subtitles.</p>
<p>It sold poorly at the time. Today it has a loyal following that remembers it for its animation and humor.</p>`,
      facts: `<ul>
<li>Over <b>20,000 unique drawings</b>.</li>
<li>Made in about <b>9 months</b>, from concept to gold master.</li>
<li>Debuted at <b>E3 1996</b> in Los Angeles and was briefly sold at CompUSA.</li>
<li><b>Universal Cartoon Studios</b> optioned it for a cartoon series, then dropped it after years of development.</li>
<li>Released in the Netherlands as <b>Monster Mix</b> and in Brazil as <b>Criatura Crunch – O Monstro</b>.</li>
<li>Class6 had four more titles in the works when it closed. None were finished.</li>
<li>Brazilian minimum specs: 486/66, double-speed CD-ROM, 16 MB RAM, 640x480 video, Windows 95.</li>
<li>The intro breaks the fourth wall and talks to the player.</li>
<li>This browser version adds <b>optional subtitles</b> in Portuguese, English and Dutch, answering a common complaint at the time.</li>
</ul>`,
      thanks: `<h4>Special thanks</h4>
<p><b>Nightsy (Nightsy Games)</b>: made the port that runs the game properly on current versions of Windows (available on archive.org), wrote the Portuguese manual and the "Updated Version", and translated into Portuguese the images of the Brazilian version that had been left in English.</p>
<p><b>Class6 Interactive / Class6 Entertainment</b> (Michael Nock): the studio that made the game<br><b>Allied Superproductions</b> (John and Ted Mathot): creation and animation<br><b>TechToons Ltd.</b>: US publisher<br><b>MPO Vídeo</b>: Brazilian publisher (CD made by Sonopress-Rimo)<br><b>Sugah</b> and <b>The XIIIth production</b>: Dutch edition and dub</p>
<p>To every voice actor, translator and artist of the US, Brazilian and Dutch versions.</p>
<p style="opacity:.8">Original Brazilian CD and Dutch box: archive.org.</p>
<p>Browser version preserved and edited by <b>Pedro Lisboa</b>.</p>`,
      src: `<p>Information gathered from:</p><ul>
<li><a href="https://creaturecrunch.com/index.html" target="_blank" rel="noopener">creaturecrunch.com</a> and <a href="https://creaturecrunch.com/facts.html" target="_blank" rel="noopener">creaturecrunch.com/facts</a></li>
<li><a href="https://collectionchamber.blogspot.com/2018/08/creature-crunch.html" target="_blank" rel="noopener">The Collection Chamber</a></li>
<li><a href="https://metzomagic.com/showArticle.php?index=437" target="_blank" rel="noopener">Metzomagic</a></li></ul>
<p>Covers and media: scans shared by Pedro Lisboa (via <a href="https://www.mobygames.com/" target="_blank" rel="noopener">MobyGames</a>). All trademarks, characters and content belong to their respective owners.</p>`,
    },
    nl: {
      title: 'Galerij', tabs: ['Hoesjes', 'Verhaal', 'Stemmen', 'Prijzen en recensies', 'Weetjes', 'Dankwoord', 'Bronnen'], back: 'Terug', tap: 'Tik op een afbeelding om te vergroten',
      story: `<h4>Het verhaal</h4>
<p>Wessel heeft een rotdag. Op de fiets overvalt hem een noodweer en hij schuilt in een griezelig landhuis. Twee enorme armen gooien hem onder de deurmat, en een valluik brengt hem recht naar het geheime laboratorium van de gemene Dr. Drod.</p>
<p>De "genetische recombobulator" van de dokter maakt van Wessel een half kind, half monster: het laatste monster van Drods leger. Om te ontsnappen krijgt hij hulp van Brein, een pratend brein in een pot dat vroeger pizza's bezorgde.</p>
<p>De enige manier om de monsters te verslaan die elke kamer bewaken, is dingen opeten, van kattenvoer tot meubels, om monsterkrachten te krijgen. De voorwerpen bewaart hij... in zijn onderbroek.</p>
<h4>Personages</h4>
<p><b>Wessel</b>: de jongen die een monster wordt (in het origineel Wesley, met de stem van Martin Short).<br><b>Dr. Drod</b>: de gekke geleerde (ook Martin Short).<br><b>Brein</b>: het brein in de pot, Wessels maatje (in het origineel Brian, met de stem van Eugene Levy).<br><b>De bewakers</b>: monsters, vaak met een oog in plaats van een hoofd, die de kamers bewaken.</p>`,
      cast: `<h4>Originele stemmen (VS)</h4>
<p><b>Martin Short</b>: Wesley en Dr. Drod<br><b>Eugene Levy</b>: Brian, het geroosterde brood in de keuken en nog veel meer</p>
<h4>Makers</h4>
<p><b>John en Ted Mathot</b>: ontwerp en animatie. Allebei werkten ze aan <i>Ren & Stimpy</i>. Ted ging later naar Pixar, als storyboardtekenaar bij <i>Monsters en Co.</i></p>
<p><b>Ken Segal</b>: scenario (schreef ook voor <i>The Tick</i>)</p>
<p><b>Bill Ungerman</b>, van de swingband Royal Crown Revue uit Los Angeles: alle originele muziek</p>
<p><b>Class6 Interactive</b>: een animatiestudio uit Hollywood die reclames, tussenfilmpjes en cd-romspellen maakte, gefinancierd door de investeerdersgroep TechToons.</p>
<h4>De Nederlandse versie</h4>
<p>In Nederland uitgebracht als <b>Monster Mix</b>, helemaal in het Nederlands nagesynchroniseerd. Wesley heet hier <b>Wessel</b> en Brian heet <b>Brein</b>. Ook de borden, boeken en titels in het spel zijn vertaald.</p>
<h4>De Braziliaanse versie</h4>
<p>In Brazilië uitgebracht als <b>Criatura Crunch – O Monstro</b>, helemaal in het Portugees nagesynchroniseerd. Het spel werd ook in de kiosk verkocht, in de reeks <b>Super Games Folha</b> van de krant Folha de S.Paulo.</p><h4>Braziliaanse nasynchronisatie</h4>
<p><b>Marcelo Campos</b>: Wesley (ook Trunks in <i>Dragon Ball</i> en Edward Elric in <i>Fullmetal Alchemist</i>)<br><b>Walter Breda</b>: Brian (Dr. Light in <i>Mega Man</i>, King Kai in <i>Dragon Ball Z</i>)<br><b>Hélio Vaccari</b>: Dr. Drod (Gandalf in <i>In de ban van de ring</i>)<br><b>Flávio Dias</b> (Beakman, Barney)<br><b>Fátima Noya</b> (de jonge Gohan en Goten in <i>Dragon Ball Z</i>, Sango in <i>InuYasha</i>)<br><b>Carlos "Carlinhos" Silveira</b> (Shaka in <i>Saint Seiya</i>)</p>
<p style="opacity:.8">Bron: de Portugese handleiding van Nightsy.</p>
<h4>Nederlandse nasynchronisatie</h4>
<p>Nederlandse bewerking: <b>The XIIIth production</b>, in opdracht van <b>Sugah</b> (1998)<br>Stemmen: <b>Boet Schouwink</b> en <b>Erik Kriek</b><br>Stemtalent: <b>Julie de Bloeme</b> en <b>Tico Andréa</b><br>Geluidsstudio: The XIIIth production studio</p>
`,
      awards: `<h4>Prijs</h4>
<p>🏆 <b>World Animation Celebration 1997</b>: Beste animatieregie voor cd-rom</p>
<h4>Wat de recensenten zeiden</h4>
<p><b>The Collection Chamber</b> (Austin Brewer, 2018): "an obscure diamond in the rough", een onbekende ruwe diamant. Prijst de stemmen en de bekken in <i>Ren & Stimpy</i>-stijl, maar waarschuwt dat je bij sommige puzzels vastloopt. Een aanrader voor fans van <i>Ren & Stimpy</i> en van aparte avonturen.</p>
<p><b>Metzomagic</b> (Gordon Aplin, 2002): ★★★☆☆. "The voice acting is also top notch" (de stemmen zijn top), en het spel is "amusing, without being memorable" (vermakelijk, maar niet onvergetelijk). Kritiek op de korte speelduur en het ontbreken van ondertitels.</p>
<p>Destijds verkocht het spel slecht. Nu heeft het een trouwe schare fans die het zich herinnert om de animatie en de humor.</p>`,
      facts: `<ul>
<li>Meer dan <b>20.000 verschillende tekeningen</b>.</li>
<li>Gemaakt in ongeveer <b>9 maanden</b>, van idee tot de definitieve cd.</li>
<li>Debuteerde op de <b>E3 van 1996</b> in Los Angeles en lag korte tijd in de winkels van CompUSA.</li>
<li><b>Universal Cartoon Studios</b> kocht de rechten voor een tekenfilmserie, maar zag er na jaren van ontwikkeling van af.</li>
<li>In Nederland uitgebracht als <b>Monster Mix</b> en in Brazilië als <b>Criatura Crunch – O Monstro</b>.</li>
<li>Class6 had nog vier spellen in de maak toen de studio sloot. Geen enkel spel werd afgemaakt.</li>
<li>Minimale eisen in Brazilië: 486/66, cd-romspeler met dubbele snelheid, 16 MB RAM, beeld 640x480 en Windows 95.</li>
<li>Het intro doorbreekt de vierde wand en praat tegen de speler.</li>
<li>Deze browserversie heeft <b>ondertitels naar keuze</b> in het Portugees, Engels en Nederlands, een veelgehoorde klacht van toen.</li>
</ul>`,
      thanks: `<h4>Dankwoord</h4>
<p><b>Nightsy (Nightsy Games)</b>: maakte de port waarmee het spel goed werkt op de huidige versies van Windows (te vinden op archive.org), schreef de Portugese handleiding en de "Bijgewerkte versie", en vertaalde de afbeeldingen van de Braziliaanse versie die nog in het Engels stonden naar het Portugees.</p>
<p><b>Class6 Interactive / Class6 Entertainment</b> (Michael Nock): de studio die het spel maakte<br><b>Allied Superproductions</b> (John en Ted Mathot): bedenkers en animatie<br><b>TechToons Ltd.</b>: uitgever in de VS<br><b>MPO Vídeo</b>: uitgever in Brazilië (cd gemaakt door Sonopress-Rimo)<br><b>Sugah</b> en <b>The XIIIth production</b>: Nederlandse uitgave en nasynchronisatie</p>
<p>Aan alle stemacteurs, vertalers en artiesten van de Amerikaanse, Braziliaanse en Nederlandse versie.</p>
<p style="opacity:.8">Originele Braziliaanse cd en Nederlandse doos: archive.org.</p>
<p>Browserversie bewaard en bewerkt door <b>Pedro Lisboa</b>.</p>`,
      src: `<p>Informatie verzameld van:</p><ul>
<li><a href="https://creaturecrunch.com/index.html" target="_blank" rel="noopener">creaturecrunch.com</a> en <a href="https://creaturecrunch.com/facts.html" target="_blank" rel="noopener">creaturecrunch.com/facts</a></li>
<li><a href="https://collectionchamber.blogspot.com/2018/08/creature-crunch.html" target="_blank" rel="noopener">The Collection Chamber</a></li>
<li><a href="https://metzomagic.com/showArticle.php?index=437" target="_blank" rel="noopener">Metzomagic</a></li></ul>
<p>Hoesjes en media: scans gedeeld door Pedro Lisboa (via <a href="https://www.mobygames.com/" target="_blank" rel="noopener">MobyGames</a>). Alle merken, personages en inhoud zijn eigendom van hun respectieve eigenaren.</p>`,
    },
  };

  const css = document.createElement('style');
  css.textContent = `
  #gal { background: #000 url(ui/menu-bg.webp) center / cover no-repeat; }
  #gal .panel { max-width: 760px; width: calc(100vw - 24px); background: rgba(18, 12, 6, .94); text-align: left; }
  #gal .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  #gal .tabs button { width: auto; flex: 1 1 auto; margin: 0; }
  #galBody { font-size: 15px; line-height: 1.5; }
  #galBody h4 { color: var(--accent); margin: 14px 0 6px; font-size: 17px; } #galBody h4:first-child { margin-top: 0; }
  #galBody p { margin: 0 0 10px; white-space: normal; font-size: 15px; } #galBody ul { margin: 0 0 10px; padding-left: 20px; } #galBody li { margin-bottom: 6px; }
  #galBody a { color: #8f96ff; }
  .galGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .galGrid figure { margin: 0; cursor: pointer; background: #1d150b; border-radius: 8px; overflow: hidden; border: 1px solid #3a2c17; }
  .galGrid img { width: 100%; height: 150px; object-fit: contain; display: block; background: #000; }
  .galGrid figcaption { font-size: 12px; padding: 6px 8px; opacity: .85; line-height: 1.3; }
  .galHint { font-size: 13px; opacity: .7; margin-bottom: 8px; }
  #galBox { position: fixed; inset: 0; background: rgba(0,0,0,.94); z-index: 70; display: none; flex-direction: column; align-items: center; justify-content: center; padding: 12px; cursor: zoom-out; }
  #galBox.show { display: flex; } #galBox img { max-width: 100%; max-height: calc(100% - 50px); object-fit: contain; }
  #galBox div { color: #eee; font-size: 14px; margin-top: 10px; text-align: center; }`;
  document.head.appendChild(css);
  const ov = document.createElement('div'); ov.id = 'gal'; ov.className = 'overlay';
  ov.innerHTML = '<div class="panel"><h1 id="galHead"></h1><div class="tabs" id="galTabs"></div><div id="galBody"></div><button id="galClose" class="sec"></button></div>';
  document.body.appendChild(ov);
  const box = document.createElement('div'); box.id = 'galBox'; box.innerHTML = '<img alt=""><div></div>';
  document.body.appendChild(box);
  box.onclick = () => box.classList.remove('show');

  let lang = 'pt', onClose = null, tab = 0;
  const seen = new Set();
  function render() {
    const T = TXT[lang], body = document.getElementById('galBody');
    document.getElementById('galHead').textContent = '🖼 ' + T.title;
    document.getElementById('galClose').textContent = T.back;
    const tabs = document.getElementById('galTabs'); tabs.innerHTML = '';
    T.tabs.forEach((n, i) => { const b = document.createElement('button'); b.className = 'small' + (i === tab ? '' : ' sec'); b.textContent = n; b.onclick = () => { tab = i; render(); }; tabs.appendChild(b); });
    seen.add(tab);
    if (tab === 0) {
      body.innerHTML = '<div class="galHint">' + T.tap + '</div><div class="galGrid"></div>';
      const g = body.querySelector('.galGrid');
      IMG.forEach(([f, pt, en]) => {
        const fig = document.createElement('figure'), cap = lang === 'en' ? en : lang === 'nl' ? (IMG_NL[f] || en) : pt;
        fig.innerHTML = '<img loading="lazy" alt="">' + '<figcaption></figcaption>';
        fig.querySelector('img').src = 'ui/gal/' + f + '.jpg'; fig.querySelector('figcaption').textContent = cap;
        fig.onclick = () => { box.querySelector('img').src = 'ui/gal/' + f + '.jpg'; box.querySelector('div').textContent = cap; box.classList.add('show'); };
        g.appendChild(fig);
      });
    } else body.innerHTML = [null, T.story, T.cast, T.awards, T.facts, T.thanks, T.src][tab];
    body.scrollTop = 0; ov.querySelector('.panel').scrollTop = 0;
    if (seen.size === T.tabs.length && window.crunchAchieve) window.crunchAchieve('museum');
  }
  document.getElementById('galClose').onclick = () => { ov.classList.remove('show'); if (onClose) onClose(); };
  window.openGallery = (l, close) => { lang = l === 'en' || l === 'nl' ? l : 'pt'; onClose = close; tab = 0; render(); ov.classList.add('show'); };
})();
