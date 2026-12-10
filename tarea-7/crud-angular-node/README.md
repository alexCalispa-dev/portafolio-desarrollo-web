# CRUD de Clientes con Angular y Node.js

Este proyecto es un sistema para administrar clientes con **login**. Después de iniciar sesión se pueden
ver, crear, editar y desactivar clientes. El administrador principal puede reactivar los registros.

Hice el frontend con **Angular**, el backend con **Node.js y Express**, y guardé los datos en **MySQL**.
Para mantener la sesión usé una **cookie** (no guardo ningún token en el navegador) y agregué
protección contra el ataque CSRF.

---

## Estructura del proyecto

```
crud-angular-node/
├── backend/                  API en Node.js + Express
│   ├── src/
│   │   ├── routes/           rutas de la API
│   │   ├── controllers/      reciben la petición y responden
│   │   ├── services/         reglas y validaciones
│   │   ├── repositories/     consultas SQL
│   │   ├── security/         cookie de sesión y CSRF
│   │   ├── middlewares/      protección de rutas, errores, cabeceras
│   │   └── db/               tablas y datos de ejemplo (migraciones)
│   ├── tests/                pruebas
│   ├── postman/ y http/      pruebas de la API
│   └── .env.example          plantilla de configuración
├── frontend/                 aplicación Angular
│   └── src/app/
│       ├── core/             servicio de login, guard e interceptor
│       └── features/         pantallas: login, clientes y administración
└── docs/DEMO.md              guion para grabar la demo
```

---

## Cómo ejecutarlo

Necesito tener instalado **Node.js 20 o superior** (se revisa con `node -v`) y **XAMPP** (solo uso MySQL).

### Backend

1. Abrir XAMPP y pulsar **Start** en **MySQL**.
2. Abrir una consola en la carpeta `backend` y crear el archivo `.env` **copiando** la plantilla:
   ```
   copy .env.example .env
   ```
   (Se copia, no se renombra: `.env.example` se queda como plantilla.)
3. Instalar y arrancar:
   ```
   npm install
   npm start
   ```
4. Si todo salió bien, la consola dice `API lista en http://localhost:3000/api/health`.
   Al abrir esa dirección en el navegador se ve `{"status":"ok"}`.

La primera vez, el programa crea solo la base de datos `crud_angular`, las tablas y los datos de ejemplo.

### Frontend

1. Abrir **otra** consola en la carpeta `frontend`.
2. Ejecutar:
   ```
   npm install
   npm start
   ```
3. Abrir <http://localhost:4200>.

### Usuarios de prueba

| Rol             | Correo             | Contraseña    | Puede                                              |
| --------------- | ------------------ | ------------- | -------------------------------------------------- |
| admin principal | `admin@demo.com`   | `Admin123!`   | administrar pacientes y entrar al dashboard        |
| usuario         | `usuario@demo.com` | `Usuario123!` | ver, crear y editar (sin acciones administrativas) |

El dashboard está disponible en `/admin`. Pacientes reutiliza el CRUD de clientes; Citas es una pantalla
inicial. Facturación permite elegir un paciente activo, describir un servicio, guardar la factura interna
y revisar su vista previa. Se conservan los datos del paciente de la fecha de emisión para volver a abrirla.
No es un comprobante tributario autorizado por el SRI.

---

## Variables de entorno (archivo `.env`)

Las claves y la configuración no están escritas en el código: las puse en el archivo `.env`, que no se sube al repositorio. La plantilla es `.env.example`. Las más importantes:

| Variable | Valor de ejemplo | Para qué sirve |

| `PORT` | `3000` | Puerto donde corre la API |
| `DB_HOST`, `DB_NAME` | `127.0.0.1`, `crud_angular` | Dónde está la base de datos y cómo se llama |
| `DB_USER`, `DB_PASS` | `root`, (vacía) | Usuario y contraseña de MySQL (en XAMPP no tiene contraseña) |
| `SESSION_SECRET` | texto largo | Clave con la que se firma la cookie de sesión. El servidor no arranca si falta |
| `SESSION_IDLE_MINUTES` | `30` | Minutos sin actividad antes de cerrar la sesión |
| `COOKIE_SECURE` | `false` | Debe ser `true` solo cuando se usa HTTPS |
| `COOKIE_SAMESITE` | `Strict` | Bloquea la cookie en peticiones que vienen de otras páginas |
| `LOGIN_MAX_ATTEMPTS`, `LOGIN_LOCK_MINUTES` | `5`, `15` | Intentos fallidos permitidos y minutos de bloqueo |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` (y `USER_...`) | ver `.env.example` | Cuenta administradora principal y usuario de prueba |

Para generar un `SESSION_SECRET` propio:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Base de datos

Usé **migraciones**: son archivos que crean las tablas (`src/db/migrations`) y los datos de ejemplo
(`src/db/seeds`). Una tabla llamada `migraciones` anota cuáles ya se aplicaron, y por eso cada una se
ejecuta una sola vez: si reinicio el servidor no se borra ni se duplica nada.

| Comando                         | Qué hace                                   |
| ------------------------------- | ------------------------------------------ |
| `npm run migrate`               | Aplica las migraciones que falten          |
| `npm run migrate:status`        | Muestra cuáles están aplicadas             |
| `npm run migrate:down -- --yes` | Revierte la última migración de estructura |

---

## Rutas de la API

| Ruta                                      | Requiere sesión                          | Qué hace                                                    |
| ----------------------------------------- | ---------------------------------------- | ----------------------------------------------------------- |
| `GET /api/auth/csrf`                      | no                                       | Entrega el token CSRF                                       | Considerar que para la tarea, dejo esta end-point para poder verificar |
| `POST /api/auth/login`                    | no                                       | Inicia sesión                                               |
| `POST /api/auth/logout`                   | sí                                       | Cierra sesión                                               |
| `GET /api/auth/me`                        | sí                                       | Datos del usuario actual                                    |
| `GET /api/clientes`                       | sí                                       | Lista los clientes (llena la tabla)                         |
| `GET /api/clientes?incluirInactivos=true` | sí, solo cuenta administradora principal | Lista activos e inactivos                                   |
| `POST /api/clientes`                      | sí                                       | Inserta un cliente                                          |
| `PUT /api/clientes/:id`                   | sí                                       | Actualiza un cliente                                        |
| `DELETE /api/clientes/:id`                | sí, solo cuenta administradora principal | Desactiva un cliente (`estado = 0`, no lo borra)            |
| `PUT /api/clientes/:id/estado`            | sí, solo cuenta administradora principal | Activa (`estado = 1`) o desactiva (`estado = 0`) un cliente |
| `GET /api/facturas`                       | sí, solo cuenta administradora principal | Lista las últimas 50 facturas internas                      |
| `GET /api/facturas/:id`                   | sí, solo cuenta administradora principal | Consulta una factura guardada                               |
| `POST /api/facturas`                      | sí, solo cuenta administradora principal | Guarda una factura interna de un paciente activo            |

**Códigos HTTP que uso:** 200 y 201 (correcto), 204 (baja lógica realizada), **400** (datos inválidos), **401** (sin sesión,
sesión vencida o contraseña incorrecta), **403** (falta el token CSRF o no tiene permiso), 404 (no existe),
409 (cédula repetida) y **429** (demasiados intentos de login).

---

## Cómo funciona la sesión y las cookies

- **Login:** el servidor revisa el correo y la contraseña (guardada con `bcrypt`, nunca en texto plano) y crea una sesión. Al navegador le manda una cookie llamada `app_session` que solo contiene el número de la sesión.
- **Banderas de la cookie:** `HttpOnly` (JavaScript no puede leerla), `SameSite=Strict` (no se envía desde otras páginas) y `Secure` (solo por HTTPS; en mi computador está apagada porque uso `http://localhost`).
- **withCredentials:** en el interceptor de Angular hice que todas las peticiones lleven la cookie.
- **CSRF:** el servidor también manda una cookie `XSRF-TOKEN`. Angular copia ese valor en la cabecera `X-XSRF-TOKEN` en cada POST, PUT y DELETE. Si no coincide, responde 403.
- **Sesión nueva al entrar:** al iniciar sesión cambio el ID de la sesión (se regenera), para evitar que alguien
  reutilice un ID anterior.
- **Expiración:** si pasan 30 minutos sin actividad responde 401 `SESSION_EXPIRED` y Angular manda al login con un aviso.
- **Reintentos:** después de 5 contraseñas incorrectas la cuenta se bloquea 15 minutos (429) y la pantalla muestra
  una cuenta regresiva.
- **Logout:** destruye la sesión en el servidor y borra las dos cookies.
- **Rutas protegidas:** en Angular las protege el guard `authGuard`; en el backend, el middleware `requireAuth`.

---

## Pruebas

**Automáticas**

| Dónde      | Comando               | Qué prueba                                                                                                       |
| ---------- | --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `backend`  | `npm test`            | Servicios, cookies, CSRF, login, bloqueo, expiración, roles, errores y facturas (82 pruebas, no necesitan MySQL) |
| `frontend` | `npm test`            | Servicio de login, interceptor, guard, stores, formularios, dashboard y facturación (57 pruebas)                 |
| `backend`  | `bash tests/smoke.sh` | Prueba contra el servidor real con MySQL (hay que tener el backend encendido; en Windows usar Git Bash)          |

**Manual en el navegador** (con F12 abierto → _Network_ y _Application → Cookies_). Marco lo que voy comprobando:

- [ ] **1. Autenticación:** `/clientes` sin sesión me manda al login; la contraseña mala muestra error; al cerrar sesión vuelvo al login.
- [ ] **1. Reintentos:** con 5 contraseñas malas aparece la cuenta regresiva.
- [ ] **2. Cookies:** `app_session` aparece con HttpOnly y SameSite=Strict; `document.cookie` no la muestra.
- [ ] **2. Sesión nueva:** el valor de `app_session` cambia después de iniciar sesión.
- [ ] **2. CSRF:** el POST de crear cliente lleva la cabecera `X-XSRF-TOKEN`.
- [ ] **3. Arquitectura:** el código está separado en rutas, controladores, servicios y repositorios, y no hay claves en el código.
- [ ] **4. Validación:** el formulario muestra los mensajes y el botón Guardar se deshabilita si hay errores.
- [ ] **5. Baja lógica:** desactivar oculta al cliente de la lista normal, conserva el registro y permite reactivarlo desde Administración.
- [ ] **5. Administración:** solo la cuenta indicada por `ADMIN_EMAIL` puede entrar al dashboard, consultar inactivos y cambiar estados.
- [ ] **5. Errores:** con el backend apagado aparece "No se pudo conectar con el servidor"; las cuentas no autorizadas reciben 403.
- [ ] **6. Entregables:** se puede levantar el proyecto siguiendo solo este README.

### Facturación interna

En `/admin/facturacion` hay dos pestañas. **Nueva factura** muestra a la izquierda el buscador, los datos del
paciente seleccionado y el detalle del servicio; a la derecha aparece la vista previa en vivo. Pulsa
**Guardar factura** y luego **Imprimir / Guardar PDF**. **Historial** muestra las últimas 50 facturas;
**Ver / Imprimir** abre una vista individual con solo el documento y sus acciones. Con `SEED_DEMO=true`,
la instalación carga una factura inicial para Ana Torres y otra para Luis Mendoza.

El diálogo del navegador permite elegir **Guardar como PDF**; desactiva **Encabezados y pies de página**
en sus ajustes para que no aparezcan la fecha, el título, la URL o el número de página.

El sistema copia los datos del paciente al guardar, no incluye impuestos y solo el administrador principal
puede consultar o emitir facturas. Las dos facturas precargadas son datos de demostración y usan pacientes
de prueba. Este documento interno no reemplaza una factura tributaria autorizada por el SRI. La antigua ruta
`/admin/reportes` redirige a Facturación.

### Postman y archivo `.http`

> **IMPORTANTE — CONTENIDO ADICIONAL.** Esta parte no hace falta para usar el sistema. Postman y el archivo
> `.http` sirven para **probar la API directamente, sin el frontend**.
>
> **Postman** (`backend/postman/collection.json`):
>
> 1. En Postman, botón **Import** y elegir ese archivo.
> 2. Revisar que la variable `baseUrl` sea `http://localhost:3000`.
> 3. Abrir el **Runner** y ejecutar toda la colección en orden.
> 4. Resultado esperado: 27 peticiones y 54 pruebas en verde. La colección se ejecutó con Newman
>    (`npx newman run backend/postman/collection.json`) y dio 0 fallas.
>
> **Archivo `.http`** (`backend/http/requests.http`): instalar la extensión _REST Client_ en VS Code, abrirlo y
> pulsar **Send Request** en cada bloque, de arriba hacia abajo. En los bloques 2 y 3 se esperan errores
> (401 y 403) a propósito.

---

## Demo

Los archivos .gif tiene descripción de la prueba en su nombre:
En la ruta: `tarea-5\crud-angular-node\docs`

---

## Problemas comunes

| Mensaje | Qué hacer |

| `Falta SESSION_SECRET` | No existe el `.env` o se llama distinto (por ejemplo `.env.txt`) |
| `ECONNREFUSED ...3306` | MySQL no está encendido en XAMPP |
| `Access denied for user 'root'` | Mi MySQL tiene contraseña: hay que escribirla en `DB_PASS` |
| `EADDRINUSE ...3000` | El puerto 3000 está ocupado: cambiar `PORT` en `.env` y el `target` en `frontend/proxy.conf.json` |
| El frontend dice "No se pudo conectar" | El backend no está encendido: revisar <http://localhost:3000/api/health> |
| Login responde 429 | La cuenta se bloqueó: esperar 15 minutos o en phpMyAdmin ejecutar `UPDATE usuarios SET intentos_fallidos=0, bloqueado_hasta=NULL;` |
| Quiero empezar de cero | Eliminar la base `crud_angular` en phpMyAdmin y volver a ejecutar `npm start` |

---
