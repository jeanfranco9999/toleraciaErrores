import { test, expect } from "@playwright/test";

// ─────────────────────────────────────────────
// Configuración
// ─────────────────────────────────────────────
const API_URL = /https:\/\/api.cc-irdigital.pe\/autoatencion\/cc-api-customers\/customers\/PVEA\?searchValue=.*&searchType=IDENTITY_DOCUMENT/;
const WEB_URL = "https://rex-web-dev.cc-irdigital.pe/auth/login";

// ─────────────────────────────────────────────
// Observabilidad: consola + red en cada test
// ─────────────────────────────────────────────

/** Adjunta listeners de consola y red a una página antes de navegar. */
function attachObservers(page) {
  // — Logs de consola del frontend —
  page.on("console", (msg) => {
    const level = msg.type().toUpperCase().padEnd(5);
    console.log(`  [BROWSER ${level}] ${msg.text()}`);
  });

  // — Errores no capturados del frontend —
  page.on("pageerror", (err) => {
    console.error(`  [PAGE ERROR] ${err.message}`);
  });

  // — Peticiones de red —
  page.on("request", (req) => {
    if (req.url().includes("cc-irdigital")) {
      console.log(`  [REQ] ${req.method()} ${req.url()}`);
    }
  });

  // — Respuestas de red (incluyendo las simuladas) —
  page.on("response", (res) => {
    if (res.url().includes("cc-irdigital")) {
      console.log(`  [RES] ${res.status()} ${res.url()}`);
    }
  });
}

/**
 * Construye una respuesta JSON estándar para simular errores de API.
 * @param {number} status  - Código HTTP
 * @param {string} message - Mensaje descriptivo
 * @param {object} [extra] - Campos adicionales opcionales
 */
function buildErrorBody(status, message, extra = {}) {
  return JSON.stringify({ status, message, timestamp: new Date().toISOString(), ...extra });
}

const JSON_HEADERS = { "Content-Type": "application/json" };

// Aplica los observers en todos los tests automáticamente
test.beforeEach(async ({ page }) => {
  attachObservers(page);
});

// ─────────────────────────────────────────────
// Helper: navegar al login e interceptar la API
// ─────────────────────────────────────────────
async function setupRouteAndNavigate(page, fulfillOptions) {
  await page.route(API_URL, (route) => route.fulfill(fulfillOptions));
  await page.goto(WEB_URL);
}

// ─────────────────────────────────────────────
// GRUPO 1 — Errores de servidor (5xx)
// ─────────────────────────────────────────────
test.describe("Errores de servidor (5xx)", () => {

  test("@error @500 Error 500 - Internal Server Error", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 500,
      headers: JSON_HEADERS,
      body: buildErrorBody(500, "Internal Server Error"),
    });

    await expect(page).toHaveURL(WEB_URL);
    // Verificar que el frontend muestra algun mensaje de error al usuario
    // await expect(page.getByText(/error|problema|intente/i)).toBeVisible();
    await page.pause();
  });

  test("@error @502 Error 502 - Bad Gateway", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 502,
      headers: JSON_HEADERS,
      body: buildErrorBody(502, "Bad Gateway"),
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

  test("@error @503 Error 503 - Service Unavailable", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 503,
      headers: JSON_HEADERS,
      body: buildErrorBody(503, "Service Unavailable"),
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

});

// ─────────────────────────────────────────────
// GRUPO 2 — Errores de cliente (4xx)
// ─────────────────────────────────────────────
test.describe("Errores de cliente (4xx)", () => {

  test("@error @400 Error 400 - Bad Request", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 400,
      headers: JSON_HEADERS,
      body: buildErrorBody(400, "Bad Request", {
        details: "Los campos enviados no son válidos.",
      }),
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

  test("@error @401 Error 401 - Unauthorized", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 401,
      headers: JSON_HEADERS,
      body: buildErrorBody(401, "Unauthorized", {
        details: "Credenciales inválidas o sesión expirada.",
      }),
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

  test("@error @403 Error 403 - Forbidden", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 403,
      headers: JSON_HEADERS,
      body: buildErrorBody(403, "Forbidden", {
        details: "No tienes permisos para realizar esta acción.",
      }),
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

  test("@error @404 Error 404 - Not Found", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 404,
      headers: JSON_HEADERS,
      body: buildErrorBody(404, "Not Found", {
        details: "El recurso solicitado no existe.",
      }),
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

});

// ─────────────────────────────────────────────
// GRUPO 3 — Problemas de conectividad
// ─────────────────────────────────────────────
test.describe("Problemas de conectividad", () => {

  test("@error @timeout Timeout — respuesta tardía (10 s)", async ({ page }) => {
    test.setTimeout(30_000); // dar margen al test completo

    await page.route(API_URL, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 10_000));
      await route.abort("timedout");
    });

    await page.goto(WEB_URL);
    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

  test("@error @network Error de red — sin conexión (abort inmediato)", async ({ page }) => {
    await page.route(API_URL, (route) => route.abort("connectionrefused"));
    await page.goto(WEB_URL);

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

});

// ─────────────────────────────────────────────
// GRUPO 4 — Respuestas malformadas (data)
// ─────────────────────────────────────────────
test.describe("Respuestas malformadas (data)", () => {

  test("@error @data JSON inválido", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 200,
      headers: JSON_HEADERS,
      body: "{ invalid: json, missing_quotes }",
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

  test("@error @data Respuesta vacía (body vacío)", async ({ page }) => {
    await setupRouteAndNavigate(page, {
      status: 200,
      headers: JSON_HEADERS,
      body: "",
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

  test("@error @data Datos con estructura incorrecta", async ({ page }) => {
    // Simula que la API devuelve campos inesperados o tipos erróneos
    await setupRouteAndNavigate(page, {
      status: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        success: false,
        token: null,
        userId: "NOT_A_NUMBER",
        roles: "admin", // debería ser un array
      }),
    });

    await expect(page).toHaveURL(WEB_URL);
    await page.pause();
  });

});
