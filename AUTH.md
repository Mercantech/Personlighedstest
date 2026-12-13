# Mercantec Auth + cloud-resultater

Samspil kan logge ind via **Mercantec Auth** (OAuth 2.0 + PKCE) og gemme resultater i **Postgres** knyttet til brugerens stabile `sub`.

## Forudsætninger hos platform-admin

I Auth Admin er klienten **`samspil`** (public + PKCE) med fx:

- `http://localhost:5173/auth/callback`
- `http://127.0.0.1:5173/auth/callback`
- `https://16.mercantec.tech/auth/callback` (**produktion**)

Åbn appen på **http://localhost:5173/** (dev) eller **https://16.mercantec.tech/** (prod). Redirect URI beregnes automatisk som `{origin}/auth/callback`.

### Logout

**Log ud** i Samspil rydder kun lokale tokens (`sessionStorage`). Session-cookien på `auth.mercantec.tech` bevares, så næste «Log ind» typisk springer login-UI over (SSO). Central logout kræver stadig et besøg på `/signout` — det bruges ikke fra Samspil-UI’et.

Manifest: https://auth.mercantec.tech/.well-known/mercantec-auth.json

## Start lokalt

```sh
# 1) Postgres
docker compose up -d db

# 2) API
npm --prefix api ci
npm --prefix api run dev

# 3) Web (ny terminal)
npm --prefix web ci
npm --prefix web run dev
```

Åbn http://localhost:5173/ og brug **Log ind**.

## Konfiguration

| Fil | Formål |
|-----|--------|
| `.env` (rod) | Dokploy/compose: `POSTGRES_*`, `DATABASE_URL`, `CORS_ORIGIN`, `AUTH_*`, `VITE_*` — se `.env.example` |
| `web/.env` | Lokal Vite: `VITE_AUTH_CLIENT_ID`, `VITE_API_BASE_URL`, valgfri `VITE_ADMIN_ROLES` |
| `api/.env` | Lokal API: `DATABASE_URL`, `HOST`, `AUTH_*`, `CORS_ORIGIN`, `ADMIN_ROLES` |

JWT valideres på API med JWKS (`iss` + `aud=mercantec-apps`, RS256). Tokens i browseren ligger i **sessionStorage**.

## Produktion (Dokploy / 16.mercantec.tech)

Cloudflare og Traefik sender trafik til `web` (nginx). Kun det interne netværk har adgang til `api` og `db`. Browseren kalder `/api/*`, som nginx sender til det private alias `samspil-16-api:3001`. Det generiske navn `api` findes også på det delte Dokploy-netværk.

```sh
# På Dokploy-værten (dokploy-network skal findes)
docker compose up -d --build
```

Lokal fuld stack med host-porte:

```sh
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
```

Åbn http://localhost:3000/ lokalt, eller https://16.mercantec.tech/ i produktion.

### Admin / underviser

Adgang til admin fås hvis **enten**:

1. JWT-claims `role`/`roles` matcher `ADMIN_ROLES` / `VITE_ADMIN_ROLES` (default `admin`), **eller**
2. JWT `name`, `email` eller `sub` matcher allowlisten (`ADMIN_ALLOWLIST` / `VITE_ADMIN_ALLOWLIST`). **Mathias Gaardsdal Steenberg** er indbygget på allowlisten.

Matcher → adgang til:

- `GET /api/admin/overview`
- `GET /api/admin/results`
- `DELETE /api/admin/results/:id`
- SPA-route `/#/admin`

## API (kræver Bearer)

- `GET /api/health`
- `GET /api/me`
- `GET/PUT /api/me/result` — aktuelt resultat
- `GET /api/me/profile-summary` — resumé af brugerens aktuelle resultat til LUP
- `GET /api/me/results` — samling
- `PUT /api/me/results/:id` — tilføj/opdatér i samling
- `DELETE /api/me/results/:id`
- `GET /api/admin/overview` — kræver admin-rolle
- `GET /api/admin/results` — kræver admin-rolle (`currentOnly`, filtre)
- `DELETE /api/admin/results/:id` — kræver admin-rolle

### Samspil i LUP

LUP åbner testen på `/?fra=lup#/test` og den gemte profil på `/?fra=lup#/resultat`. Begge genveje bruger Mercantec Auth. Indgangen fra LUP overfører hverken tokens, gæstebesvarelser eller profilkoder i adressen. Et gemt resultat kan åbnes i LUP via **Brug i Mit CV**. Angiv LUP-adressen i `VITE_LUP_BASE_URL` ved build.

LUP kalder `GET /api/me/profile-summary` med brugerens Mercantec-adgangstoken som Bearer. Samspil vælger kontoen ud fra det validerede `sub`. Opslaget opretter ingen konto. Svaret har `Cache-Control: private, no-store` og indeholder kun profilkode, antal besvarede udsagn og tidspunkt i UTC.

```json
{ "result": { "code": "EXFJ", "length": 30, "createdAt": "2026-12-13T10:00:00.000Z" } }
```

En manglende eller ugyldig profil giver `{"result":null}`. Koden kan indeholde X for en dimension i balance. Testen har 30–150 besvarede udsagn. Når den aktuelle profil slettes, forbliver andre resultater i samlingen, og resuméet er tomt, indtil brugeren gemmer et nyt aktuelt resultat.

Kør `npm --prefix api test` med `SAMSPIL_TEST_DATABASE_URL` sat til en separat PostgreSQL-testdatabase for også at kontrollere adskillelse mellem konti. Testen opretter sit eget skema og ruller transaktionen tilbage.
