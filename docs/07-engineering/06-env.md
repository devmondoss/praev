# Variables de entorno y configuración

**Estado:** P0; plantilla no secretos · **Versión:** 1.4 · **Fecha:** 2026-12-05

Copiar bloque a `.env.example`; valores reales en `.env.local` o gestor del deploy. Validar al arranque con Zod. Scripts cargan env de forma explícita (Next loadEnvConfig o mecanismo equivalente documentado).
```dotenv
DATABASE_URL=
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_STELLAR_RPC_URL=
NEXT_PUBLIC_PRAEV_CONTRACT_ID=
PRAEV_DEPLOYMENT_ID=
STELLAR_RPC_URL=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
PRAEV_CURATOR_ADDRESS=
PRAEV_RESOLVER_ADDRESS=
PRAEV_AGENT_ADDRESS=
PRAEV_TREASURY_ADDRESS=
PRAEV_FAUCET_SECRET=
STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
```
RPC URL pública solo si no contiene API key; si requiere credencial, proxy server con allowlist y límites. Public env solo network, contract ID y RPC no secreto. Secret operativo de CLI se guarda en keystore local de Stellar, no en deployment web ni DB. El runner firma usando una cuenta testnet separada vía mecanismo local explícito; si requiere env temporal `PRAEV_AGENT_SECRET`, no incluir en env pública, logs ni CI, borrar al terminar. No llaves de mainnet. DB conexión TLS según proveedor y pool pequeño (p.ej. max 5 inicial, medir). Validar `NEXT_PUBLIC` contract/chain contra server config. **Implementado (28 nov):** el contract ID sale de `deployment.json`, versionado; `NEXT_PUBLIC_PRAEV_CONTRACT_ID` es opcional y, si se define con otro valor, `resolveContractId` lanza error en vez de leer otro contrato.

No fallback silencioso a mainnet, mock o fixture por falta de env. `demo` es bandera de datos, no de red. Read-only puede mostrar estado de configuración faltante, pero no permite firmar. `.gitignore`: .env*, excepto .env.example, `.stellar/`, target, node_modules, playwright artifacts con secretos. Criterio: build sin exponer secret, grep de bundle público, fail closed al faltar chain.

**Direcciones operativas (28 nov).** `PRAEV_CURATOR_ADDRESS`, `PRAEV_RESOLVER_ADDRESS` y `PRAEV_AGENT_ADDRESS` se validan como StrKey `G…` en `src/lib/env.ts`. Son públicas; las claves siguen solo en el keystore de stellar-cli. `question:create` exige `PRAEV_RESOLVER_ADDRESS` y, si está definido, que `PRAEV_CURATOR_ADDRESS` sea el curador de `deployment.json`. `PRAEV_CURATOR_KEY` (opcional, por defecto `curator`) es el **nombre** de la identidad en el keystore, nunca un secreto.

**Agente de IA (1 dic):** `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` son opcionales para la app y se leen solo en los scripts del operador (`agent:*`); sin ellos el agente solo corre con `--fixture` sobre preguntas DEMO. Nunca se exponen al navegador ni se escriben en logs.

**Pagos (4 dic, ADR-043).** `PRAEV_TREASURY_ADDRESS` es la cuenta pública que recibe el patrocinio. No es un secreto: quien paga firma con su wallet y el servidor no tiene la clave. Sin ella, `POST /payments/prepare` con `purpose: sponsor` responde error y no arma una tx. Si esa cuenta va a recibir USDC, necesita la trustline del emisor de Circle en testnet (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`). `STELLAR_HORIZON_URL` es opcional; el único valor admitido es `https://horizon-testnet.stellar.org`. Cualquier otro host, incluido Horizon de mainnet, falla al arrancar.

**Faucet de testnet (4 dic, ADR-050).** `PRAEV_FAUCET_SECRET` es opcional y es la única semilla que lee la app web: una cuenta de testnet dedicada, sin relación con las del operador, que se fondea con Friendbot y desde la que `POST /api/v1/faucet` envía 20 XLM de prueba a quien los pide. Solo servidor (se valida `S…` en `src/lib/env.ts`, nunca se imprime ni viaja al navegador). Sin ella el endpoint responde `FAUCET_UNAVAILABLE` y el cliente pide a Friendbot. Si se filtra, solo se pierde testnet: se cambia la cuenta y se vuelve a fondear.

**Base por el puerto 443 (5 dic).** Los scripts del operador (`db:migrate`, `question:create`, `question:bulk`, `ops:daily` y los que usan `openContext`) abren Postgres con postgres.js. Si `PRAEV_DB_HTTP=1`, o si el puerto 5432 de un host que no es localhost no responde, usan `@neondatabase/serverless` por el puerto 443: un `Client` por WebSocket sobre TLS, porque las migraciones y la reconciliación necesitan una transacción en la misma sesión y el driver HTTPS de una sola consulta no la sostiene. `db:migrate` aplica cada archivo de `db/migrations` en orden, incluido `003_payments.sql`, con el mismo plan en los dos drivers: el SQL del archivo va en una sola consulta sin parámetros, así las varias sentencias de la migración entran en la transacción. La app de Next sigue con postgres.js. La URL no se imprime.
