# Portfolio Frontend (Next.js)

Frontend del portafolio personal y panel administrativo (`/admin`), construido con Next.js (App Router), TypeScript y Tailwind CSS.

## Stack Tecnológico 🛠️
- **Framework:** Next.js 16 (App Router) con React 19 y TypeScript
- **Estilos y Animación:** Tailwind CSS v4 y Framer Motion
- **Estado y Datos:** TanStack React Query, Zustand, Axios, React Hook Form y Zod
- **Seguridad:** Gateway administrativo del mismo origen (`/api/admin-gateway`), cookies `HttpOnly` y cabeceras defensivas en `next.config.ts`

## Estructura (`src/`) 🏗️
- **`app/`**: Rutas públicas `(public)/`, inicio de sesión `/login`, panel `/admin` y gateway `/api/admin-gateway`.
- **`domain/`**: Modelos y contratos del cliente.
- **`application/`**: Casos de uso y lógica de aplicación.
- **`infrastructure/`**: Clientes HTTP (`axiosClient`, `publicApi`).
- **`presentation/`**: Componentes de interfaz, secciones del portafolio y vistas del dashboard.

## Desarrollo Local 🚀

### Opción recomendada (desde la raíz)
Ejecuta el entorno completo (PostgreSQL, backend y frontend) desde la raíz del repositorio con Node.js 22+:

```bash
npm run dev
```

En este modo el frontend queda disponible en [http://localhost:3005](http://localhost:3005) (dashboard en `/admin`) conectado a la API local en `http://localhost:4000/api`.

### Ejecución independiente (solo `frontend/`)
1. Instala dependencias desde `frontend/`:
   ```bash
   npm ci
   ```
2. Crea `.env.local` a partir de `.env.example`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:4000/api
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
3. Inicia el servidor de desarrollo (requiere el backend corriendo en el puerto configurado):
   ```bash
   npm run dev
   ```
   Disponible en [http://localhost:3000](http://localhost:3000).

## Variables de Entorno ⚙️
Consulta [`.env.example`](.env.example) para ver todas las variables disponibles:
- `NEXT_PUBLIC_API_URL`: URL base de la API del backend terminada en `/api`.
- `PORTFOLIO_API_URL`: URL opcional solo para servidor (gateway administrativo). Por defecto usa `NEXT_PUBLIC_API_URL`.
- `NEXT_PUBLIC_SITE_URL`: Origen público del sitio (ej. `https://cristianacalo.netlify.app`).
- `ADMIN_SITE_ORIGIN`: Origen HTTPS alternativo permitido para escrituras del dashboard si difiere de `NEXT_PUBLIC_SITE_URL`.
- `NEXT_PUBLIC_PROJECT_IMAGE_HOSTS`: Lista separada por comas de dominios HTTPS permitidos para `next/image`.

## Comandos Útiles 🔧
| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo de Next.js en el puerto 3000. |
| `npm run build` | Genera el build de producción (requiere la API accesible para prerenderizar). |
| `npm run start` | Sirve el build de producción. |
| `npm run lint` | Ejecuta ESLint sobre el proyecto. |
| `npx tsc --noEmit` | Verifica los tipos de TypeScript sin emitir archivos. |
| `node --test tests/security-gateway.cjs` | Ejecuta las pruebas de seguridad del gateway administrativo contra un build activo. |

## Despliegue 🌐
El frontend se despliega en **Netlify** conectado al backend en Render. Consulta los detalles de coordinación y variables en [la guía del backend](../backend/README.md#despliegue-render--neon--netlify) y en [la lista de pendientes](../docs/pendientes.md).
