@echo off
rem Postavlja i pokrece celu aplikaciju jednom komandom:  .\pokreni.cmd
setlocal
cd /d "%~dp0"

echo [0/6] Provera: Docker i .env
docker info >nul 2>&1
if errorlevel 1 (
  echo GRESKA: Docker nije pokrenut. Upali Docker Desktop, sacekaj da se ucita i probaj ponovo.
  exit /b 1
)
if not exist .env (
  echo GRESKA: Nema fajla .env. Napravi ga po uzoru na .env.example i upisi svoj OCM kljuc.
  exit /b 1
)

echo [1/6] Pokretanje lokalnog AWS okruzenja
docker compose down
docker compose up -d --wait
if errorlevel 1 (
  echo GRESKA: Okruzenje se nije pokrenulo.
  exit /b 1
)

echo [2/6] Instaliranje paketa
call bin\npm install
if errorlevel 1 (
  echo GRESKA: Instaliranje paketa nije uspelo.
  exit /b 1
)

echo [3/6] Deploy: tabela, Lambde, API i bucket
call bin\npm run deploy
if errorlevel 1 (
  echo GRESKA: Deploy nije uspeo.
  exit /b 1
)

echo [4/6] Preuzimanje punjaca sa Open Charge Map servisa
call bin\npm run invoke -- syncChargers
if errorlevel 1 (
  echo GRESKA: Punjaci nisu preuzeti. Proveri internet i kljuc u fajlu .env.
  exit /b 1
)

echo [5/6] Postavljanje stranice u S3
call bin\npm run upload
if errorlevel 1 (
  echo GRESKA: Stranica nije postavljena.
  exit /b 1
)

echo [6/6] Pravljenje linka
set "API="
for /f "tokens=2" %%u in ('bin\npm run url ^| findstr /b "GET"') do set "API=%%u"
if not defined API (
  echo GRESKA: Adresa API-ja nije pronadjena.
  exit /b 1
)
set "API=%API:/chargers=%"
set "LINK=http://ev-chargers-web-local.s3-website.localhost:4566/index.html?api=%API%"

echo.
echo GOTOVO. Aplikacija je na adresi:
echo %LINK%
start "" "%LINK%"