@echo off
cd /d "%~dp0"
echo Publicando o site nos dois enderecos (creaturecrunch.pages.dev e criatura-crunch.pages.dev) ...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0PUBLICAR-DOIS-ENDERECOS.ps1" -Novo creaturecrunch
