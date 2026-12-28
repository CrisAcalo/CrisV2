# Plan de Población de Proyectos y Capturas — CrisV2

Este documento registra el alcance aprobado de proyectos para poblar **CrisV2**, los límites estrictos de autoría, la política de privacidad aplicada en las capturas, la extensión de galería multi-imagen y el estado final de ejecución en local y Neon producción.

> **Política de privacidad:** Ninguna captura del portafolio incluye datos personales (PII), credenciales, conversaciones reales de clientes, registros financieros/académicos de terceros, reuniones privadas ni datos personales de cuentas productivas. Todos los volcados productivos con PII fueron descartados en favor de catálogos sin PII, seeds sintéticos, adaptadores mock o instancias con datos simulados/públicos.

---

## 1. Arquitectura de Capturas y Galería en CrisV2

- **Soporte multi-imagen (`Project.galleryUrls`):** Se extendió el esquema Prisma mediante la migración aditiva `20261228000000_add_project_gallery_urls` (`TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`), junto con:
  - **Backend:** entidad `Project`, `PrismaProjectRepository` (deduplicación preservando orden), validador Zod (`project.validator.ts`) con límite de 12 capturas y OpenAPI/Swagger en `project.routes.ts`.
  - **Validación estricta de rutas de imagen:** se aceptan únicamente URLs `https://`/`http://` o rutas estáticas same-origin bajo `/projects/<slug>/<archivo>.(webp|png|jpg|jpeg|avif)` (bloqueando traversal `..` y esquemas inseguros).
  - **Frontend público:** `ProjectShowcase` (portada destacada y `/proyectos/[id]`) incluye carrusel, tira de miniaturas accesible y **lightbox `<dialog>`** con navegación por teclado (`ArrowLeft`, `ArrowRight`, `Escape`). Las tarjetas en `ProjectsSection` (`ProjectPreview`) también permiten recorrer las capturas directamente desde la portada.
  - **Panel administrativo:** `ProjectFormModal` incluye un editor interactivo de galería (agregar, previsualizar miniaturas, reordenar y eliminar).
- **Optimización WebP:** Las **60 capturas** originales (30.38 MB en PNG) fueron optimizadas con `sharp` a `.webp` (`quality: 84`, ancho máximo `1920px`, sin ampliar capturas móviles), reduciendo el peso total a **4.89 MB (−83.9%)** bajo `frontend/public/projects/<slug>/`.
- **Caso de estudio:** Todos los proyectos incluyen los 4 capítulos de `Project.caseStudy` (`problem`, `contribution`, `decision`, `outcome`, ≤ 900 caracteres cada uno).
- **Proyecto destacado (`isFeatured: true`):** **ECLIPTTICA — Módulos CRM IA y Prospección** encabeza la portada y activa el showcase interactivo con scroll.

---

## 2. Inventario Final de Proyectos Poblados (14 proyectos · 60 capturas WebP)

### Excluidos en esta etapa
- **Evaluar:** no incluido por el momento.
- **Banco CODESARROLLO:** no incluido.

### A. Empresariales (bajo confidencialidad — solo módulos de autoría propia)

| Proyecto (`slug`) | Capturas WebP | Alcance de autoría documentado | Datos utilizados para captura |
| :--- | :---: | :--- | :--- |
| **ECLIPTTICA — Módulos CRM IA y Prospección** (`eclipttica-crm`) *— Destacado* | 6 | Agentes IA conversacionales, métricas/ejecuciones (`Actividad`), Instagram Intelligence (Score Viral + Reels), prospección SuperCias, mapa radial Leaflet (Google Places) y Google Calendar/recordatorios. *(Excluye base CRM/Flow Builder previos).* | Harness aislado sobre los componentes React reales con respuestas HTTP sintéticas ficticias (`NovaTech CRM`). Descartados volcados productivos. |
| **COAC UNIBLOCK — Gestión y Auditoría de Cheques** (`uniblock-cheques`) | 4 | Bandeja de cheques, perfil/detalle, chequeras/auditoría y búsqueda global con los 6 grupos / 22 estados. *(Excluye login/importador CSV previos).* | Catálogos puros sin PII (bancos, sedes, estados, grupos, roles/permisos) + seed sintético en contenedor Docker aislado (fuente `:ro`). |
| **COAC UNIBLOCK — Recaudación Eléctrica CISNERGIA (SOAP/SAP)** (`uniblock-recaudaciones`) | 5 | Consulta CISNERGIA, cierre de caja multi-grupos, detalle con contador regresivo `16:59`, tabla completa de pagos/reversos y comprobante imprimible. *(Excluye módulos Municipio/BCE legacy).* | Seed sintético de empresas, grupos, pagos/reversos y bitácora JSON SOAP en contenedor PHP 7.4 + MySQL 8 (fuente `:ro`). |
| **COAC UNIBLOCK — Control de Mora y Provisiones SEPS** (`uniblock-mora-riesgos`) | 5 | Provisiones de cartera, matriz interactiva SEPS (`Resolucion2022`), bandeja de mora con alertas `INCUMPLIDO`, detalle/visitas del crédito y reporte `FECHA VENCIDA`. *(Excluye resto de módulos de intranet).* | Seeder normativo `PorcentajesCalificaciones` + cartera ficticia sintética en contenedor PHP 7.4 + MySQL 8 (fuente `:ro`). |
| **COAC UNIBLOCK — Portal Web, CMS Multinivel y Elecciones** (`uniblock-cms-portal`) | 6 | Portal institucional público, formulario `/Elecciones`, CMS de productos multinivel, requisitos, multimedia y accesos rápidos. *(Excluye cotizadores JS previos).* | Roles base sin PII + seed sintético de catálogo/contenidos sobre contenedor PHP 7.4 + MySQL 8 (fuente `:ro`). |

### B. Públicos (GitHub)

| Proyecto (`slug`) | Capturas WebP | Repositorio | Qué se destaca |
| :--- | :---: | :--- | :--- |
| **relevo** (`relevo`) | 3 | `https://github.com/CrisAcalo/relevo` | `watch --list`, `doctor`/`--help` y flujo de integración con `git worktree` y QA por mutaciones. |
| **ExamenComplexivo** (`examen-complexivo`) | 5 | `https://github.com/CrisAcalo/ExamenComplexivo` | Dashboard, tribunales, rúbricas, estudiantes y «Mis Tribunales» con actas PDF vía Gotenberg (seeders + datos sintéticos `@demo.edu.ec`). |
| **AutomatedQAmetrics** (`automated-qa-metrics`) | 3 | `https://github.com/CrisAcalo/AutomatedQAmetrics` | Proyectos, dashboard CC/historial e ICP ISO 29110 con métricas sintéticas. |

### C. En Laboratorio (6 proyectos combinando ViralRadar + ViralCraft)

| Proyecto (`slug`) | Capturas WebP | Estrategia aplicada | Qué se destaca |
| :--- | :---: | :--- | :--- |
| **QuantTrading** (`quant-trading`) | 3 | Captura directa de instancia en modo `PAPER · SIMULADO` (sin datos privados). | Dashboard, patrimonio y comparador de ETFs. |
| **ViralRadar + ViralCraft** (`viralradar-viralcraft`) | 4 | Captura directa de ambas apps desplegadas (2 vistas de ViralRadar + 2 de ViralCraft). | Descubrimiento diario en Go + métricas de redes (**ViralRadar**) y estudio de explicativos Remotion/FFmpeg (**ViralCraft**). |
| **Procedural // Studio** (`procedural-studio`) | 4 | Captura directa con composición algorítmica generada en navegador. | Crear, arreglo, sonido y visuales (Mandala Polar). |
| **Verba** (`verba`) | 4 | Frontend ejecutado con su adaptador mock integrado y perfiles/reuniones ficticias `Atlas Cloud`. | Grabadora, reuniones, lector Markdown + diagrama Mermaid y perfiles/vocabulario. |
| **Mori** (`mori`) | 4 | Capturas nativas Android QA sin PII (pareja ficticia *Leo y Mia*). | Nosotros/bosque (día/noche), latidos/ánimos, cápsulas del tiempo y módulos/widgets Glance. |
| **Menta** (`menta`) | 4 | Capturas nativas Android QA generadas con fixture sintético. | Resumen «La cinta», movimientos, programados y anotar movimiento. |

---

## 3. Script Idempotente de Población y Verificación

El script [`backend/scripts/populate-portfolio-projects.ts`](../backend/scripts/populate-portfolio-projects.ts) permite validar y aplicar de forma idempotente los 14 proyectos (y sus tecnologías públicas asociadas vía `ProjectSkill`) sin eliminar `User`, `Experience`, `Education`, `Certificate`, `Message` ni ocultar/exponer habilidades importadas de LinkedIn:

```bash
# Desde backend/
# 1) Validación en seco (verifica esquemas Zod y existencia de los 60 .webp en disco)
npm run projects:populate

# 2) Aplicación idempotente sobre DATABASE_URL (local o Neon)
npm run projects:populate -- --apply

# 3) Solo en local si existen proyectos placeholder "Demo · ..."
npm run projects:populate -- --apply --remove-demo
```

### Estado de ejecución (2026-12-28)
- [x] **Fase 1–3:** 60 capturas generadas y verificadas visualmente sin PII en los 14 proyectos.
- [x] **Optimización:** 60 PNG (30.38 MB) → 60 WebP (**4.89 MB**, −83.9%) en `frontend/public/projects/`.
- [x] **Extensión full-stack:** migración `20261228000000_add_project_gallery_urls`, API, validador Zod, Swagger, modal Admin y galería + lightbox en `ProjectShowcase` / `ProjectPreview`.
- [x] **Verificación local:** `prisma migrate deploy`, población local (`14` proyectos), `tsc` (backend y frontend), `eslint` limpio, test de integración de `galleryUrls`, `next build` y prueba E2E headless interactiva (portada, miniaturas, lightbox, flechas de tarjeta, ficha `/proyectos/[id]` y cambio de tema con 0 errores JS y 0 imágenes rotas).
- [x] **Sincronización Neon producción:** migración `20261228000000_add_project_gallery_urls` aplicada y los 14 proyectos poblados de forma aditiva preservando `User`, `Experience`, `Education`, `Certificate` y `Message` intactos.
