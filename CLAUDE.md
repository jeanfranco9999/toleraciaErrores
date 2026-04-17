# Framework Tolerancia a Fallos — Contexto del Proyecto

## Objetivo
Framework de pruebas QA con **Playwright** para simular fallos en APIs web y verificar el comportamiento del frontend ante errores. Usa `page.route()` para interceptar peticiones y devolver respuestas simuladas.

## Stack
- **Playwright** `@playwright/test ^1.59.0`
- **Node.js** (ESModules — usa `import`, no `require`)
- `playwright.config.js` configurado con `headless: false`, reporte HTML, video/trace/screenshot en fallo

## Estructura de Archivos
```
FrameworkToleranciaAFallos/
├── CLAUDE.md                        # Este archivo
├── package.json
├── tests/
│   └── error-simulation.spec.js     # Tests de simulacion de errores HTTP
└── test-results/
    └── .last-run.json
```

## Convencion de Tests

### Archivo: `tests/error-simulation.spec.js`
- Usa extension `.spec.js` (no `.stec.js` — posible typo del usuario)
- Importa con `import { test } from "@playwright/test"`
- Cada test tiene **tags** en el nombre: `@error`, `@500`, `@404`, etc.
- Usa `page.pause()` al final para inspeccion manual en UI mode

### URLs en uso
- **API interceptada:** `https://api.cc-irdigital.pe/public/cc-auth-svc/api/v1/auth/session/login`
- **Web bajo prueba:** `https://rex-web-dev.cc-irdigital.pe/auth/login`

### Errores simulados actualmente
| Tag | Tipo | Status |
|-----|------|--------|
| `@500` | Internal Server Error | 500 |
| `@404` | Not Found | 404 |
| `@400` | Bad Request | 400 |
| `@401` | Unauthorized | 401 |
| `@403` | Forbidden | 403 |
| `@502` | Bad Gateway | 502 |
| `@503` | Service Unavailable | 503 |
| `@timeout` | Timeout (10s + abort) | — |
| `@network` | Sin conexion (abort) | — |
| `@data` | JSON invalido | 200 |
| `@data` | Respuesta vacia | 200 |
| `@data` | Datos incorrectos | 200 |

## Como ejecutar tests

```bash
# Todos los tests (navegador abierto automaticamente por config)
npx playwright test

# Test individual por tag — abre el navegador
npx playwright test --grep @500
npx playwright test --grep @401
npx playwright test --grep @timeout
npx playwright test --grep @network

# Grupo completo por nombre de describe
npx playwright test --grep "5xx"
npx playwright test --grep "4xx"
npx playwright test --grep "conectividad"
npx playwright test --grep "malformadas"

# Forzar headed aunque el config dijera lo contrario
npx playwright test --grep @500 --headed

# Modo UI — panel lateral con todos los tests, corre uno a uno con timeline visual
npx playwright test --ui

# Ver el reporte HTML despues de correr
npx playwright show-report
```

## Notas importantes
- Los tests usan `page.pause()` — pensados para inspeccion manual, no CI automatico
- El navegador se abre automaticamente (`headless: false` en `playwright.config.js`)
- Los logs de consola, peticiones y respuestas de red del frontend se imprimen en terminal (prefijos `[BROWSER]`, `[REQ]`, `[RES]`, `[PAGE ERROR]`)
- Video, trace y screenshot se guardan en `test-results/` solo cuando un test falla
- El reporte HTML se genera en `playwright-report/` y se abre automaticamente si hay fallos
