# frontend/ARCHITECTURE.md — TalentFlow AI Web App

> Complementa [../ARCHITECTURE.md](../ARCHITECTURE.md).

## Responsabilidades
- Panel multi-rol (`Admin`, `Interviewer`, `Candidate`) en **Next.js 16 App Router** + React 19 + Tailwind CSS v4.
- `server.js` proxy para tráfico WebSocket / streaming.
- Componentes unificados de perfil y vinculación Telegram (`ProfileSummaryCard`, `TelegramLinkingCard`).
- Internacionalización local vía `LanguageContext` y `dictionaries/es.json`.

## Reglas Críticas
- Prohibido usar `fetch` directo con URLs hardcodeadas; todo consumo pasa por **`lib/request.ts`** y **Server Actions** (`actions.ts`).
- Cero menciones privadas ni usernames de bots hardcodeados (obtener de variables de entorno).
- Fitness Functions: `npm run lint`, `npx tsc --noEmit`, `npm run build`.
