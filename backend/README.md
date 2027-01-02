# Portfolio Backend (RESTful API)

Backend para gestionar el portafolio personal. El dashboard utiliza sesiones revocables y la API pública sirve el contenido publicado y recibe mensajes de contacto.

## Stack Tecnológico 🛠️
- **Runtime:** Node.js (v22+)
- **Framework:** Express con TypeScript (`ts-node` / `tsc`)
- **Base de Datos:** PostgreSQL
- **ORM:** Prisma
- **Validación de Datos:** Zod
- **Autenticación:** sesiones opacas revocables, bcrypt y TOTP para administración
- **Documentación de API:** Swagger (`swagger-ui-express`, `swagger-jsdoc`)

## Arquitectura (Clean Architecture) 🏗️
El proyecto sigue principios de separación de responsabilidades:
- **`domain/`**: Entidades core y contratos de repositorios (Interfaces). Cero acoplamiento a librerías externas.
- **`application/`**: Casos de uso (Use Cases) y DTOs, dictando la lógica de negocio orquestada.
- **`infrastructure/`**: Web (Controllers, Express Routes, Middlewares), la capa de base de datos (`PrismaRepositories`) y Servicios de terceros (LinkedIn API).

## Iniciar el Proyecto Localmente 🚀

### 1. Requisitos Previos
Necesitas tener instalado:
- Node.js (v22+)
- Docker y Docker Compose (para levantar la base de datos PostgreSQL)

### 2. Variables de Entorno
Copie `.env.example` a `.env` en `/backend` y sustituya los marcadores por valores únicos. Docker Compose usa `LOCAL_DB_PASSWORD` y `LOCAL_PGADMIN_PASSWORD`; `DATABASE_URL` debe incluir la misma contraseña de PostgreSQL.

```env
# URL de conexión directa construida con lo configurado en docker-compose
DATABASE_URL="postgresql://cris:<LOCAL_DB_PASSWORD>@localhost:5432/crisv2?schema=public"

# Duración absoluta de la sesión del dashboard, en minutos (5 a 720).
AUTH_SESSION_TTL_MINUTES=30

# (Opcional) Clave del proveedor para las vistas previas de LinkedIn
LINKEDIN_API_TOKEN="<TOKEN_OPCIONAL>"
```

### 3. Levantar Infraestructura e Instalar
```bash
# Levantar el contenedor PostgreSQL local en segundo plano (Requisito: estar en directorio raíz que contenga docker-compose.yml o si no levántalo aparte)
docker compose up -d --wait postgres

# Instalar dependencias del backend desde el lockfile
npm ci
```

### 4. Migraciones y Base de Datos (Muy Importante)
Antes de poder probar el API, necesitas que la base de datos obtenga su estructura de tablas y, opcionalmente, datos falsos de arranque:

```bash
# Sincroniza el schema de Prisma creando las tablas en PostgreSQL 
npx prisma migrate deploy

# Población de Data (Seeding)
npx prisma db seed
```
> **Importante:** El seed elimina el contenido local antes de cargar datos de ejemplo. Requiere `CONFIRM_DESTRUCTIVE_SEED=yes`, `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` en `.env`; se bloquea con `NODE_ENV=production` y para bases cuyo host no sea local. Nunca ejecute el seed contra Neon.

### 5. Ejecución del Servidor
```bash
# Modo desarrollo con auto-recarga (Nodemon)
npm run dev
```

La consola confirmará el arranque exitoso:
```text
✅ Conexión a la base de datos (PostgreSQL) establecida correctamente.
🚀 Servidor corriendo en http://localhost:4000
📑 Swagger UI disponible en http://localhost:4000/api-docs
```

## Explorar la API (Swagger) 📚

Una vez corriendo localmente, navega a tu navegador de preferencia:
➡️ **http://localhost:4000/api-docs**

Ahí verás la documentación estandarizada lista para interactuar. Puedes probar el logueo usando las credenciales del seed:
- Endpoint: `POST /api/auth/login`
- Use el correo y contraseña de `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` de su `.env` local.

Para pruebas locales de la API, el inicio de sesión devuelve un token opaco y su fecha de expiración. En Swagger, usa **Authorize** con ese token para probar rutas protegidas. `GET /api/auth/me` devuelve la identidad actual y `POST /api/auth/logout` revoca el token. El dashboard usa una cookie gestionada por el servidor de Next.js.

Para correr `npm run test:integration`, usa una base local aislada con las migraciones aplicadas. El comando requiere que `DATABASE_URL` apunte a loopback y que `CONFIRM_LOCAL_DB_TESTS=yes`. Las pruebas escriben registros temporales.

Para correr `npm run test:security`, apunta `SECURITY_TEST_DATABASE_URL` a una base local dedicada cuyo nombre termine en `_test` y aplica las migraciones antes de ejecutar la suite. Las pruebas simulan las llamadas a Resend y LinkedIn.

## Comandos Útiles 🔧
| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia servidor de desarrollo con _nodemon_ y Hot-Reload. |
| `npm run build` | Transpila todo TypeScript hacia JavaScript puro alojándolo en la carpeta `/dist/`. |
| `npm run start` | Arranca el servidor listo para producción ejecutando los archivos dentro de `dist/`. |
| `npm run projects:populate` | Valida 14 proyectos y 86 capturas. Con `DATABASE_URL` muestra la vista previa. `-- --apply` crea solo faltantes como borradores. Consulta la [guía de carga](../docs/plan-poblacion-proyectos.md#3-carga-segura-de-proyectos). |
| `npm run test:linkedin` | Tras compilar, ejecuta los escenarios de importación con el proveedor simulado. Usa una base PostgreSQL local con sufijo `_test` y `CONFIRM_LOCAL_DB_TESTS=yes`. |
| `npm run test:population` | Prueba la carga en un esquema temporal de una base PostgreSQL local con sufijo `_test`. Requiere `DATABASE_URL` y `CONFIRM_LOCAL_DB_TESTS=yes` en el entorno del proceso. |
| `npx prisma studio` | Abre una pestaña en tu UI con un manejador visual de tablas estilo DBeaver para ver la base de datos en crudo. |
| `npx prisma db seed` | Ejecuta el script de semilla localizado en `/prisma/seed.ts`. |

## Proyectos por experiencia y periodos

Antes del despliegue, comprueba en ambas tablas que ningún periodo tenga una fecha final anterior a la inicial. La migración de periodos añade restricciones a las experiencias y los estudios, incluidos los archivados. Revisa las fechas con el propietario si hay inconsistencias. La otra migración crea la tabla de vínculos vacía. Aplica las migraciones y despliega la API antes del panel.

En `POST /api/experiences` y `PATCH /api/experiences/:id`, el campo opcional `projectLinks` acepta objetos como `{"projectId":"<uuid>","note":"Formulario de inscripciones"}`. La nota es opcional y admite 240 caracteres. En una edición, omitir el campo conserva la selección y enviar una lista vacía elimina los vínculos. Una referencia inexistente o una nueva asociación con un proyecto archivado revierte el guardado. Se conservan asociaciones anteriores al archivar y se retiran al borrar definitivamente.

Las experiencias públicas devuelven `projects` con ID, título y nota de fichas activas y publicadas. El detalle de cada proyecto incluye `experiences` con las etapas activas. El panel obtiene además el estado y la fecha de eliminación de los proyectos vinculados. Las ediciones parciales de experiencia o educación validan el periodo combinado dentro de la transacción. La fecha final admite `null`.

## Importación de LinkedIn

La migración `20270101000100_track_linkedin_imports` crea un registro vacío de vínculos. Primero actualiza la API. El cliente anterior no podrá confirmar importaciones durante la transición. Si Render proporciona `RENDER_GIT_COMMIT`, comprueba los 12 primeros caracteres en la cabecera `X-Revision` de `GET /api/health` antes de publicar el panel.

1. En Configuración, guarda el URN y elige **Revisar**. El panel llama a `POST /api/admin/linkedin/preview/:section` con la sesión de administrador. Las secciones son `experiences`, `educations` y `certificates`. Cada página consume una solicitud, hasta 10 páginas y 200 registros en total. La consulta tiene un límite de 30 segundos por página y 45 segundos en total. Una respuesta incompleta, un error del proveedor o la falta de cuota para continuar interrumpen la consulta. Si se recibe `x-ratelimit-requests-remaining`, se muestra el saldo comunicado. Las filas inválidas se identifican con avisos.
2. Revisa las coincidencias propuestas. Solo se sugieren registros importados sin vínculo con coincidencia única de título, organización y mes inicial. Se pueden vincular manualmente otros importados, incluso en la papelera. Vincular conserva el contenido local. **Añadir y publicar** crea un registro público. Las tecnologías nuevas quedan ocultas y se excluyen las archivadas. Cerrar no guarda nada.
3. Confirma con `POST /api/admin/linkedin/sync/:section`. Un ejemplo de cuerpo es `{"previewId":"<uuid>","selections":[{"index":0,"target":"create"},{"index":2,"target":"<uuid local>"}]}`. Se usa el índice desde cero de la lista devuelta. Se omiten las filas ausentes. La escritura se confirma en una transacción y no vuelve a llamar al proveedor.
4. La última vista previa de cada sesión reside en memoria durante diez minutos. Se consume al intentar escribir. Si cambian la sesión, la sección, el URN o el proceso que atiende la confirmación, puede ser necesario repetir la revisión. En un despliegue con varias instancias, se requiere afinidad o almacenamiento compartido.

La identidad incluye perfil y sección. Para educación se usa el título, la institución y el mes inicial. El [ID de la institución](https://docs.saleleads.ai/api-reference/openapi.json) puede repetirse entre títulos. Experiencias y certificados usan el ID del registro si está disponible o el título, la organización y el mes inicial. Un cambio en esos campos sin ID estable puede aparentar un registro nuevo. Revisa antes de publicar. Una identidad vinculada sigue registrada tras borrar definitivamente el elemento. El proceso nunca elimina filas ausentes de la respuesta ni actualiza el texto de registros existentes.

## Despliegue Render / Neon / Netlify

- En Render usa `backend` como directorio raíz y `npm run build` como comando de compilación. El build instala las dependencias del lockfile cuando se ejecuta en Render y regenera el cliente de Prisma antes de compilar TypeScript. Configura `DATABASE_URL` como secreto. `LINKEDIN_API_TOKEN` es opcional. Configura Resend para recibir avisos de contacto.
- En Netlify configura `NEXT_PUBLIC_API_URL` con la URL pública del backend en Render terminada en `/api`. Puedes usar `PORTFOLIO_API_URL` para definir la URL que usan las solicitudes desde el servidor de Next.js. La portada se genera durante el build y se revalida cada cinco minutos. Render debe responder durante el build. Si una revalidación posterior falla, Next.js conserva la última portada válida.
- `ALLOWED_ORIGINS` es una lista de orígenes exactos separados por comas, sin rutas ni comodines. Incluye los dominios reales del formulario público. `PUBLIC_SITE_ORIGIN` es el origen HTTPS canónico que usan los enlaces de los avisos de contacto.
- `TRUST_PROXY_HOPS` vale 0 en local y 1 en producción por defecto. Confirma el número de proxies de confianza antes de cambiarlo. Las solicitudes de login desde Netlify pueden compartir la IP de su proxy. El límite por cuenta se aplica por separado. Los límites de login residen en la memoria del proceso y se reinician con el servicio.
- La migración `20260927215953_sync_current_schema` conserva los valores antiguos de `Project.techStack` trasladándolos a `Skill` y `ProjectSkill`, y después elimina la columna. El backend anterior deja de ser compatible en cuanto se elimina esa columna: coordine la migración y el despliegue del backend en una misma ventana.
- Si alguna vez se ejecutó el seed antiguo en Neon, cambie la contraseña de `admin@portfolio.com` y revise las cuentas con rol `ADMIN`. El nuevo seed solo es para desarrollo local.
- Para rotar una contraseña administrativa, defina `ADMIN_EMAIL` y `ADMIN_NEW_PASSWORD` como variables privadas del proceso y ejecute `npm run admin:rotate-password` con `DATABASE_URL` apuntando a la base correspondiente. El comando no imprime la contraseña. No incluya esos valores en Git ni en un mensaje.
- La nueva autenticación reemplaza los JWT anteriores. Después de publicar backend y frontend, inicia sesión de nuevo. Puedes retirar `JWT_SECRET` y `JWT_EXPIRES_IN` después de completar el cambio.
- En Neon puede revisar las cuentas activas con `SELECT email FROM "User" WHERE role = 'ADMIN' AND "deletedAt" IS NULL;`. Investigue cualquier cuenta que no reconozca antes de desplegar la corrección.

### Sesiones y MFA para administradores

Las sesiones tienen una vigencia absoluta de 30 minutos por defecto. El backend guarda la huella del token y revoca la sesión al cerrar sesión. El cambio de correo, contraseña, rol o estado de la cuenta revoca todas sus sesiones.

1. Genera localmente una clave Base32 aleatoria de 32 caracteres por cuenta. Guárdala en un gestor de contraseñas. Esta orden muestra una clave nueva en tu terminal privada.

   ```bash
   node -e "console.log(Array.from(require('node:crypto').randomBytes(32), n => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[n & 31]).join(''))"
   ```

2. Añade cada cuenta manualmente a una app autenticadora con la opción basada en tiempo. Usa la clave que generaste, seis dígitos, intervalo de 30 segundos y algoritmo SHA-1. [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238.html)
3. Guarda `ADMIN_MFA_SECRETS` como secreto de Render. Su valor es un objeto JSON que asigna el correo de cada administrador a su clave. La forma es `{"admin@example.test":"CLAVE_BASE32_DE_32_CARACTERES"}`. Usa los valores reales solo en Render o en el `.env` local ignorado por Git.
4. Comprueba el inicio de sesión con código para cada cuenta. Activa `ADMIN_MFA_REQUIRED=true` después de comprobar todas las cuentas activas. La aplicación rechazará el inicio de sesión de cualquier administrador sin configurar. Guarda una copia de recuperación de cada clave en el gestor.

Para cambiar el autenticador, provisiona una clave nueva para esa cuenta y actualiza su entrada en Render. El servidor rechazará sus sesiones vigentes después del cambio.

### Avisos de contacto con Resend

1. **Sin dominio propio (rápido y gratuito):** crea una cuenta en [Resend](https://resend.com) usando el mismo correo que recibirá los avisos (`MAIL_TO`), genera una API key con permiso de envío y define `RESEND_FROM=onboarding@resend.dev`.
2. **Con dominio propio (opcional):** [verifica tu dominio en Resend](https://resend.com/docs/dashboard/domains/introduction) con los registros DNS indicados y usa por ejemplo `RESEND_FROM=contacto@tudominio.com`.
3. Configura `RESEND_API_KEY`, `RESEND_FROM` y `MAIL_TO` en **Render** (y en `backend/.env` local si deseas probar). Los avisos solo enlazan al dashboard (`/admin/messages`) y no exponen contenido ni datos del remitente. Las antiguas variables `MAIL_USER` y `MAIL_PASS` se pueden retirar.
4. `CONTACT_EMAIL_DAILY_LIMIT` limita los intentos de aviso por día UTC (por defecto `80`; `0` desactiva los avisos). Puedes probar la integración con `npm run email:test`.

El formulario guarda el mensaje antes de solicitar el aviso por HTTPS. La respuesta `201` incluye `data.id` y `notification`. El estado indica si el proveedor aceptó el aviso (`accepted`), falló el intento (`failed`), se omitió (`disabled`) o aún no hay resultado registrado (`unknown`). En todos los casos el mensaje ya se guardó. Para revisar fallos del proveedor en Render, busca `[EmailService]`.

En `POST /api/messages`, genera un UUID aleatorio por envío y usa el mismo `submissionId` en el JSON de cada reintento, con un token de Turnstile nuevo. Se mantienen la verificación y los límites por IP. Si coinciden nombre, correo, asunto y contenido tras quitar espacios exteriores, se devuelve el mismo ID. Cambiar alguno de esos campos con la misma clave devuelve `409`. Las solicitudes sin clave se consideran independientes por compatibilidad.

La migración `20270101000400_contact_submissions` permite guardar la clave y el mensaje en una única transacción. Solo la solicitud que crea el registro intenta avisar. Si el proceso se interrumpe después del guardado, el aviso puede quedar sin confirmar y no se reenvía. La clave se conserva en la papelera y se elimina junto con el mensaje en la baja definitiva.

### Imágenes y tamaño de los proyectos

`POST /api/projects` y `PATCH /api/projects/{id}` aceptan hasta 16.384 bytes de JSON UTF-8, incluidos los nombres de los campos, comillas y escapes. El gateway y la API rechazan cuerpos mayores con HTTP 413. El límite corresponde al JSON que contiene las referencias a imágenes.

El editor escribe `media` con la galería ordenada y la portada. Por ejemplo, este cuerpo selecciona la segunda captura como portada y oculta la primera.

```json
{
  "media": {
    "gallery": [
      { "url": "/projects/demo/uno.webp", "hidden": true },
      { "url": "/projects/demo/dos.webp" }
    ],
    "cover": 1
  }
}
```

El índice comienza en cero y se resuelve contra la galería del mismo envío. Una portada independiente usa un objeto con `url` y opcionalmente `hidden`. Usa `null` para quitar la portada. Cada URL aparece una sola vez y se admiten hasta 30 capturas en la galería y 30 imágenes ocultas en total.

En una edición parcial, omitir los campos de imágenes conserva las imágenes guardadas. Enviar `media` reemplaza el conjunto completo. El formato anterior con `imageUrl`, `galleryUrls` y `hiddenGalleryUrls` sigue disponible y no se puede mezclar con `media`. Las respuestas mantienen el formato anterior y el filtrado de imágenes ocultas en el portafolio público.

### Bandeja y papelera de contacto

Las consultas privadas requieren una sesión de administrador y responden con `private, no-store`.

- `GET /api/messages?limit=4` devuelve los cuatro encabezados recientes y los totales de la bandeja. `data` incluye ID, remitente, correo, asunto, estado de lectura y fechas de recepción y eliminación. Solo `GET /api/messages/{id}` devuelve el contenido de un mensaje activo.
- `page` comienza en 1 y `limit` acepta entre 1 y 50 registros, con 10 por defecto. `deleted=true` consulta exclusivamente la papelera y `unread=true` limita los resultados a mensajes sin leer. El orden es descendente por fecha de recepción o de eliminación, con desempate por ID.
- `POST /api/messages/search` recibe los mismos parámetros de paginación y un cuerpo JSON como `{"search":"cotización"}`. Busca de forma literal en nombre, correo, asunto y texto antes de paginar. El término admite hasta 200 caracteres y se envía en el cuerpo para mantenerlo fuera de la URL.
- `pagination` contiene `page`, `limit`, `total`, `unread` y `pages`. Los recuentos corresponden a la carpeta y búsqueda actuales. Al filtrar sin leer, `total` coincide con `unread`. Si la última página queda vacía, se devuelve la última disponible. Una lista vacía indica página 1 de 1.
- `PATCH /api/messages/{id}` recibe `{"isRead":true}` o `{"isRead":false}` y devuelve 204. Consultar el detalle en la API por sí solo conserva el estado de lectura.

**Retención manual.** Los mensajes activos se conservan hasta que el administrador los mueve a la papelera. Los descartados permanecen allí sin vencimiento automático. La restauración conserva el estado de lectura. Solo se permite `DELETE` sobre un mensaje que siga en la papelera. La eliminación definitiva borra de la base operativa el mensaje y su clave de envío. Los respaldos tienen su propio plazo de conservación.

### Protección anti-DDoS y anti-bots (Turnstile + Rate Limits)

La API aplica varias capas defensivas en aplicación (`L7`):
- **Límites por IP en memoria:** `120 req/min` global en `/api` (`API_RATE_LIMIT_PER_MIN`, excluyendo `/api/health`), `60 escrituras / 15 min`, y doble barrera en `POST /api/messages` (`3 req / 5 min` por ráfaga y `5 req / hora`) antes de parsear JSON, consultar BD o invocar Resend.
- **Honeypot silencioso (`website`):** los bots que llenan el campo oculto reciben `201` simulado sin tocar BD ni Resend.
- **Cloudflare Turnstile (Managed):** el frontend envía `turnstileToken` y el backend valida en `siteverify` (fail-closed) que `success === true`, `action === "contact"` y que `hostname` pertenezca a `TURNSTILE_HOSTNAMES` (sin permitir `localhost`/`127.0.0.1` en producción). Configura:
  - En **Render:** `TURNSTILE_SECRET` y `TURNSTILE_HOSTNAMES=cristianacalo.netlify.app`
  - En **Netlify:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site_key>`
- Con `NODE_ENV=production`, si falta el secreto, el endpoint de contacto responde 503 con `CONTACT_UNAVAILABLE` para envíos válidos, sin persistir mensajes ni enviar avisos. Un token ausente o rechazado con el secreto configurado devuelve 403. La validación de campos, los límites y el filtro de bots se aplican antes. El desarrollo local sin claves sigue disponible.
- Si falta la clave pública en el build de producción, el sitio mantiene el correo directo y LinkedIn y oculta el formulario. Tras agregar la clave en Netlify, genera un nuevo build. Ver [validación en el servidor de Cloudflare](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
- **Caché y timeouts anti-Slowloris:** los `GET`/`HEAD` públicos no sensibles incluyen `Cache-Control: public, max-age=60, stale-while-revalidate=300` y el servidor HTTP fija `keepAliveTimeout=65s`, `headersTimeout=66s`, `requestTimeout=30s` y `maxRequestsPerSocket=100`.
- **Capa L3/L4 recomendada:** para absorber ataques volumétricos antes de llegar a Render/Netlify, coloca un dominio propio tras **Cloudflare Free** (proxy DNS naranja + WAF básico + Bot Fight Mode).

### Migración de Neon producción

1. Confirme en Neon que la cadena de conexión selecciona la rama de **producción** del proyecto `CrisV2`, no `TestChanges`. Mantenga la URL privada y fuera del repositorio. Compruebe con una consulta de solo lectura `SELECT current_database(), current_user;` y revise en Neon el nombre de la rama asociada al endpoint. El nombre de la base de datos por sí solo no identifica la rama.
2. Revise el historial con `npx prisma migrate status` desde `backend/`, con `DATABASE_URL` apuntando a producción. Esta versión requiere `20260927215953_sync_current_schema`, `20261119000000_add_project_showcase`, `20261119000050_add_revocable_auth_sessions`, `20261119000100_add_contact_email_budget`, `20261228000000_add_project_gallery_urls`, `20261229000000_add_project_hidden_gallery_urls`, `20261229120000_add_project_status`, `20270101000000_track_portfolio_imports`, `20270101000100_track_linkedin_imports`, `20270101000200_experience_projects` y `20270101000300_history_periods` si siguen pendientes. Si falta `_prisma_migrations`, hay migraciones fallidas o el esquema de producción ya difiere, revise el estado antes de continuar. `migrate deploy` no detecta todos los cambios manuales del esquema.
3. Antes de modificar datos, cree en Neon un snapshot o una rama de respaldo desde producción y compruebe que contiene los registros esperados. `TestChanges` solo sirve como ensayo si fue creada a partir del estado actual de producción. Registre los conteos de `Project`, `Message` y `User`, además de los proyectos con valores en `techStack`.
4. Pause las ediciones del panel administrativo. Durante la ventana de despliegue, ejecute **una sola vez** `npx prisma migrate deploy` con la URL de producción, desde la versión del repositorio que contiene esta migración. En Render Free no hay comando pre-deploy; ejecute la migración de forma controlada antes de publicar el backend nuevo. No use `prisma db push`, `migrate dev`, `migrate reset` ni el seed en producción.
5. Despliegue el backend nuevo en Render y verifique `/api/health` y `/api/projects`. Confirme que los proyectos siguen publicados y que sus tecnologías aparecen en `skills`. Después despliegue el frontend en Netlify, con Render disponible durante el build. Revise la portada y el panel administrativo. Si la migración falla, detenga el despliegue: compruebe si hubo cambios parciales y evalúe restaurar el respaldo antes de repetir cualquier comando.

`20261119000000_add_project_showcase` es aditiva. Los proyectos actuales mantienen su publicación y quedan sin destacar hasta que seleccione uno desde **Proyectos** en el panel. Aplique esta migración antes de activar el nuevo backend y regenere Prisma Client con `npx prisma generate` durante el build. Al mover el destacado a la papelera o quitarle la publicación, la selección se libera.

Las migraciones de sesiones, presupuesto de correo, galería multi-imagen (`20261228000000_add_project_gallery_urls`, `Project.galleryUrls`) y visibilidad por captura (`20261229000000_add_project_hidden_gallery_urls`, `Project.hiddenGalleryUrls TEXT[] DEFAULT '{}'`) son aditivas. Aplícalas antes de desplegar el backend nuevo. Coordina Render y Netlify en la misma ventana porque el dashboard anterior guarda JWT en el navegador y el nuevo usa la cookie de Next.js.

La migración `20270101000000_track_portfolio_imports` agrega el registro de importaciones sin modificar los proyectos. Después de regenerar Prisma Client, revisa `npm run projects:populate -- --dry-run` antes de aplicar. Si ya están los 14 proyectos de la carga anterior, se espera vincularlos sin crear ninguno. Consulta la [guía de carga](../docs/plan-poblacion-proyectos.md#3-carga-segura-de-proyectos).
