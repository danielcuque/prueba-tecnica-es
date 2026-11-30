// Genera docs/postman/catalogo-upc-auth.postman_collection.json (Postman v2.1).
// Uso: node docs/postman/build-collection.mjs docs/postman/catalogo-upc-auth.postman_collection.json
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const OUT = process.argv[2];

const lines = (s) => s.trim().split("\n");
const test = (code) => [{ listen: "test", script: { type: "text/javascript", exec: lines(code) } }];
const pre = (code) => ({ listen: "prerequest", script: { type: "text/javascript", exec: lines(code) } });

const json = (obj) => ({
  mode: "raw",
  raw: JSON.stringify(obj, null, 2),
  options: { raw: { language: "json" } },
});

function req(name, { method = "GET", path, auth, body, headers = [], description, tests, prerequest }) {
  const header = [...headers];
  if (auth) header.push({ key: "Authorization", value: `Bearer ${auth}` });
  if (body) header.push({ key: "Content-Type", value: "application/json" });
  const [rawPath, query] = path.split("?");
  return {
    name,
    event: [...(prerequest ? [pre(prerequest)] : []), ...test(tests)],
    request: {
      method,
      header,
      ...(body ? { body: json(body) } : {}),
      url: {
        raw: `{{baseUrl}}${path}`,
        host: ["{{baseUrl}}"],
        path: rawPath.split("/").filter(Boolean),
        ...(query
          ? { query: query.split("&").map((kv) => { const [key, value] = kv.split("="); return { key, value }; }) }
          : {}),
      },
      description,
    },
  };
}

const decodeJwt = `
function decodeJwt(token) {
  const part = (i) => {
    let b64 = token.split(".")[i].replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    return JSON.parse(CryptoJS.enc.Base64.parse(b64).toString(CryptoJS.enc.Utf8));
  };
  return { header: part(0), payload: part(1) };
}`;

// Firma un JWT HS256 con un secreto arbitrario (CryptoJS viene incluido en Postman).
const signWithSecret = `
function b64url(wordArrayOrString) {
  const wa = typeof wordArrayOrString === "string" ? CryptoJS.enc.Utf8.parse(wordArrayOrString) : wordArrayOrString;
  return CryptoJS.enc.Base64.stringify(wa).replace(/=+$/, "").replace(/\\+/g, "-").replace(/\\//g, "_");
}
function signHS256(payload, secret) {
  const data = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" })) + "." + b64url(JSON.stringify(payload));
  return data + "." + b64url(CryptoJS.HmacSHA256(data, secret));
}`;

const GENERIC_401 = "Usuario o contraseña incorrectos";

const login = [
  req("Login admin → 200 { accessToken } (HS256, con rol y expiración)", {
    method: "POST",
    path: "/auth/login",
    body: { username: "{{adminUser}}", password: "{{adminPassword}}" },
    description: `**PDF:** \`GET /auth/login?username=&password=\` devuelve \`{ accessToken }\`; JWT HS256 con el rol; el token no expira.

**Implementación:** \`POST /auth/login\` con body JSON (las credenciales no van en la URL, que queda en logs e historial). JWT HS256 con \`role\` y con \`exp\` (JWT_EXPIRES_IN=8h).

Guarda el token en la variable \`adminToken\`.`,
    tests: `
${decodeJwt}
pm.test("200 OK", () => pm.response.to.have.status(200));
const body = pm.response.json();
pm.test("Responde { accessToken }", () => pm.expect(body).to.have.property("accessToken").that.is.a("string"));
const { header, payload } = decodeJwt(body.accessToken);
pm.test("Firmado con HS256", () => pm.expect(header.alg).to.eql("HS256"));
pm.test("Incluye el rol admin", () => pm.expect(payload.role).to.eql("admin"));
pm.test("Tiene expiración (decisión: el token SÍ expira)", () => pm.expect(payload.exp).to.be.above(Math.floor(Date.now() / 1000)));
pm.collectionVariables.set("adminToken", body.accessToken);`,
  }),
  req("Login manager → 200 (rol manager)", {
    method: "POST",
    path: "/auth/login",
    body: { username: "{{managerUser}}", password: "{{managerPassword}}" },
    description: "Guarda el token en la variable `managerToken`.",
    tests: `
${decodeJwt}
pm.test("200 OK", () => pm.response.to.have.status(200));
const token = pm.response.json().accessToken;
pm.test("Incluye el rol manager", () => pm.expect(decodeJwt(token).payload.role).to.eql("manager"));
pm.collectionVariables.set("managerToken", token);`,
  }),
  req("Login con contraseña incorrecta → 401 mensaje genérico", {
    method: "POST",
    path: "/auth/login",
    body: { username: "{{adminUser}}", password: "incorrecta" },
    description: `**PDF (HU-03 #2):** el 401 debe indicar si el usuario no existe o si la contraseña es incorrecta.

**Implementación:** mismo mensaje en ambos casos para no revelar qué usuarios existen (enumeración de usuarios).`,
    tests: `
pm.test("401", () => pm.response.to.have.status(401));
pm.test("Mensaje genérico", () => pm.expect(pm.response.json().message).to.eql("${GENERIC_401}"));`,
  }),
  req("Login con usuario inexistente → 401 mismo mensaje", {
    method: "POST",
    path: "/auth/login",
    body: { username: "noexiste@prueba.local", password: "lo-que-sea" },
    description: "Debe responder exactamente igual que con contraseña incorrecta.",
    tests: `
pm.test("401", () => pm.response.to.have.status(401));
pm.test("Mismo mensaje que contraseña incorrecta", () => pm.expect(pm.response.json().message).to.eql("${GENERIC_401}"));`,
  }),
  req("Login sin campos → 400 con error por campo", {
    method: "POST",
    path: "/auth/login",
    body: {},
    description: "Validación del body: cada campo obligatorio reporta su error.",
    tests: `
pm.test("400", () => pm.response.to.have.status(400));
const errors = pm.response.json().errors;
pm.test("Error en username", () => pm.expect(errors).to.have.property("username"));
pm.test("Error en password", () => pm.expect(errors).to.have.property("password"));`,
  }),
  req("Login por GET con credenciales en la URL (como pedía el PDF) → 405", {
    path: "/auth/login?username={{adminUser}}&password={{adminPassword}}",
    description: `Request **literal del PDF**. Responde 405 con un mensaje que indica usar POST: las credenciales en la URL quedan en logs del servidor, proxies e historial del navegador.`,
    tests: `
pm.test("405 Method Not Allowed", () => pm.response.to.have.status(405));
pm.test("No entrega token", () => pm.expect(pm.response.json()).to.not.have.property("accessToken"));
pm.test("Explica que se use POST", () => pm.expect(pm.response.json().message).to.include("POST"));`,
  }),
];

const tokens = [
  req("GET /products sin token → 401", {
    path: "/products",
    description: "Todos los endpoints de productos y categorías requieren un token válido.",
    tests: `pm.test("401", () => pm.response.to.have.status(401));`,
  }),
  req("GET /categories sin token → 401", {
    path: "/categories",
    tests: `pm.test("401", () => pm.response.to.have.status(401));`,
  }),
  req("GET /categories/BEB/subcategories sin token → 401", {
    path: "/categories/BEB/subcategories",
    tests: `pm.test("401", () => pm.response.to.have.status(401));`,
  }),
  req("GET /products con token mal formado → 401", {
    path: "/products",
    auth: "esto-no-es-un-jwt",
    tests: `pm.test("401", () => pm.response.to.have.status(401));`,
  }),
  req("GET /products con token alterado (firma inválida) → 401", {
    path: "/products",
    auth: "{{tamperedToken}}",
    description: "Se toma el token real de manager y se cambia el rol a admin en el payload sin volver a firmar.",
    prerequest: `
const [h, , s] = pm.collectionVariables.get("managerToken").split(".");
const payload = { sub: 2, username: "manager@prueba.local", role: "admin" };
const b64 = CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(JSON.stringify(payload))).replace(/=+$/, "").replace(/\\+/g, "-").replace(/\\//g, "_");
pm.collectionVariables.set("tamperedToken", [h, b64, s].join("."));`,
    tests: `pm.test("401", () => pm.response.to.have.status(401));`,
  }),
  req("GET /products con token sin firma (alg: none) → 401", {
    path: "/products",
    auth: "{{unsignedToken}}",
    description: "Ataque clásico: un JWT con `alg: none` y sin firma. La API solo acepta HS256.",
    prerequest: `
const enc = (o) => CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(JSON.stringify(o))).replace(/=+$/, "").replace(/\\+/g, "-").replace(/\\//g, "_");
pm.collectionVariables.set("unsignedToken", enc({ alg: "none", typ: "JWT" }) + "." + enc({ sub: 1, username: "admin@prueba.local", role: "admin" }) + ".");`,
    tests: `pm.test("401", () => pm.response.to.have.status(401));`,
  }),
  req("Token admin firmado con un secreto propio + header X-Jwt-Secret → 401", {
    path: "/products",
    auth: "{{forgedToken}}",
    headers: [{ key: "X-Jwt-Secret", value: "{{clientSecret}}" }],
    description: `**PDF:** el Front envía el JWT_SECRET en el header \`X-Jwt-Secret\` y la API firma y valida con ese secreto.

**Riesgo:** quien conozca o invente un secreto puede **fabricar un token de admin**, que es justo lo que hace este request (firma un token admin con \`clientSecret\` y envía ese mismo secreto en el header).

**Implementación:** el secreto vive solo en la API y el header se ignora → 401.`,
    prerequest: `
${signWithSecret}
const now = Math.floor(Date.now() / 1000);
pm.collectionVariables.set("forgedToken", signHS256({ sub: 1, username: "admin@prueba.local", role: "admin", iat: now }, pm.collectionVariables.get("clientSecret")));`,
    tests: `pm.test("401: no se acepta un token firmado con un secreto enviado por el cliente", () => pm.response.to.have.status(401));`,
  }),
  req("GET /products con token válido (aunque envíe X-Jwt-Secret) → 200", {
    path: "/products",
    auth: "{{managerToken}}",
    headers: [{ key: "X-Jwt-Secret", value: "{{clientSecret}}" }],
    description: "El header `X-Jwt-Secret` no afecta: un token válido sigue funcionando.",
    tests: `
pm.test("200", () => pm.response.to.have.status(200));
pm.test("Devuelve el catálogo", () => pm.expect(pm.response.json()).to.be.an("array").that.is.not.empty);`,
  }),
  req("GET /auth/me → usuario y rol del token", {
    path: "/auth/me",
    auth: "{{adminToken}}",
    tests: `
pm.test("200", () => pm.response.to.have.status(200));
pm.test("Rol admin", () => pm.expect(pm.response.json().role).to.eql("admin"));`,
  }),
];

const product = (upcVar) => ({
  upcCode: `{{${upcVar}}}`,
  upcDescription: "Producto de prueba Postman",
  categoryCode: "BEB",
  subCategoryCode: "BEB-AGU",
});

const genUpc = `
// UPC-A válido aleatorio: 11 dígitos + dígito verificador.
const d = Array.from({ length: 11 }, (_, i) => (i === 0 ? 9 : Math.floor(Math.random() * 10)));
const sum = d.reduce((acc, n, i) => acc + (i % 2 === 0 ? n * 3 : n), 0);
pm.collectionVariables.set("newUpc", d.join("") + ((10 - (sum % 10)) % 10));`;

const roles = [
  req("Manager consulta productos (GET) → 200", {
    path: "/products",
    auth: "{{managerToken}}",
    tests: `pm.test("200", () => pm.response.to.have.status(200));`,
  }),
  req("Manager consulta categorías (GET) → 200", {
    path: "/categories",
    auth: "{{managerToken}}",
    tests: `pm.test("200", () => pm.response.to.have.status(200));`,
  }),
  req("Manager intenta crear (POST) → 403", {
    method: "POST",
    path: "/products",
    auth: "{{managerToken}}",
    body: product("newUpc"),
    prerequest: genUpc,
    tests: `pm.test("403", () => pm.response.to.have.status(403));`,
  }),
  req("Manager intenta editar (PUT) → 403", {
    method: "PUT",
    path: "/products/1",
    auth: "{{managerToken}}",
    body: product("newUpc"),
    tests: `pm.test("403", () => pm.response.to.have.status(403));`,
  }),
  req("Manager intenta eliminar (DELETE) → 403", {
    method: "DELETE",
    path: "/products/1",
    auth: "{{managerToken}}",
    tests: `pm.test("403", () => pm.response.to.have.status(403));`,
  }),
  req("Token en el body (como pedía el PDF) sin header → 401", {
    method: "POST",
    path: "/products",
    body: { ...product("newUpc"), token: "{{adminToken}}" },
    description: `**PDF:** en crear, editar y eliminar el token va en el body (campo \`token\`).

**Implementación:** el token va en \`Authorization: Bearer\` en todos los métodos (estándar; no mezcla autenticación con datos). Sin header → 401.`,
    tests: `pm.test("401", () => pm.response.to.have.status(401));`,
  }),
  req("Admin crea producto (POST) → 201", {
    method: "POST",
    path: "/products",
    auth: "{{adminToken}}",
    body: product("newUpc"),
    description: "La auditoría (fecha y usuario) la fija la API.",
    tests: `
pm.test("201", () => pm.response.to.have.status(201));
const p = pm.response.json();
pm.test("addedBy es el usuario del token", () => pm.expect(p.addedBy).to.eql(pm.collectionVariables.get("adminUser")));
pm.test("Fecha ISO 8601 UTC sin milisegundos", () => pm.expect(p.dateAdded).to.match(/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z$/));
pm.collectionVariables.set("createdId", p.id);`,
  }),
  req("Admin edita producto (PUT) → 200", {
    method: "PUT",
    path: "/products/{{createdId}}",
    auth: "{{adminToken}}",
    body: { ...product("newUpc"), upcDescription: "Producto de prueba Postman (editado)" },
    tests: `
pm.test("200", () => pm.response.to.have.status(200));
pm.test("modifiedBy es el usuario del token", () => pm.expect(pm.response.json().modifiedBy).to.eql(pm.collectionVariables.get("adminUser")));`,
  }),
  req("Admin elimina producto (DELETE) → 204", {
    method: "DELETE",
    path: "/products/{{createdId}}",
    auth: "{{adminToken}}",
    description: "Se usa `DELETE` en lugar de `GET /products/:id/delete`: un GET no debe modificar datos.",
    tests: `pm.test("204", () => pm.response.to.have.status(204));`,
  }),
  req("Eliminar de nuevo → 404", {
    method: "DELETE",
    path: "/products/{{createdId}}",
    auth: "{{adminToken}}",
    tests: `pm.test("404", () => pm.response.to.have.status(404));`,
  }),
];

const collection = {
  info: {
    name: "Catálogo UPC · Autenticación y roles",
    description: `Pruebas de la sección 7 (Autenticación) del enunciado contra la API NestJS.

Ejecutar en orden (Runner de Postman o \`npx newman run\`). Requiere la API en \`baseUrl\` con la carga inicial ejecutada.

Donde la API se aparta del texto del PDF por seguridad, la descripción del request lo explica (ver también README → Supuestos y decisiones).

**Contraseñas legibles en la BD:** no se prueba aquí: se guardan con bcrypt; soporte usa \`npm run user:reset-password\`.`,
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:3000" },
    { key: "adminUser", value: "admin@prueba.local" },
    { key: "adminPassword", value: "Admin123!" },
    { key: "managerUser", value: "manager@prueba.local" },
    { key: "managerPassword", value: "Manager123!" },
    { key: "clientSecret", value: "secreto-elegido-por-el-cliente" },
    { key: "adminToken", value: "" },
    { key: "managerToken", value: "" },
    { key: "tamperedToken", value: "" },
    { key: "unsignedToken", value: "" },
    { key: "forgedToken", value: "" },
    { key: "newUpc", value: "" },
    { key: "createdId", value: "" },
  ],
  item: [
    { name: "1. Login", item: login },
    { name: "2. Validación del token (401)", item: tokens },
    { name: "3. Roles y permisos (403)", item: roles },
  ],
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(collection, null, 2) + "\n");
console.log("ok", OUT);
