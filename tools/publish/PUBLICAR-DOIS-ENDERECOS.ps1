# Publica o site nos DOIS enderecos do Cloudflare Pages:
#   - endereco NOVO (principal para o Google)
#   - criatura-crunch.pages.dev (antigo, continua funcionando igual)
# A pasta "site" NAO e alterada: o script faz uma copia em "site-dois-enderecos"
# e troca so os links de SEO (canonical, sitemap, robots, og:url) para o endereco novo.
# No antigo, /, /en e /nl redirecionam (301) para o novo; o jogo continua nos dois.
param([string]$Novo = 'creaturecrunch')
$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $PSScriptRoot
$antigo = 'criatura-crunch'
$copia = Join-Path $PSScriptRoot 'site-dois-enderecos'

Write-Host "=== 1/4 Copiando a pasta site ===" -ForegroundColor Cyan
robocopy (Join-Path $PSScriptRoot 'site') $copia /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { Write-Host "Erro ao copiar a pasta site." -ForegroundColor Red; Read-Host "Enter"; exit 1 }

Write-Host "=== 2/4 Trocando os links de SEO para https://$Novo.pages.dev ===" -ForegroundColor Cyan
$utf8 = New-Object System.Text.UTF8Encoding($false)
Get-ChildItem -LiteralPath $copia -File | Where-Object { $_.Extension -in '.html', '.xml', '.txt' } | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName, $utf8)
  $n = $t.Replace("https://$antigo.pages.dev", "https://$Novo.pages.dev")
  if ($n -ne $t) { [IO.File]::WriteAllText($_.FullName, $n, $utf8); Write-Host "  ok: $($_.Name)" }
}

Write-Host "=== 3/4 Criando o projeto $Novo (se ja existir, o erro pode ser ignorado) ===" -ForegroundColor Cyan
npx -y wrangler@latest pages project create $Novo --production-branch main

$falhou = @()
$redir = Join-Path $copia '_redirects'
foreach ($p in @($Novo, $antigo)) {
  if ($p -eq $antigo) {
    # No endereco antigo, so as paginas de apresentacao vao (301) para o novo.
    # O jogo (/jogar), o APK, o .well-known e /estatisticas continuam no antigo:
    # assim ninguem perde o save e o aplicativo Android continua abrindo normal.
    $n = "https://$Novo.pages.dev"
    $linhas = @("/ $n/ 301", "/index.html $n/ 301", "/en $n/en 301", "/en.html $n/en 301", "/nl $n/nl 301", "/nl.html $n/nl 301")
    [IO.File]::WriteAllText($redir, (($linhas -join "`n") + "`n"), $utf8)
  } elseif (Test-Path -LiteralPath $redir) { Remove-Item -LiteralPath $redir }
  Write-Host "=== 4/4 Enviando para https://$p.pages.dev (pode demorar) ===" -ForegroundColor Cyan
  $ok = $false
  for ($i = 1; $i -le 3; $i++) {
    npx -y wrangler@latest pages deploy $copia --project-name $p --branch main --commit-dirty=true
    if ($LASTEXITCODE -eq 0) { $ok = $true; break }
    Write-Host "Falhou (tentativa $i). Tentando de novo..." -ForegroundColor Yellow
  }
  if (-not $ok) { $falhou += $p }
}

Write-Host ""
if ($falhou.Count -eq 0) {
  Write-Host "Pronto! O site esta em https://$Novo.pages.dev e em https://$antigo.pages.dev" -ForegroundColor Green
} else {
  Write-Host "Nao consegui enviar para: $($falhou -join ', '). Rode de novo ou chame o Claude." -ForegroundColor Red
}
Read-Host "Enter para sair"
