# Plan de Población de Proyectos y Capturas — CrisV2

Este documento registra el alcance aprobado de proyectos para poblar **CrisV2**, los límites estrictos de autoría, la política de privacidad aplicada en las capturas, la extensión de galería multi-imagen, la adaptación de contenedores móviles, el aviso visible de datos ficticios y el estado final de ejecución en local y Neon producción.

> **Política de privacidad:** Ninguna captura del portafolio incluye datos personales (PII), credenciales, conversaciones reales de clientes, registros financieros/académicos de terceros, reuniones privadas ni datos personales de cuentas productivas. Todos los volcados productivos con PII fueron descartados en favor de catálogos sin PII, seeds sintéticos, adaptadores mock o instancias con datos simulados/públicos.

---

## 1. Arquitectura de Capturas, Galería y UX en CrisV2

- **Soporte multi-imagen (`Project.galleryUrls`):** Se extendió el esquema Prisma mediante la migración aditiva `20261228000000_add_project_gallery_urls` (`TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`), junto con:
  - **Backend:** entidad `Project`, `PrismaProjectRepository` (deduplicación preservando orden), validador Zod (`project.validator.ts`) con límite de 30 capturas, columna aditiva `hiddenGalleryUrls` (`20261229000000_add_project_hidden_gallery_urls`) para ocultar/mostrar capturas por imagen sin eliminarlas y OpenAPI/Swagger en `project.routes.ts`.
  - **Validación estricta de rutas de imagen:** se aceptan únicamente URLs `https://`/`http://` o rutas estáticas same-origin bajo `/projects/<slug>/<archivo>.(webp|png|jpg|jpeg|avif)` (bloqueando traversal `..` y esquemas inseguros). Las respuestas públicas omiten las imágenes en `hiddenGalleryUrls` y el panel Admin recibe el listado completo.
  - **Estados de visibilidad de proyectos (`ProjectStatus`):** Migración aditiva `20261229120000_add_project_status` (`DRAFT`, `PUBLISHED`, `FEATURED`, `PRIMARY`) sincronizada automáticamente con `isPublished` y `isFeatured`:
    - `Borrador` (`DRAFT`): solo visible en el panel Admin.
    - `Publicado` (`PUBLISHED`): visible en la vista completa `/proyectos`, detalle `/proyectos/[id]` y enlaces desde Tecnologías.
    - `Destacado` (`FEATURED`): visible en la portada `/` (en grilla compacta de 2–3 columnas) y en `/proyectos`.
    - `Principal` (`PRIMARY`): único; encabeza la portada `/` y `/proyectos` con tarjeta compacta de foco principal (al asignar un nuevo Principal, el anterior desciende automáticamente a `Destacado`).
  - **Frontend público:** La portada `/` (`ProjectsSection`) muestra una tarjeta principal compacta + grilla responsiva de 2–3 columnas para los `Destacados` (reduciendo notablemente el espacio vertical) y enlace directo a la nueva vista editorial **`/proyectos`** con el catálogo completo (`Principal`, `Destacados` y `Publicados`). `ProjectShowcase` en `/proyectos/[id]` conserva los 4 capítulos completos del caso de estudio, carrusel, tira de miniaturas y **lightbox `<dialog>`** con navegación por teclado (`ArrowLeft`, `ArrowRight`, `Escape`).
  - **Contenedor adaptable para apps móviles (`portrait`):** `ProjectPreview` y `ProjectShowcase` detectan automáticamente capturas verticales (`naturalHeight > naturalWidth * 1.15`, con hint SSR libre de CLS en `projectMediaHints.ts`) y renderizan un marco móvil centrado tipo dispositivo con miniaturas verticales (`9/16`) y controles laterales sin solapamiento.
  - **Aviso visible de datos ficticios / privacidad:** `ProjectShowcase`, las tarjetas de `ProjectsSection` y el pie del lightbox muestran un aviso institucional con icono `ShieldCheck` en todos los proyectos con pantallas financieras, empresariales, médicas/CRM o académicas, aclarando que los datos mostrados son 100 % ficticios y que ningún dato real de personas o entidades fue comprometido.
  - **Panel administrativo:** `ProjectFormModal` + `ProjectGalleryEditor` incluyen un editor visual horizontal con vista previa ampliada, navegación lateral (`Anterior`/`Siguiente`), **modo pantalla casi completa (`Ampliar` / `Esc`)** sobre `<dialog>`, tira desplazable de miniaturas, **reordenamiento con drag and drop**, **mostrar/ocultar individualmente con el ícono de ojo** vía `hiddenGalleryUrls`, selección de portada con estrella y eliminación.
- **Optimización WebP:** Las **86 capturas** finales fueron optimizadas con `sharp` a `.webp` (`quality: 84`, ancho máximo `1920px`, sin ampliar capturas móviles), con un peso total de **~7.4 MB** bajo `frontend/public/projects/<slug>/`.
- **Caso de estudio:** Todos los proyectos incluyen los 4 capítulos de `Project.caseStudy` (`problem`, `contribution`, `decision`, `outcome`, ≤ 1500 caracteres cada uno).
- **Proyecto destacado (`isFeatured: true`):** **ECLIPTTICA — Módulos CRM IA y Prospección** encabeza la portada y activa el showcase interactivo con scroll.

---

## 2. Inventario Final de Proyectos Poblados (14 proyectos · 86 capturas WebP)

### Excluidos en esta etapa
- **Evaluar:** no incluido por el momento.
- **Banco CODESARROLLO:** no incluido.

### A. Empresariales (bajo confidencialidad — solo módulos de autoría propia)

| Proyecto (`slug`) | Capturas WebP | Alcance de autoría documentado | Datos utilizados para captura |
| :--- | :---: | :--- | :--- |
| **ECLIPTTICA — Módulos CRM IA y Prospección** (`eclipttica-crm`) *— Destacado* | 25 | Menú lateral completo del CRM + dashboard analítico poblado (`Analytics`), panel de Agentes IA, conversación real WhatsApp en Inbox con `Sofía IA`, perfil personalizado de cliente construido por agentes IA (`AgentMemorySection`), las 7 secciones del detalle de agente (`Prompts`, `Catálogos`, `Canal`, `Enrutamiento`, `Reglas de pausa`, `Calendario`, `Actividad`), **módulo completo de Catálogos Globales multi-vertical** (directorio agrupado por industria, tabla dinámica de ítems, editor visual de campos/esquemas `SchemaEditor` y formulario dinámico `DynamicField`/`TagsInput`), dashboard de asignaciones y cartera por asesor (`Asignaciones`), Instagram Intelligence (dashboard, análisis multimodal de reel, guiones en interfaz, PDF exportado real, y Asistente IA contextualizado a proyecto, perfil y video), prospección SuperCias, mapa radial Leaflet y Google Calendar/recordatorios. | Harness aislado sobre los componentes React reales con respuestas HTTP sintéticas ficticias (`NovaTech CRM`) y exportación PDF nativa `jsPDF`. Descartados volcados productivos. |
| **COAC UNIBLOCK — Gestión y Auditoría de Cheques** (`uniblock-cheques`) | 4 | Bandeja de cheques, perfil/detalle, chequeras/auditoría y búsqueda global con los 6 grupos / 22 estados. *(Excluye login/importador CSV previos).* | Catálogos puros sin PII (bancos, sedes, estados, grupos, roles/permisos) + seed sintético en contenedor Docker aislado (fuente `:ro`). |
| **COAC UNIBLOCK — Recaudación Eléctrica CISNERGIA (SOAP/SAP)** (`uniblock-recaudaciones`) | 5 | Consulta CISNERGIA con planilla eléctrica simulada cargada y lista para cobro, cierre de caja multi-grupos, detalle con contador regresivo `16:59`, tabla completa de pagos/reversos y comprobante imprimible. *(Excluye módulos Municipio/BCE legacy).* | Stub SOAP sintético en contenedor efímero + seed sintético de empresas, grupos, pagos/reversos y bitácora JSON en PHP 7.4 + MySQL 8 (fuente `:ro`). |
| **COAC UNIBLOCK — Control de Mora y Provisiones SEPS** (`uniblock-mora-riesgos`) | 5 | Provisiones de cartera, matriz interactiva SEPS (`Resolucion2022`), bandeja de mora con alertas `INCUMPLIDO`, detalle del crédito con historial cronológico enriquecido de visitas/planificaciones y vista previa de evidencia sintética de prueba, y reporte `FECHA VENCIDA`. *(Excluye resto de módulos de intranet).* | Seeder normativo `PorcentajesCalificaciones` + cartera e imágenes de actas sintéticas de prueba en contenedor PHP 7.4 + MySQL 8 (fuente `:ro`). |
| **COAC UNIBLOCK — Portal Web, CMS Multinivel y Elecciones** (`uniblock-cms-portal`) | 7 | Portal institucional público, formulario `/Elecciones`, CMS de productos multinivel y **edición de producto con subproductos**, requisitos, multimedia y accesos rápidos. *(Excluye cotizadores JS previos).* | Roles base sin PII + seed sintético de catálogo/contenidos sobre contenedor PHP 7.4 + MySQL 8 (fuente `:ro`). |

### B. Públicos (GitHub)

| Proyecto (`slug`) | Capturas WebP | Repositorio | Qué se destaca |
| :--- | :---: | :--- | :--- |
| **relevo** (`relevo`) | 4 | `https://github.com/CrisAcalo/relevo` | Panel visual TUI en vivo (`watch`) con 4 agentes trabajando en paralelo en worktrees aislados (`agy` + `codex`), `watch --list`, `doctor`/`--help` y flujo de integración con QA por mutaciones. |
| **ExamenComplexivo** (`examen-complexivo`) | 10 | `https://github.com/CrisAcalo/ExamenComplexivo` | Vistas administrativas (dashboard, gestión poblada de tribunales con calificadores generales y plan activo, **Plan de Evaluación**, listado y **configuración de rúbrica**, estudiantes) + vistas dedicadas de **Docente Calificador** (dashboard por rol, «Mis Evaluaciones de Tribunales» y evaluación interactiva con rúbrica) + **Acta oficial ficticia exportada a PDF vía Gotenberg**. |
| **AutomatedQAmetrics** (`automated-qa-metrics`) | 3 | `https://github.com/CrisAcalo/AutomatedQAmetrics` | Proyectos, dashboard CC/historial e ICP ISO 29110 con métricas sintéticas. |

### C. En Laboratorio (6 proyectos combinando ViralRadar + ViralCraft)

| Proyecto (`slug`) | Capturas WebP | Estrategia aplicada | Qué se destaca |
| :--- | :---: | :--- | :--- |
| **QuantTrading** (`quant-trading`) | 3 | Captura directa de instancia en modo `PAPER · SIMULADO` (sin datos privados). | Dashboard, patrimonio y comparador de ETFs. |
| **ViralRadar + ViralCraft** (`viralradar-viralcraft`) | 4 | Captura directa de ambas apps desplegadas (2 vistas de ViralRadar + 2 de ViralCraft). | Descubrimiento diario en Go + métricas de redes (**ViralRadar**) y estudio de explicativos Remotion/FFmpeg (**ViralCraft**). |
| **Procedural // Studio** (`procedural-studio`) | 4 | Captura directa con composición algorítmica generada en navegador. | Crear, arreglo, sonido y visuales (Mandala Polar). |
| **Verba** (`verba`) | 4 | Frontend ejecutado con su adaptador mock integrado y perfiles/reuniones ficticias `Atlas Cloud`. | Grabadora, reuniones, lector Markdown + diagrama Mermaid y perfiles/vocabulario. |
| **Mori** (`mori`) | 4 | Capturas nativas Android QA sin PII (pareja ficticia *Leo y Mia*). | Nosotros/bosque (día/noche), latidos/ánimos, cápsulas del tiempo y módulos/widgets Glance. |
| **Menta** (`menta`) | 4 | Capturas nativas Android QA generadas con fixture sintético (presentadas en contenedor adaptable móvil). | Resumen «La cinta», movimientos, programados y anotar movimiento. |

---

## 3. Carga segura de proyectos

El [script de carga](../backend/scripts/populate-portfolio-projects.ts) crea solo los proyectos que faltan. Las ediciones, publicaciones y restauraciones de proyectos existentes se gestionan desde el panel. Todas las escrituras de una ejecución se confirman juntas. Si falla una, se revierte la carga completa.

### Preparación y vista previa

Ejecuta los comandos desde `backend/`. La validación local de los 14 proyectos y 86 capturas funciona sin conexión a PostgreSQL.

```bash
npm run projects:populate -- --validate-only
```

Para consultar la base, selecciona el destino en `DATABASE_URL`, aplica las migraciones según la [guía de despliegue](../backend/README.md#migración-de-neon-producción) y regenera el cliente con `npx prisma generate`. La [migración de importaciones](../backend/prisma/migrations/20270101000000_track_portfolio_imports/migration.sql) crea una tabla vacía. Vincular los registros anteriores es parte de la primera carga.

```bash
npm run projects:populate -- --dry-run
npm run projects:populate -- --apply
```

Sin opciones, el comando consulta la vista previa si hay conexión configurada y valida solo los archivos si falta `DATABASE_URL`. Con `--dry-run` la conexión es obligatoria. Revisa el host y las acciones antes de aplicar. El script calcula de nuevo el plan dentro de la transacción para usar el estado actual.

| Campo del plan | Efecto al aplicar |
| --- | --- |
| `link` | Registra el identificador estable del catálogo junto al UUID de un proyecto anterior. Conserva todos sus campos y vínculos. |
| `keep` | Respeta los proyectos ya registrados, incluidos borradores y papelera. |
| `removed` | Omite proyectos borrados definitivamente después de registrarlos. Se conserva la clave con UUID nulo. |
| `create` | Crea los faltantes con el estado indicado. El predeterminado es `DRAFT`. |
| `createSkills` | Crea solo tecnologías necesarias para los proyectos nuevos. Por defecto quedan ocultas. |
| `keepHiddenSkills` y `skipArchivedSkills` | Las ocultas se vinculan sin hacerlas públicas. Las archivadas se omiten. Se respeta también la visibilidad de las importadas desde LinkedIn. |
| `archiveDemos` | Lista los UUID que pasarían a la papelera con la opción local de limpieza. |

**Primera carga sobre datos anteriores.** Si ya existen los 14 proyectos originales, la vista previa debería mostrar 14 vínculos y cero altas. El script busca por fecha exacta del catálogo, directorio de las capturas, repositorio o título. Si varios registros coinciden o dos claves reclaman el mismo UUID, se detiene. Revisa las coincidencias antes de repetir. Si se cambiaron todas las señales de identidad o se borró un proyecto antes de instalar el registro, el script no puede distinguirlo de un proyecto nuevo. Revisa cualquier alta inesperada antes de aplicar.

Después del primer vínculo, la clave es el `slug` del catálogo. Mantenlo estable aunque cambie el título. La carga conserva la descripción, los enlaces, la galería y su orden, la portada, las capturas ocultas, el caso de estudio, las fechas, el estado y las relaciones. Un borrado definitivo posterior tampoco vuelve a crear el proyecto.

### Opciones explícitas

- Para publicar **solo altas nuevas**, revisa `npm run projects:populate -- --dry-run --publish-new` y aplica con `npm run projects:populate -- --apply --publish-new`. Las tecnologías recién creadas serán públicas. Si ya hay principal, se respeta y el nuevo candidato queda destacado. Esta opción no publica los borradores creados en una ejecución anterior.
- Para restaurar un registro archivado, usa la papelera del panel y revisa su estado de publicación. La carga nunca restaura registros.
- Para limpiar demos en desarrollo local, revisa `npm run projects:populate -- --dry-run --remove-demo` y aplica con `npm run projects:populate -- --apply --remove-demo`. Solo se archivan como borradores los proyectos activos sin vínculo de importación cuyo título empieza por `Demo ·`. Se rechaza esta opción en producción y con hosts externos.

### Pruebas

`npm run test:population` requiere `CONFIRM_LOCAL_DB_TESTS=yes` y una `DATABASE_URL` de PostgreSQL local con nombre de base terminado en `_test`, ambos en el entorno. La prueba usa un esquema temporal independiente, que requiere permisos de creación y eliminación de esquemas. Comprueba la vista previa, las repeticiones, la migración de identidades anteriores, la papelera, la publicación, las coincidencias ambiguas, las demos y la reversión completa ante un fallo tardío.

### Estado de ejecución (2026-12-28)
- [x] **Fase 1–3 y pulido visual:** 86 capturas generadas y verificadas visualmente sin PII en los 14 proyectos (incluyendo las 25 vistas de ECLIPTTICA con menú completo, dashboard, conversación IA en Inbox, perfil IA, todas las pestañas de Agente, módulo completo de Catálogos Globales + SchemaEditor + formulario dinámico, guiones/PDF y Asistente IG en sus 3 alcances; planilla CISNERGIA simulada; historial + evidencia de prueba en Mora; edición de producto multinivel en Portal CMS UNIBLOCK; panel visual paralelo en `relevo`; y en `ExamenComplexivo` gestión ampliada/poblada de tribunales, Plan de Evaluación, configuración de rúbrica, flujo de Docente Calificador y acta ficticia exportada a PDF con Gotenberg).
- [x] **Optimización:** 86 WebP (**~7.4 MB**) en `frontend/public/projects/`.
- [x] **Extensión full-stack y UX:** migraciones `20261228000000_add_project_gallery_urls` y `20261229000000_add_project_hidden_gallery_urls`, API con filtrado público y visibilidad por imagen en Admin (`ProjectFormModal` + `ProjectGalleryEditor` horizontal con drag and drop y vista ampliada a pantalla casi completa), validador Zod (30 imágenes), Swagger, galería + lightbox, marco adaptable móvil (`portrait`) y aviso de privacidad de datos ficticios.
- [x] **Verificación local y auditoría:** `npm audit --audit-level=high` con 0 vulnerabilidades en frontend (0 high/critical en backend), `tsc`, `eslint`, tests de integración de `galleryUrls` y `hiddenGalleryUrls`, `next build` y prueba E2E headless interactiva con 0 errores JS y 0 imágenes rotas.
- [x] **Sincronización Neon producción:** los 14 proyectos (86 capturas) y migraciones sincronizados de forma aditiva en Neon preservando `User`, `Experience`, `Education`, `Certificate` y `Message` intactos.
