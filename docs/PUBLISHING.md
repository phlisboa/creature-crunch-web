# Publishing / Publicação

## English

The site is hosted for free on **Cloudflare Pages**, in two projects:

| Address | Role |
| --- | --- |
| https://creaturecrunch.pages.dev | Main address (canonical, sitemap, Open Graph) |
| https://criatura-crunch.pages.dev | Original address. `/`, `/en` and `/nl` redirect (301) to the main address; `/jogar`, `/download`, `/.well-known` and `/estatisticas` still work here so saves (stored per address) and the Android app (TWA bound to this domain) keep working |

(`creature-crunch.pages.dev`, with a hyphen, belongs to someone else.)

**How to publish:** double-click `PUBLICAR-SITE.bat` in the publishing folder (next to the `site` folder). It runs
[`tools/publish/PUBLICAR-DOIS-ENDERECOS.ps1`](../tools/publish/PUBLICAR-DOIS-ENDERECOS.ps1), which:

1. copies `site` to `site-dois-enderecos` (the `site` folder itself is never changed);
2. replaces the old address with the new one in the root `.html`, `.xml` and `.txt` files (canonical, hreflang, og:url, sitemap, robots);
3. creates the `creaturecrunch` Pages project if it does not exist;
4. uploads the copy to `creaturecrunch`, then adds a `_redirects` file and uploads it to `criatura-crunch`.

It needs Node.js and a one-time `npx wrangler login`.

**Player counter:** `contador.js` (game page only) sends anonymous sessions to Supabase through `registrar_sessao`
([`supabase/contador.sql`](../supabase/contador.sql)); `/estatisticas` reads the totals through `estatisticas_crunch()`.
Both addresses write to the same table, so `/estatisticas` shows the sum. The anonymous id lives in `localStorage`, which
is per address, so one person playing on both addresses counts twice; the redirect keeps that rare. Browsers that send
Do Not Track / Global Privacy Control, and anyone who clicks "Don't count me" on `/estatisticas`, are not counted.

## Português

O site fica hospedado de graça no **Cloudflare Pages**, em dois projetos:

| Endereço | Papel |
| --- | --- |
| https://creaturecrunch.pages.dev | Endereço principal (canonical, sitemap, Open Graph) |
| https://criatura-crunch.pages.dev | Endereço original. `/`, `/en` e `/nl` redirecionam (301) para o principal; `/jogar`, `/download`, `/.well-known` e `/estatisticas` continuam funcionando aqui, para os saves (guardados por endereço) e o app Android (TWA ligado a este domínio) não quebrarem |

(`creature-crunch.pages.dev`, com hífen, é de outra pessoa.)

**Como publicar:** dois cliques em `PUBLICAR-SITE.bat` na pasta de publicação (ao lado da pasta `site`). Ele roda
[`tools/publish/PUBLICAR-DOIS-ENDERECOS.ps1`](../tools/publish/PUBLICAR-DOIS-ENDERECOS.ps1), que:

1. copia `site` para `site-dois-enderecos` (a pasta `site` nunca é alterada);
2. troca o endereço antigo pelo novo nos arquivos `.html`, `.xml` e `.txt` da raiz (canonical, hreflang, og:url, sitemap, robots);
3. cria o projeto `creaturecrunch` no Pages, se ainda não existir;
4. envia a cópia para `creaturecrunch`, depois acrescenta um arquivo `_redirects` e envia para `criatura-crunch`.

Precisa do Node.js e de um `npx wrangler login` feito uma vez.

**Contador de jogadores:** `contador.js` (só na página do jogo) manda sessões anônimas ao Supabase pela função
`registrar_sessao` ([`supabase/contador.sql`](../supabase/contador.sql)); `/estatisticas` lê os totais por
`estatisticas_crunch()`. Os dois endereços gravam na mesma tabela, então `/estatisticas` mostra a soma. O id anônimo fica
no `localStorage`, que é separado por endereço: uma pessoa que joga nos dois conta duas vezes, e o redirecionamento deixa
isso raro. Navegadores com Do Not Track / Global Privacy Control, e quem clica em "Não me contar" em `/estatisticas`,
não são contados.
