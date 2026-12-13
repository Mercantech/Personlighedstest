# Samspil – personlighedstest

Dansk personlighedstest med fleksibel længde (mindst 30, op til 150 udsagn), 16 profiler og fokus på gruppedannelse og arbejdsmetoder i softwareudvikling.

**[Læs vejledningen i START-HER.md](START-HER.md)** – start appen, gennemfør testen, importér/eksportér resultater og tilpas indhold.

```sh
npm run setup
npm run db:up
npm run dev:api
npm run dev
```

Åbn http://127.0.0.1:5173/ (eller den adresse der står i `web/.env`).

På Windows kan `Start-Samspil.cmd` bruges. **Log ind med Mercantec Auth** for at gemme resultater på din konto (Postgres). Udkast undervejs caches i browseren. Se [AUTH.md](AUTH.md). Undervisere med admin-rolle får `/#/admin` (alle tests, overblik og styring).

## 16 typer i hverdagen

[Se galleriet](https://16.mercantec.tech/#/typer/hverdag) uden login. Hver af de 16 figurer fortæller om læring, samarbejde og en situation under pres. Brug pilene til at skifte fortæller, mens emnet er det samme. Du kan dele adressen til en bestemt scene, fx [Logikeren og den sidste billet](https://16.mercantec.tech/#/typer/hverdag/INTP/2).

Profiler med X kan vælge blandt de typer, der passer til de øvrige bogstaver. Valget ændrer ingen svar. Teksterne følger med i profilguiden.

Fortællingerne findes i `web/src/stories/`, og billederne ligger i `web/public/illustrations/stories/`. Ved ændringer kan du opdatere LUP-kopien med `node scripts/export-lup-stories.mjs <sti-til-LUP>` fra projektroden med FFmpeg installeret. Eksporten skriver lokal JSON og tre billedark med alle 16 fortællere i hver. LUP kan dermed vise dem uden at sende elevens typekode i en billedadresse.

## Produktion

Hostes på **https://16.mercantec.tech** via Dokploy/Traefik (Docker Compose). Se [AUTH.md](AUTH.md) og rod-`.env.example`.

```sh
docker compose up -d --build
```

## Kontrol

```sh
npm test
npm run build
```

Spørgsmål og beskrivelser findes i `web/src/data.js`; scoring og gruppedannelse i `web/src/engine.js`.
