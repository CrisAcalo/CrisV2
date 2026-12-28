# Plan de Población de Proyectos y Capturas — CrisV2

Este documento define el alcance aprobado de proyectos para poblar la base de datos de producción de **CrisV2**, los límites estrictos de autoría, la política de privacidad para datos de captura y la estrategia de obtención de imágenes.

> **Política de privacidad:** Ninguna captura del portafolio debe incluir datos personales (PII), credenciales, conversaciones reales de clientes, registros financieros/académicos de terceros, reuniones privadas ni datos personales de cuentas productivas. Los volcados productivos completos se descartan en favor de catálogos sin PII, seeds sintéticos, adaptadores mock o instancias con datos de prueba/públicos.

---

## 1. Requisitos del Modelo en CrisV2

- **Imagen principal y galería de capturas:** Actualmente `Project.imageUrl` acepta una única URL `https://` por proyecto (portada, showcase y OpenGraph). Sin embargo, se tomarán **múltiples capturas por cada proyecto** almacenadas bajo `frontend/public/projects/<slug>/` para cubrir todos los módulos destacables (y habilitar soporte de galería/carrusel o selección de portada).
- **Caso de estudio:** `Project.caseStudy` admite hasta 4 capítulos (`problem`, `contribution`, `decision`, `outcome`, máx. 900 caracteres cada uno).
- **Proyecto destacado (`isFeatured: true`):** **ECLIPTTICA — Módulos CRM IA y Prospección** encabeza la portada y activa el showcase interactivo con scroll.
- **Alojamiento recomendado:** Imágenes optimizadas (`1600×1000`, WebP/PNG `< 300 KB`) dentro de `frontend/public/projects/<slug>/` servidas desde el dominio público de Netlify configurado en `NEXT_PUBLIC_PROJECT_IMAGE_HOSTS`.

---

## 2. Alcance de Proyectos

### Excluidos en esta etapa
- **Evaluar:** no se incluye por el momento.
- **Banco CODESARROLLO:** no se incluye.

### A. Empresariales (bajo confidencialidad — solo módulos de autoría propia)

| Organización / Proyecto | Alcance de autoría a mostrar | Estrategia de datos para captura |
| :--- | :--- | :--- |
| **ECLIPTTICA — Módulos CRM IA y Prospección** *(Proyecto destacado — `isFeatured: true`)* | Agentes IA conversacionales, Google Calendar y recordatorios, Instagram Intelligence (Score Viral y análisis multimodal), Base de Clientes (SuperCias + Google Places + mapa Leaflet), catálogos globales, permisos modulares e informes PDF de pipelines. *(Excluye base CRM/Flow Builder previos).* | **Datos sintéticos** (intercepción HTTP en frontend o PostgreSQL limpio con migraciones + seed sintético ficticio). **Descartar dumps productivos** (anteriores a las migraciones propias y con PII de clientes). **Múltiples capturas** (Agentes IA, Calendar, Instagram Intelligence, Mapa Leaflet/Prospección, Informes PDF). |
| **COAC UNIBLOCK — Sistema de Cheques** | Ciclo de vida completo de cheques, validación de chequeras, cálculos financieros, observaciones por severidad, entrega Caja→Gerencia en PDF (Dompdf), proceso banco y RBAC. *(Excluye scaffold/login/importador CSV de terceros).* | **Catálogos puros sin PII** (bancos, sedes, 22 estados, 6 grupos, roles/permisos) + **seed sintético** sobre Docker (Laravel Sail PHP 8.3 + MySQL 8). Descartar dumps de socios y cheques reales. |
| **COAC UNIBLOCK — Recaudación Eléctrica CISNERGIA (SOAP/XML)** | Integración SOAP 1.1 con SAP-ISU, monitoreo de grupos/cajas de pago, Fin de Día con corte `16:00`/`16:59`, comprobantes, reversos y conciliación CSV. *(Excluye recaudación municipal/comisiones/BCE legacy).* | **Seed sintético** (empresas eléctricas, grupos, pagos/reversos y respuestas JSON en bitácora) sobre contenedor PHP 7.4 + MySQL 8, sin depender de endpoints QAS externos ni dumps productivos. |
| **COAC UNIBLOCK — Portal Web, CMS Multinivel y Elecciones** | Panel CMS (productos 1–3 niveles, matriz de requisitos `scope_ids`, slider, accesos rápidos, gestor multimedia de activos/huérfanos, roles/impersonación), mejoras responsivas del portal y formulario `/Elecciones`. *(Excluye cotizadores JS previos).* | Roles base sin PII + **seed sintético** de catálogo/contenidos reutilizando los activos gráficos institucionales del proyecto sobre PHP 7.4 + MySQL 8. |
| **COAC UNIBLOCK — Control de Mora y Provisiones de Cartera** | Control de visitas y planificaciones en mora + módulo de Riesgo / Provisiones de Cartera (resoluciones normativas `A-1`–`E`, calibración interactiva de `% Cooperativa` y reporte PDF A4 horizontal Dompdf). *(Excluye resto de módulos de intranet).* | Seeders normativos propios (`PorcentajesCalificaciones` + roles) + **seed sintético** de cartera ficticia sobre PHP 7.4 + MySQL 8. Descartar volcados productivos de cartera real. |

### B. Públicos (GitHub)

| Proyecto | Estrategia de captura | Qué destacar |
| :--- | :--- | :--- |
| **`relevo`** | Ejecución directa de CLI con escenario sintético / fixture (sin BD). | Flujo de delegación en `git worktree` aislados, puerta de permisos por rol, `relevo watch` / `relevo check` y veredicto QA por mutaciones. |
| **`ExamenComplexivo`** | Docker Compose propio (Laravel 9 + MySQL 8 + Gotenberg) + seeders del repo + pequeño complemento sintético. *(Descartar backup de producción por PII).* | Gestión de estudiantes, tribunales, rúbricas, calificaciones y generación de actas PDF vía Gotenberg. |
| **`AutomatedQAmetrics`** | Clonar repositorio público, evaluar docker/seeders y cargar métricas sintéticas (o mock HTTP en frontend). | Cálculo y panel de seguimiento de métricas de calidad ISO 25010 / 29110 / 9001. |

### C. En Laboratorio (Todos incluidos)

| Proyecto | Disponibilidad actual | Estrategia de captura | Qué destacar |
| :--- | :--- | :--- | :--- |
| **QuantTrading** | En producción (entorno paper / observadores continuos). | Abrir directamente la instancia activa y capturar *(validando no exponer datos privados)*. | Gráfico TradingView v5 con gestión de riesgo (SL/TP/Near-TP Lock), auditoría IA o comparador de Patrimonio. |
| **ViralRadar + ViralCraft** *(1 proyecto combinado)* | En producción (servidor local continuo). | Abrir directamente ambas interfaces desplegadas y capturar **al menos una captura de ViralRadar y una de ViralCraft** *(ocultando cuentas propias si aplica)*. | Descubrimiento diario en Go + puntuación IA + métricas de redes (**ViralRadar**) junto con estudio de videos explicativos Remotion/FFmpeg y posts (**ViralCraft**). |
| **Procedural // Studio** | Desplegado en red local *(y 100% frontend sin BD)*. | Abrir directamente, generar una composición algorítmica en 1 clic y capturar. | Arreglo (piano roll + editor de acordes) o Visuales Canvas 2D/3D (Vórtice/Mandala). |
| **Verba** | Instalado en escritorio. | Ejecutar frontend web con su **adaptador mock integrado** y reuniones sintéticas *(evita exponer reuniones laborales reales)*. | Transcripción local `[MM:SS]`, resumen estructurado en lector `.md` con diagrama Mermaid y biblioteca. |
| **Mori** | En producción (móvil + Supabase/R2). | Reutilizar **capturas nativas QA sin PII** ya archivadas o el prototipo interactivo con datos ficticios *(evita exponer datos reales de pareja)*. | Composición de pantallas Android: Bosque compartido (día/noche), habitación *Nosotros* y widgets Glance. |
| **Menta** | Instalado en móvil (100% offline). | Reutilizar **capturas nativas QA generadas con fixture** o emulador con respaldo JSON sintético *(evita exponer finanzas personales reales)*. | Composición de pantallas Android: «La cinta», resumen mensual con presupuestos y movimientos/programados. |

---

## 3. Fases de Ejecución

1. **Fase 1 (Captura inmediata, sin infraestructura local):** abrir y capturar los proyectos de laboratorio en producción (**QuantTrading**, **ViralRadar**, **ViralCraft**, **Procedural // Studio**), componer desde capturas QA sin PII (**Mori**, **Menta**), y capturar con mock/fixture sin BD (**Verba**, **`relevo`**).
2. **Fase 2 (Stack moderno + clon público):** capturar módulos propios de **ECLIPTTICA** (mock HTTP o Docker PG 16 + seed sintético), levantar **`ExamenComplexivo`** con Docker + seeders sintéticos y clonar/capturar **`AutomatedQAmetrics`**.
3. **Fase 3 (Bloque COAC UNIBLOCK en Docker):** levantar `coop` (Sail PHP 8.3 + catálogos sin PII + seed sintético) y un contenedor compartido PHP 7.4 + MySQL 8 para `Recaudaciones`, `WEBPAGE` y `permiA` con seeds sintéticos.
4. **Fase 4 (Publicación en CrisV2):** optimizar todas las capturas en `frontend/public/projects/<slug>/`, redactar fichas y `caseStudy` (con **ECLIPTTICA** como `isFeatured: true`, 4 proyectos granulares de **COAC UNIBLOCK**, 3 públicos y 6 de laboratorio con **ViralRadar + ViralCraft** combinados), evaluar extensión de galería multi-imagen en UI, y cargar los registros en producción.
