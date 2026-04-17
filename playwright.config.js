// @ts-check
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",

  // Cada test tiene page.pause() — se necesita tiempo extra para inspección manual
  timeout: 60_000,

  use: {
    headless: false,          // Muestra el navegador en cada test
    viewport: { width: 1280, height: 720 },

    // Graba video y trace solo cuando un test falla
    video: "retain-on-failure",
    trace: "retain-on-failure",

    // Captura screenshot automático al fallar
    screenshot: "only-on-failure",
  },

  // Reporte HTML interactivo generado en ./playwright-report/
  reporter: [
    ["list"],                 // Salida en consola mientras corre
    ["html", { open: "on-failure" }], // Abre el HTML solo si hay fallos
  ],
});
