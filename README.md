# Outfy · API

Backend de **Outfy**, la app para crear outfits con tu propia ropa. El frontend (Angular) está en el repositorio [`outfy`](https://github.com/CristianCervera/outfy).

**Stack:** NestJS 12 · TypeScript · PostgreSQL 16 · TypeORM (con migraciones) · JWT · sharp (procesado de fotos) · Open-Meteo (tiempo, sin API key).

Las fotos se guardan en PostgreSQL (tabla `photos`, ya reducidas a WebP), así que la API no depende del disco del servidor. Las fotos subidas que nunca llegan a asociarse a una prenda se borran solas a las 24 h.

## Qué hace

| Área | Descripción |
| --- | --- |
| **Autenticación** | Registro, login con JWT, perfil, cambio de contraseña. Guard global: todo requiere sesión salvo lo marcado `@Public()`. El usuario se recarga en cada petición, así que desactivar o cambiar el rol tiene efecto inmediato. |
| **Roles** | `USER`: su armario, prendas y outfits. `ADMIN`: además gestiona usuarios, ve estadísticas, el registro de actividad y las tendencias. Siempre queda al menos un admin activo. |
| **Prendas** | Subida de foto (cámara o galería) → se redimensiona a WebP y se **detecta el color**: se estima el fondo por los bordes, se descarta y se agrupan los píxeles (k-means) para sacar color principal, secundario y paleta, con nombre en español. |
| **Outfits** | CRUD, marcar como usado, valoración de combinaciones hechas a mano y **generación por estilo**. |
| **¿Qué me pongo hoy?** | `GET /api/today`: combina tiempo actual (temperatura de sensación, lluvia, viento), estación (con hemisferio), tendencias activas y lo que te has puesto los últimos días. |
| **Tendencias** | Editables por el admin (colores, estilos, prendas clave, temporada). Se cargan unas iniciales. |
| **Idiomas** | Español e inglés con `@nestjs/i18n`: el idioma de cada petición sale de `Accept-Language`. Catálogos en `src/i18n/` (el inglés está tipado contra el español). Las tendencias tienen nombre y descripción opcionales en inglés. |
| **Actividad** | Registro de altas, accesos y cambios (prendas, outfits, usuarios, tendencias). |

### Motor de recomendación (`src/outfits/outfit-engine.ts`)

Genera cientos de combinaciones plausibles (arriba + abajo o vestido/mono, capas según temperatura, calzado y accesorios) muestreando con más peso las prendas que encajan, y puntúa cada una (0-100):

- **Estilo** (30) y **coherencia de formalidad** (10)
- **Armonía de color** (25): neutros, monocromo, análogos, complementarios; penaliza más de dos colores de acento
- **Tiempo** (20): abrigo total frente al objetivo de la temperatura, capas obligatorias, piernas descubiertas, impermeables con lluvia
- **Estampados** (5), **temporada** (5), **tendencias** (5) y **rotación** (5, evita repetir prendas recientes)

Devuelve las mejores propuestas distintas entre sí, con las razones en lenguaje natural.

## Puesta en marcha (desarrollo)

Requisitos: Node 22+, PostgreSQL 14+.

```bash
cp .env.example .env          # ajusta la BD, JWT_SECRET y el admin inicial
npm install
npm run start:dev             # http://localhost:3000/api
```

Al arrancar se aplican las migraciones y, si no hay ningún administrador, se crea con `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Base de datos rápida con Docker:

```bash
docker run -d --name outfy-db -e POSTGRES_USER=outfy -e POSTGRES_PASSWORD=outfy -e POSTGRES_DB=outfy -p 5432:5432 postgres:16-alpine
```

### Todo con Docker

Con los dos repositorios como carpetas hermanas (`outfy/` y `outfy-back/`):

```bash
JWT_SECRET=$(openssl rand -base64 48) ADMIN_PASSWORD='CambiaEsto123' docker compose up --build
# http://localhost:8080
```

## Despliegue en Render + Neon

- **Base de datos:** PostgreSQL en [Neon](https://neon.tech) (plan gratis, 0,5 GB, no caduca).
- **API y web:** Render, con el *Blueprint* [`render.yaml`](render.yaml), que crea la API `outfy-api` y la web `outfy-web` (desde el repo `outfy`).

### 1. Base de datos en Neon
1. Crea una cuenta en neon.tech y un proyecto (región Europa, p. ej. *Frankfurt*).
2. En **Connect**, desactiva *Connection pooling* y copia la URL de conexión: `postgresql://usuario:contraseña@ep-...neon.tech/neondb?sslmode=require...`. Pégala tal cual, sin quitar los parámetros.

### 2. API y web en Render
1. En [dashboard.render.com](https://dashboard.render.com): **New → Blueprint** y conecta GitHub con acceso a `outfy-back` y `outfy`.
2. Elige `outfy-back` (rama `main`). Render pide `DATABASE_URL` (la URL de Neon), `ADMIN_EMAIL` y `ADMIN_PASSWORD`. `JWT_SECRET` se genera solo.
3. Pulsa **Apply**. Al arrancar, la API crea las tablas en Neon y el administrador.
4. Comprueba que la API se llama `outfy-api.onrender.com`. Si Render le ha añadido un sufijo, cambia la URL de la regla `/api/*` en `render.yaml` (o en *outfy-web → Redirects/Rewrites*).
5. Abre `https://<web>/api/health`, que debe responder `{"status":"ok"}`, y entra con el administrador.

Cada `git push` a `main` vuelve a desplegar el servicio correspondiente.

**Plan gratuito:** la API de Render se duerme tras unos minutos sin uso (la primera visita tarda en despertarla) y Neon suspende la base de datos cuando no se usa (se reactiva sola en menos de un segundo).

## Scripts

| Comando | |
| --- | --- |
| `npm run start:dev` | API con recarga |
| `npm test` | Tests unitarios (color, análisis de imagen, motor de outfits, estaciones) |
| `npm run test:e2e` | Tests contra la base de datos de `.env` |
| `npm run migration:generate -- NombreCambio` | Compara entidades y BD y crea la migración en `src/migrations` |

## API

Todas las rutas cuelgan de `/api`. Las fotos se sirven en `/api/photos/<uuid>` y `/api/photos/<uuid>/thumb`.

| Método | Ruta | |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Públicas |
| GET/PATCH | `/auth/me` | Perfil (nombre, ciudad/coordenadas, estilos favoritos) |
| POST | `/auth/me/password` | Cambiar contraseña |
| GET | `/garments/catalog` | Categorías, estilos, temporadas y estampados |
| POST | `/garments/photo` | `multipart/form-data` campo `image` → URL + colores detectados |
| GET/POST/PATCH/DELETE | `/garments[/:id]` | Prendas del usuario |
| GET/POST/PATCH/DELETE | `/outfits[/:id]` | Outfits del usuario |
| POST | `/outfits/:id/wear` | Marcar como usado hoy |
| POST | `/outfits/generate` | `{ style?, count?, temperature?, rainy?, useWeather?, includeIds? }` |
| POST | `/outfits/evaluate` | Puntúa una combinación manual |
| GET | `/today?lat&lon&temperature&style` | ¿Qué me pongo hoy? |
| GET | `/weather?lat&lon`, `/weather/places?q=` | Tiempo y buscador de ciudades |
| GET | `/trends` | Tendencias activas |
| GET | `/health` | Estado de la API y la BD (pública) |
| — | `/admin/stats`, `/admin/users`, `/admin/activity`, `/admin/trends` | Solo `ADMIN` |
