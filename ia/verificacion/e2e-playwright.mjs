import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:3001";
const SHOTS = new URL("./shots/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const results = [];
const check = (name, ok, extra = "") => {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

async function login(user, pass) {
  await page.goto(`${BASE}/login`);
  await page.fill("#username", user);
  await page.fill("#password", pass);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

// 1. Sin sesión -> login
await page.goto(`${BASE}/products`);
check("sin sesión redirige a /login", page.url().endsWith("/login"));
await page.screenshot({ path: SHOTS + "01-login.png" });

// 1b. Mostrar / ocultar contraseña
await page.fill("#password", "secreta");
await page.getByRole("button", { name: "Mostrar contraseña" }).click();
const shown = await page.getAttribute("#password", "type");
await page.getByRole("button", { name: "Ocultar contraseña" }).click();
check("botón mostrar/ocultar contraseña", shown === "text" && (await page.getAttribute("#password", "type")) === "password");

// 2. Credenciales inválidas
await login("admin@prueba.local", "mala");
await page.getByText("Usuario o contraseña incorrectos").waitFor({ timeout: 10000 });
check("login inválido muestra mensaje genérico", true);
await page.screenshot({ path: SHOTS + "02-login-error.png" });

// 3. Login admin
await login("admin@prueba.local", "Admin123!");
await page.waitForURL("**/products", { timeout: 15000 });
await page.getByText("productos", { exact: false }).first().waitFor();
const counter = await page.locator("text=/\\d+ de \\d+ productos/").innerText();
check("admin ve el listado", /108 de 108|\d+ de \d+/.test(counter), counter);
check("admin ve botón Nuevo producto", await page.getByRole("link", { name: "Nuevo producto" }).isVisible());
const cookies = await ctx.cookies();
const session = cookies.find((c) => c.name === "session");
check("token en cookie httpOnly", !!session && session.httpOnly, `httpOnly=${session?.httpOnly} sameSite=${session?.sameSite}`);
const ls = await page.evaluate(() => JSON.stringify(localStorage));
check("token NO está en localStorage", !ls.includes("eyJ"), ls);
const jsCookie = await page.evaluate(() => document.cookie);
check("token NO legible desde document.cookie", !jsCookie.includes("session="));
await page.screenshot({ path: SHOTS + "03-products-admin.png", fullPage: true });

// 4. Búsqueda
await page.fill("input[aria-label='Buscar productos']", "yogur");
await page.waitForFunction(() => !/^108 de 108/.test(document.body.innerText.match(/\d+ de \d+ productos/)?.[0] ?? ""));
const filtered = await page.locator("text=/\\d+ de \\d+ productos/").innerText();
check("búsqueda filtra", !filtered.startsWith("108 de"), filtered);
await page.fill("input[aria-label='Buscar productos']", "");

// 5. Crear: validaciones del front
await page.getByRole("link", { name: "Nuevo producto" }).click();
await page.waitForURL("**/products/new");
await page.getByRole("button", { name: "Guardar" }).click();
await page.getByText("El código UPC es obligatorio").waitFor();
check("front valida obligatorios", (await page.getByText("La categoría es obligatoria").count()) === 1 && (await page.getByText("La subcategoría es obligatoria").count()) === 1);
check("subcategoría deshabilitada sin categoría", await page.locator("#subCategoryCode").isDisabled());
await page.screenshot({ path: SHOTS + "04-form-required.png" });

// UPC duplicado (409 desde la API)
await page.fill("#upcCode", "010433218194");
await page.click("#categoryCode");
await page.getByRole("option", { name: "Bebidas" }).click();
await page.waitForFunction(() => !document.querySelector("#subCategoryCode")?.hasAttribute("disabled"));
await page.click("#subCategoryCode");
const subOptions = await page.getByRole("option").allInnerTexts();
check("HU-E3 subcategorías de Bebidas", subOptions.join(",") === "Agua,Energizantes e hidratantes,Gaseosas,Jugos y tés", subOptions.join(","));
await page.getByRole("option", { name: "Agua", exact: true }).click();
await page.getByRole("button", { name: "Guardar" }).click();
await page.getByText("Ya existe un producto con el código UPC 010433218194").waitFor({ timeout: 10000 });
check("UPC duplicado muestra error en el campo (409) con enlace al producto existente", await page.getByRole("link", { name: "Ver producto existente" }).isVisible());
await page.screenshot({ path: SHOTS + "05-form-duplicate.png" });

// Cambiar categoría limpia la subcategoría
await page.click("#categoryCode");
await page.getByRole("option", { name: "Lácteos" }).click();
await page.waitForFunction(() => !document.querySelector("#subCategoryCode")?.hasAttribute("disabled"));
const subText = await page.locator("#subCategoryCode").innerText();
check("HU-E3 cambiar categoría limpia la subcategoría", subText.includes("Selecciona"), subText);

// Dígito verificador
await page.fill("#upcCode", "123456789013");
await page.click("#subCategoryCode");
await page.getByRole("option", { name: "Yogures" }).click();
await page.getByRole("button", { name: "Guardar" }).click();
await page.getByText("(verificador) debería ser 2").waitFor();
check("front valida dígito verificador e indica el correcto", true);

// Crear válido
await page.fill("#upcCode", "036000291452");
await page.fill("#upcDescription", "Producto E2E");
await page.getByRole("button", { name: "Guardar" }).click();
await page.waitForURL("**/products", { timeout: 15000 });
await page.getByText("Producto 036000291452 registrado").waitFor();
check("crear muestra confirmación y vuelve al listado", true);
await page.fill("input[aria-label='Buscar productos']", "036000291452");
await page.getByText("Producto E2E").waitFor();
check("producto nuevo aparece en el listado", true);
await page.screenshot({ path: SHOTS + "06-created.png" });

// Detalle
await page.getByRole("link", { name: "Ver 036000291452" }).click();
await page.waitForURL(/\/products\/\d+$/);
const detail = await page.locator("dl").innerText();
check("detalle muestra auditoría del usuario", detail.includes("admin@prueba.local") && /\d{1,2} [a-z]{3} \d{4}, \d\d:\d\d UTC/.test(detail));
await page.screenshot({ path: SHOTS + "07-detail.png" });
const productUrl = page.url();

// Editar
await page.getByRole("link", { name: "Editar" }).click();
await page.waitForURL("**/edit");
await page.fill("#upcDescription", "Producto E2E editado");
await page.screenshot({ path: SHOTS + "08-edit.png" });
await page.getByRole("button", { name: "Guardar" }).click();
await page.waitForURL("**/products", { timeout: 15000 });
await page.getByText("actualizado").waitFor();
check("editar actualiza", true);

// Eliminar con confirmación
await page.fill("input[aria-label='Buscar productos']", "036000291452");
await page.getByRole("button", { name: "Eliminar 036000291452" }).click();
await page.getByText("¿Eliminar este producto?").waitFor();
await page.screenshot({ path: SHOTS + "09-delete-confirm.png" });
await page.getByRole("button", { name: "Cancelar" }).click();
check("cancelar no elimina", await page.locator("td", { hasText: "Producto E2E editado" }).isVisible());
await page.getByRole("button", { name: "Eliminar 036000291452" }).click();
await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar" }).click();
await page.getByText("Producto 036000291452 eliminado").waitFor();
await page.getByText("No hay productos que coincidan").waitFor();
check("eliminar quita el producto del listado", true);

// 404
await page.goto(productUrl);
await page.getByText("El producto no existe").waitFor();
check("detalle de id inexistente muestra 'no existe'", true);

// Logout
await page.goto(`${BASE}/products`);
await page.getByRole("button", { name: "Menú de usuario" }).click();
await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
await page.waitForURL("**/login");
check("logout vuelve al login y descarta la cookie", !(await ctx.cookies()).some((c) => c.name === "session"));

// Manager
await login("manager@prueba.local", "Manager123!");
await page.waitForURL("**/products", { timeout: 15000 });
await page.locator("text=/\\d+ de \\d+ productos/").waitFor();
check("manager ve el listado", true);
check("manager NO ve Nuevo producto", (await page.getByRole("link", { name: "Nuevo producto" }).count()) === 0);
check("manager NO ve editar/eliminar", (await page.locator("[aria-label^='Editar'], [aria-label^='Eliminar']").count()) === 0);
await page.screenshot({ path: SHOTS + "10-products-manager.png", fullPage: true });
await page.locator("[aria-label^='Ver ']").first().click();
await page.waitForURL(/\/products\/\d+$/);
check("manager ve detalle sin acciones", (await page.getByRole("link", { name: "Editar" }).count()) === 0);
await page.goto(`${BASE}/products/new`);
await page.waitForURL("**/products", { timeout: 10000 });
await page.getByText("Tu rol no tiene permiso").waitFor();
check("manager en /products/new es redirigido con aviso", true);
await page.screenshot({ path: SHOTS + "11-manager-forbidden.png" });

// Mobile
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/products`);
await page.screenshot({ path: SHOTS + "12-mobile.png", fullPage: false });

await browser.close();
console.log(results.join("\n"));
console.log(errors.length ? "\nErrores de consola:\n" + errors.join("\n") : "\nSin errores de consola");
