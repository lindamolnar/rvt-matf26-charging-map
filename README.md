
# EV punjači u Srbiji

Web aplikacija za prikaz i pretragu stanica za punjenje električnih vozila u Srbiji.

Projekat je realizovan korišćenjem serverless arhitekture u lokalnom AWS okruženju, bez potrebe za pravim AWS nalogom.

## Funkcionalnosti

- Automatsko preuzimanje podataka sa Open Charge Map servisa na svakih 5 minuta.
- Čuvanje podataka u DynamoDB bazi.
- Pretraga punjača po nazivu grada.
- Podrška za latinicu, ćirilicu, velika i mala slova i višak razmaka.
- Prikaz punjača na interaktivnoj mapi.
- Prikaz detalja o punjaču klikom na lokator.
- Prikaz broja pronađenih punjača.

### Dodatne funkcionalnosti

- Različite boje lokatora prema statusu verifikacije, uz legendu:
  - Zelena – nedavno verifikovan punjač.
  - Narandžasta – nije nedavno verifikovan.
  - Siva – podatak nije dostupan.
- Filtriranje verifikovanih punjača na serverskoj strani korišćenjem DynamoDB FilterExpression.

## Arhitektura

![Arhitektura projekta](docs/architecture.png)

Aplikacija koristi sledeće tehnologije:

- Docker i Docker Compose
- MiniStack
- Serverless Framework v3
- AWS Lambda (Python 3.11)
- API Gateway
- DynamoDB
- EventBridge
- S3
- HTML, CSS i JavaScript
- Leaflet i OpenStreetMap
- Open Charge Map API

Lambda funkcija syncChargers preuzima podatke sa Open Charge Map servisa, obrađuje ih i upisuje u DynamoDB tabelu.

EventBridge je konfigurisan da pokreće sinhronizaciju svakih 5 minuta.

Lambda funkcija get_chargers dostupna je preko API Gateway-a. Za pretragu po gradu koristi sekundarni indeks TownIndex, dok se dodatno filtriranje vrši pomoću FilterExpression.

Frontend aplikacija nalazi se u S3 bucket-u.

## Preduslovi

- Git
- Docker Desktop sa Docker Compose podrškom
- Open Charge Map API ključ
- Chrome ili Firefox

Nije potrebno lokalno instalirati Node.js, Python ili AWS CLI.

## Pokretanje jednom komandom (Windows)

Upaliti Docker Desktop, upisati svoj ključ u `.env` (po uzoru na `.env.example`), pa u PowerShell-u pokrenuti:

```powershell
.\pokreni.cmd
```

## Pokretanje projekta

Sledeće komande namenjene su Git Bash terminalu na Windows-u.

### 1. Kloniranje repozitorijuma

```bash
git clone https://github.com/lindamolnar/rvt-matf26-charging-map.git
cd rvt-matf26-charging-map
```

### 2. Pokretanje lokalnog AWS okruženja

Pokrenuti Docker Desktop, a zatim izvršiti:

```bash
docker compose up -d
docker compose ps
```

MiniStack je dostupan na http://localhost:4566, a StackDeck konzola na http://localhost:4577.

Ukoliko neki drugi projekat koristi ove portove, potrebno ga je prethodno zaustaviti.

### 3. Instaliranje zavisnosti

```bash
./bin/npm install
```

Komande iz direktorijuma bin izvršavaju se unutar Node.js Docker kontejnera.

### 4. Podešavanje API ključa

Registrovati aplikaciju na sajtu https://openchargemap.org i preuzeti API ključ.

Ako .env fajl ne postoji, kreirati ga iz šablona:

```bash
cp .env.example .env
```

U fajl .env upisati svoj ključ:

```dotenv
OCM_API_KEY=your-key-here
```

Fajl .env ne sme biti postavljen na GitHub.

### 5. Deploy aplikacije

```bash
./bin/npm run deploy
```

### 6. Prvo preuzimanje podataka

```bash
./bin/npm run invoke -- syncChargers
```

Funkcija vraća broj punjača upisanih u DynamoDB.

### 7. Postavljanje frontend aplikacije

```bash
./bin/npm run upload
```

### 8. Otvaranje aplikacije

Dobaviti adresu API-ja:

```bash
./bin/npm run url
```

Primer rezultata:

```text
GET http://API_ID.execute-api.localhost:4566/chargers
```

U browseru otvoriti sledeću adresu, uz zamenu API_ID stvarnim identifikatorom:

```text
http://ev-chargers-web-local.s3-website.localhost:4566/index.html?api=http://API_ID.execute-api.localhost:4566
```

## API

Prikaz svih punjača u izabranom gradu:

```http
GET /chargers?town=Beograd
```

Prikaz samo verifikovanih punjača:

```http
GET /chargers?town=Beograd&verified=true
```

## Izmene projekta

Nakon izmene backend koda ili serverless.yml konfiguracije:

```bash
./bin/npm run deploy
```

Nakon izmene frontend fajlova:

```bash
./bin/npm run upload
```

Ako se API identifikator promeni, ponovo izvršiti komandu npm run url i ažurirati adresu stranice.

## Zaustavljanje aplikacije

```bash
docker compose down
```

MiniStack čuva stanje u memoriji. Nakon zaustavljanja i uklanjanja kontejnera potrebno je ponoviti deploy, sinhronizaciju podataka i postavljanje frontend aplikacije.

## Izvori podataka

- [Open Charge Map](https://openchargemap.org/)
- [OpenStreetMap](https://www.openstreetmap.org/)
- [Leaflet](https://leafletjs.com/)
