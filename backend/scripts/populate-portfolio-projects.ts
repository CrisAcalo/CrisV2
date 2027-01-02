import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { Prisma, PrismaClient, ProjectStatus } from '@prisma/client';
import { normalizeSkillName } from '../src/domain/utils/normalizeSkillName';
import { createProjectSchema } from '../src/infrastructure/web/middlewares/validators/project.validator';

interface PortfolioProjectSeed {
    slug: string;
    title: string;
    description: string;
    imageUrl: string;
    galleryUrls: string[];
    repoUrl: string | null;
    liveUrl: string | null;
    isPublished: boolean;
    isFeatured: boolean;
    createdAt: string;
    skills: string[];
    caseStudy: {
        problem: string;
        contribution: string;
        decision: string;
        outcome: string;
    };
}

const PORTFOLIO_PROJECTS: PortfolioProjectSeed[] = [
    {
        slug: 'eclipttica-crm',
        title: 'ECLIPTTICA — Módulos CRM IA y Prospección',
        description:
            'Proyecto insignia desarrollado sobre un CRM SaaS multicanal en producción: diseñé e implementé end-to-end un ecosistema comercial con IA compuesto por un motor de Agentes IA multi-proveedor (memoria persistente por contacto, prompts versionados por capas, enrutamiento ponderado y Google Calendar), un módulo completo de Catálogos Globales multi-vertical con editor visual de esquemas dinámicos y formularios autogenerados como fuente de verdad, Instagram Intelligence multimodal (Score Viral, guiones exportables a PDF/Word y asistente IA por proyecto/perfil/video) y prospección B2B con SuperCias y Leaflet.',
        imageUrl: '/projects/eclipttica-crm/01-dashboard-analytics.webp',
        galleryUrls: [
            '/projects/eclipttica-crm/01-dashboard-analytics.webp',
            '/projects/eclipttica-crm/02-agentes-ia.webp',
            '/projects/eclipttica-crm/10-conversacion-agente-ia-inbox.webp',
            '/projects/eclipttica-crm/04-perfil-cliente-agente-ia.webp',
            '/projects/eclipttica-crm/03-agente-metricas-runs.webp',
            '/projects/eclipttica-crm/11-agente-prompts-capas.webp',
            '/projects/eclipttica-crm/12-agente-catalogos.webp',
            '/projects/eclipttica-crm/22-catalogos-globales.webp',
            '/projects/eclipttica-crm/23-catalogo-items-detalle.webp',
            '/projects/eclipttica-crm/24-catalogo-editor-campos-schema.webp',
            '/projects/eclipttica-crm/25-catalogo-item-formulario-dinamico.webp',
            '/projects/eclipttica-crm/13-agente-canal-pipeline.webp',
            '/projects/eclipttica-crm/14-agente-enrutamiento-asesores.webp',
            '/projects/eclipttica-crm/15-agente-reglas-pausa.webp',
            '/projects/eclipttica-crm/16-agente-calendario-config.webp',
            '/projects/eclipttica-crm/05-asignaciones-cartera.webp',
            '/projects/eclipttica-crm/06-instagram-intelligence.webp',
            '/projects/eclipttica-crm/21-ig-asistente-video-analisis.webp',
            '/projects/eclipttica-crm/20-ig-asistente-perfil.webp',
            '/projects/eclipttica-crm/19-ig-asistente-proyecto.webp',
            '/projects/eclipttica-crm/17-ig-guiones-interfaz.webp',
            '/projects/eclipttica-crm/18-ig-guion-pdf-descargado.webp',
            '/projects/eclipttica-crm/07-prospeccion-supercias.webp',
            '/projects/eclipttica-crm/08-prospeccion-mapa-leaflet.webp',
            '/projects/eclipttica-crm/09-google-calendar-recordatorios.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: true,
        createdAt: '2026-06-29T18:00:00.000Z',
        skills: ['TypeScript', 'Node.js', 'React.js', 'PostgreSQL', 'Tailwind CSS', 'FFmpeg', 'Leaflet', 'Gemini', 'n8n'],
        caseStudy: {
            problem:
                'El CRM base gestionaba mensajería multicanal pero dependía de atención 100 % manual: los leads de WhatsApp e Instagram se enfriaban fuera de horario, la oferta comercial (propiedades, servicios, cursos, promociones y productos) vivía en hojas dispersas sin esquema ni fuente única de verdad, las citas se coordinaban sin disponibilidad real y los equipos operaban a ciegas para analizar competencia en Instagram o prospectar empresas.',
            contribution:
                'Arquitecté y construí de extremo a extremo (migraciones SQL, API backend, workers asíncronos y UI React) seis módulos propios: (1) Motor de Agentes IA (OpenAI, Gemini y Anthropic) con prompts versionados por capas, transcripción Whisper, memoria estructurada por contacto, reglas de pausa, enrutamiento ponderado y telemetría de runs; (2) Módulo completo de Catálogos Globales multi-vertical (Propiedades, Servicios, Promociones, Cursos, Casos Legales y Productos) con editor visual de campos/esquemas dinámicos (texto, número, selector, fecha, booleano, tags y columnas en tabla), auto-derivación de esquema y formularios dinámicos conectados a los Agentes IA; (3) Integración OAuth bidireccional con Google Calendar y recordatorios WhatsApp; (4) Dashboard global de asignaciones y cartera; (5) Instagram Intelligence (FFmpeg + Whisper + Gemini Vision, Score Viral, guiones exportables a PDF/Word y asistente IA por proyecto, perfil o video); y (6) Base de Clientes B2B con importador SuperCias CIIU y mapa radial Leaflet.',
            decision:
                'Modelé los Catálogos Globales con atributos flexibles en JSONB gobernados por un esquema editable por catálogo (`PATCH /api/catalogs/:id/schema`), con derivación automática de campos y preservación de claves huérfanas, soportando múltiples industrias sin migraciones rígidas y eliminando alucinaciones de precios en los Agentes IA. En el runtime desacoplé el flujo con contratos JSON deterministas, debounce de ráfagas, memoria incremental por contacto y verificación de Google Calendar; y en Instagram Intelligence aislé el procesamiento multimedia en trabajos asíncronos con exportación PDF/DOCX nativa en cliente.',
            outcome:
                'Transformó un CRM reactivo en una plataforma comercial inteligente end-to-end: las empresas administran inventarios y servicios con esquemas propios sin código, mientras los Agentes IA atienden, perfilan, cotizan con datos reales de Catálogos Globales, agendan citas y escalan leads calificados con observabilidad total. En paralelo, unificó inteligencia creativa de contenido (del análisis viral al guion PDF) y prospección B2B georreferenciada lista para activar pipelines.',
        },
    },
    {
        slug: 'uniblock-cheques',
        title: 'COAC UNIBLOCK — Gestión y Auditoría de Cheques',
        description:
            'Rediseño integral del sistema financiero de administración de cheques y chequeras: control de ciclo de vida en 22 estados y 6 grupos, validaciones de rangos, observaciones por severidad, entrega Caja→Gerencia en PDF y trazabilidad RBAC.',
        imageUrl: '/projects/uniblock-cheques/01-bandeja-cheques.webp',
        galleryUrls: [
            '/projects/uniblock-cheques/01-bandeja-cheques.webp',
            '/projects/uniblock-cheques/02-perfil-cheque.webp',
            '/projects/uniblock-cheques/03-chequeras-auditoria.webp',
            '/projects/uniblock-cheques/04-buscar-global.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-06-20T18:00:00.000Z',
        skills: ['PHP', 'Laravel', 'MySQL', 'Bootstrap', 'Docker', 'JavaScript'],
        caseStudy: {
            problem:
                'El seguimiento de cheques en ventanilla, cámara de compensación y gerencia operaba sobre un módulo rígido con baja trazabilidad de cambios de estado, validaciones manuales de chequeras y riesgo de inconsistencias entre agencias.',
            contribution:
                'Construí la arquitectura del módulo de cheques en Laravel: máquina de estados con 22 estados agrupados en 6 familias visuales, administración y auditoría de chequeras, registro de observaciones por severidad, reportes PDF Dompdf de entrega a Gerencia, flujo de Proceso Banco y control granular de permisos por rol.',
            decision:
                'Modelé catálogos normalizados de sedes, bancos, grupos y estados con relaciones referenciales estrictas y migración controlada del histórico (+15.000 registros), manteniendo compatibilidad operativa entre cajas, jefatura y auditoría.',
            outcome:
                'Se consolidó una vista unificada por estado y sede con búsqueda global instantánea, reducción de errores operativos en control de chequeras y respaldo documental auditable en cada traspaso interno.',
        },
    },
    {
        slug: 'uniblock-recaudaciones',
        title: 'COAC UNIBLOCK — Recaudación Eléctrica CISNERGIA (SOAP/SAP)',
        description:
            'Integración certificada SOAP 1.1 / XML con SAP IS-U para recaudación de energía eléctrica (CISNERGIA): consulta de partidas abiertas, cobro y reversos en ventanilla, control de Fin de Día con corte 16:59, comprobantes y conciliación CSV.',
        imageUrl: '/projects/uniblock-recaudaciones/01-consulta-cisnergia.webp',
        galleryUrls: [
            '/projects/uniblock-recaudaciones/01-consulta-cisnergia.webp',
            '/projects/uniblock-recaudaciones/02-grupos-de-pago-cierre.webp',
            '/projects/uniblock-recaudaciones/03-detalle-movimientos-countdown.webp',
            '/projects/uniblock-recaudaciones/04-tabla-pagos-reversos.webp',
            '/projects/uniblock-recaudaciones/05-comprobante-pago-cisnergia.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-06-15T18:00:00.000Z',
        skills: ['PHP', 'Laravel', 'livewire', 'MySQL', 'SOAP', 'Bootstrap'],
        caseStudy: {
            problem:
                'La cooperativa necesitaba habilitar recaudación directa de planillas eléctricas ante CISNERGIA (SAP IS-U) cumpliendo estrictos protocolos SOAP/XML, reglas de día hábil, ventanas de cierre antes de las 17:00 y conciliación diaria sin descuadres contables.',
            contribution:
                'Desarrollé el cliente SOAP/XML para consulta de partidas abiertas, notificación de pago, reversos y cierre de caja; el panel reactivo en Livewire para monitoreo de grupos por agencia/cajero con contador regresivo al corte de las 16:59; la generación de comprobantes imprimibles; y el motor de conciliación CSV que detecta diferencias y genera ficheros de ajustes.',
            decision:
                'Persistí cada intercambio SOAP en una bitácora JSON consultable (`bitacora_recaudaciones`) vinculada a cada grupo y pago, permitiendo auditar respuestas SAP, validar reversos duplicados y enlazar el cierre conciliado con el lote SRP1.',
            outcome:
                'Se certificó e incorporó el canal de recaudación eléctrica en ventanillas con trazabilidad completa por transacción, prevención de cierres fuera de horario y conciliación automatizada frente al archivo de la distribuidora.',
        },
    },
    {
        slug: 'uniblock-mora-riesgos',
        title: 'COAC UNIBLOCK — Control de Mora y Provisiones SEPS',
        description:
            'Módulos institucionales de cobranza preventiva y riesgos: seguimiento de visitas de campo con detección de compromisos incumplidos, matriz interactiva de calibración de provisiones de cartera bajo normativa SEPS (A-1 a E) y reporte ejecutivo PDF.',
        imageUrl: '/projects/uniblock-mora-riesgos/02-calibracion-provisiones-seps.webp',
        galleryUrls: [
            '/projects/uniblock-mora-riesgos/01-provisiones-cartera.webp',
            '/projects/uniblock-mora-riesgos/02-calibracion-provisiones-seps.webp',
            '/projects/uniblock-mora-riesgos/03-bandeja-mora-incumplimiento.webp',
            '/projects/uniblock-mora-riesgos/04-detalle-credito-visitas.webp',
            '/projects/uniblock-mora-riesgos/05-reporte-incumplimiento-mora.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-06-10T18:00:00.000Z',
        skills: ['PHP', 'Laravel', 'MySQL', 'Bootstrap', 'JavaScript'],
        caseStudy: {
            problem:
                'El seguimiento de cartera vencida se gestionaba con hojas dispersas sin alertas automáticas de promesas de pago vencidas, mientras que el cálculo mensual de provisiones normativas por calificación (A-1 a E) y cobertura requería consolidación manual propensa a errores.',
            contribution:
                'Implementé el módulo de Mora Crediticia (carga de cartera, bandeja por asesor, bitácora de visitas con evidencia fotográfica comprimida, alertas de cumplimiento `INCUMPLIDO`/`FECHA VENCIDA` y reportes CSV) y el módulo de Provisiones de Cartera (administración de resoluciones SEPS, procesamiento de archivos, calibración interactiva de `% Cooperativa` frente a mínimos/máximos y exportación PDF horizontal con indicadores de riesgo y mora general).',
            decision:
                'Desacoplé las tablas de porcentajes normativos por resolución (`porcentajes_calificaciones`) de los cierres históricos (`fecha_resolucions`, `datos_provisiones` y `sub_datos_provisiones`), permitiendo simular y recalibrar cobertura sin alterar resoluciones anteriores.',
            outcome:
                'Riesgos y Crédito pasaron a contar con visibilidad inmediata de compromisos vencidos por asesor y cierres mensuales de provisiones reproducibles con reporte ejecutivo listo para directorio.',
        },
    },
    {
        slug: 'uniblock-cms-portal',
        title: 'COAC UNIBLOCK — Portal Web, CMS Multinivel y Elecciones',
        description:
            'Panel administrativo CMS para el portal institucional: catálogo jerárquico de productos financieros de 1 a 3 niveles, matriz de requisitos compartidos, gestor multimedia y accesos rápidos, mejoras responsivas y registro de elecciones de representantes.',
        imageUrl: '/projects/uniblock-cms-portal/01-portal-publico.webp',
        galleryUrls: [
            '/projects/uniblock-cms-portal/01-portal-publico.webp',
            '/projects/uniblock-cms-portal/02-elecciones-directiva.webp',
            '/projects/uniblock-cms-portal/03-cms-productos.webp',
            '/projects/uniblock-cms-portal/07-cms-edicion-producto.webp',
            '/projects/uniblock-cms-portal/04-cms-requisitos.webp',
            '/projects/uniblock-cms-portal/05-cms-multimedia.webp',
            '/projects/uniblock-cms-portal/06-cms-acrapidos.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-06-05T18:00:00.000Z',
        skills: ['PHP', 'Laravel', 'MySQL', 'Bootstrap', 'HTML', 'CSS', 'JavaScript'],
        caseStudy: {
            problem:
                'Actualizar productos financieros, requisitos, banners y accesos rápidos en la web institucional exigía cambios manuales en código y despliegues de TI, retrasando campañas comerciales y procesos normativos como las elecciones de representantes.',
            contribution:
                'Construí el panel CMS sobre AdminLTE con gestión dinámica de productos de hasta 3 niveles de profundidad, requisitos reutilizables vinculados a múltiples productos/subproductos, slider principal, tarjetas de accesos rápidos, administrador de archivos multimedia, roles con impersonación y el formulario público `/Elecciones`.',
            decision:
                'Organicé el catálogo mediante niveles configurables y asignación relacional de requisitos para evitar duplicación de textos entre líneas de ahorro, crédito e inversión, separando la gestión de activos gráficos en un módulo multimedia centralizado.',
            outcome:
                'El área institucional obtuvo autonomía para publicar y mantener el portal web sin intervención técnica en despliegues rutinarios, manteniendo consistencia visual y responsiva.',
        },
    },
    {
        slug: 'relevo',
        title: 'relevo — Orquestador de Agentes con Worktrees y QA',
        description:
            'CLI en Node.js con cero dependencias para delegar tareas a agentes de código dentro de `git worktree` aislados, con puerta de permisos por rol, monitoreo en vivo (`watch`), diagnóstico de entorno (`doctor`) y verificación QA por mutaciones.',
        imageUrl: '/projects/relevo/01-panel-agentes-paralelo.webp',
        galleryUrls: [
            '/projects/relevo/01-panel-agentes-paralelo.webp',
            '/projects/relevo/01-relevo-watch-list.webp',
            '/projects/relevo/02-relevo-doctor-help.webp',
            '/projects/relevo/03-relevo-flujo-integracion.webp',
        ],
        repoUrl: 'https://github.com/CrisAcalo/relevo',
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-05-28T18:00:00.000Z',
        skills: ['Node.js', 'JavaScript', 'Git'],
        caseStudy: {
            problem:
                'Delegar tareas en paralelo a múltiples agentes de código sobre el mismo repositorio suele provocar colisiones de ramas, ediciones fuera de alcance y aprobaciones superficiales sin pruebas reales de regresión.',
            contribution:
                'Diseñé y programé `relevo` como CLI portable sin dependencias externas: creación y limpieza automática de `git worktree` por tarea, permisos por rol (implementación, QA, revisión), monitoreo continuo de sesiones, validaciones previas (`doctor`) e integración controlada mediante `check` y veredicto QA con pruebas de mutación.',
            decision:
                'Elegí cero dependencias de runtime sobre APIs nativas de Node.js y `git` para garantizar instalación instantánea, ejecución auditable y compatibilidad multiplataforma (Windows/Linux/macOS) sin conflictos de paquetes.',
            outcome:
                'Permite ejecutar delegaciones paralelas reproducibles y aisladas con criterios objetivos antes de integrar cambios en la rama principal.',
        },
    },
    {
        slug: 'examen-complexivo',
        title: 'ExamenComplexivo — Tribunales, Rúbricas y Actas PDF',
        description:
            'Sistema académico contenerizado para gestionar exámenes complexivos universitarios: periodos lectivos, registro de estudiantes, conformación de tribunales evaluadores, calificación por rúbricas ponderadas y generación automática de actas PDF vía Gotenberg.',
        imageUrl: '/projects/examen-complexivo/01-dashboard.webp',
        galleryUrls: [
            '/projects/examen-complexivo/01-dashboard.webp',
            '/projects/examen-complexivo/02-tribunales.webp',
            '/projects/examen-complexivo/09-plan-evaluacion.webp',
            '/projects/examen-complexivo/03-rubricas.webp',
            '/projects/examen-complexivo/08-configuracion-rubrica.webp',
            '/projects/examen-complexivo/04-estudiantes.webp',
            '/projects/examen-complexivo/05-docente-dashboard.webp',
            '/projects/examen-complexivo/06-docente-mis-tribunales.webp',
            '/projects/examen-complexivo/07-docente-evaluacion-rubrica.webp',
            '/projects/examen-complexivo/10-acta-evaluacion-pdf.webp',
        ],
        repoUrl: 'https://github.com/CrisAcalo/ExamenComplexivo',
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-05-20T18:00:00.000Z',
        skills: ['PHP', 'Laravel', 'livewire', 'MySQL', 'Docker', 'Bootstrap'],
        caseStudy: {
            problem:
                'La coordinación de defensas de examen complexivo dependía de hojas de cálculo separadas para asignar tribunales, consolidar criterios de rúbricas y redactar actas oficiales de calificación, elevando el riesgo de errores de cálculo y retrasos administrativos.',
            contribution:
                'Desarrollé la plataforma completa en Laravel 9 + Livewire y su despliegue Docker Compose: gestión de carreras y periodos, carga y seguimiento de estudiantes, asignación de presidentes/vocales en tribunales, editor de rúbricas ponderadas, vista dedicada «Mis Tribunales» para docentes y renderizado de actas PDF oficiales mediante Gotenberg.',
            decision:
                'Delegué la conversión de actas HTML/DOCX a un servicio desacoplado de Gotenberg en Docker y empaqueté la aplicación como imagen reproducible, garantizando fidelidad tipográfica en documentos oficiales y despliegue sencillo.',
            outcome:
                'Centralizó el ciclo completo de evaluación de titulación desde la planificación hasta la emisión inmediata de actas estandarizadas con control de roles por perfil docente y administrativo.',
        },
    },
    {
        slug: 'automated-qa-metrics',
        title: 'AutomatedQAmetrics — Métricas ISO 25010 / 29110',
        description:
            'Plataforma web para registrar proyectos, automatizar el cálculo de indicadores de aseguramiento de calidad de software bajo estándares ISO/IEC 25010, ISO 29110 e ISO 9001 y visualizar su evolución histórica mediante dashboards interactivos.',
        imageUrl: '/projects/automated-qa-metrics/02-dashboard-cc-historial.webp',
        galleryUrls: [
            '/projects/automated-qa-metrics/01-proyectos.webp',
            '/projects/automated-qa-metrics/02-dashboard-cc-historial.webp',
            '/projects/automated-qa-metrics/03-dashboard-icp-iso29110.webp',
        ],
        repoUrl: 'https://github.com/CrisAcalo/AutomatedQAmetrics',
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-05-12T18:00:00.000Z',
        skills: ['Python', 'FastAPI', 'React.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
        caseStudy: {
            problem:
                'Evaluar el cumplimiento de normas de calidad de software (completitud funcional, densidad de defectos, cumplimiento de procesos ISO 29110) suele hacerse manualmente en plantillas estáticas que dificultan comparar iteraciones y auditar tendencias.',
            contribution:
                'Implementé el backend REST en FastAPI con persistencia en PostgreSQL y el frontend analítico en React + Recharts para gestionar proyectos, capturar mediciones periódicas y calcular automáticamente indicadores como Cumplimiento de Casos (CC) e Índice de Cumplimiento de Procesos (ICP).',
            decision:
                'Separé las fórmulas normativas en servicios puros versionables en Python y expuse series temporales tipadas para las gráficas comparativas, manteniendo trazabilidad de cada corte evaluado.',
            outcome:
                'Ofrece una interfaz clara para auditar la evolución de calidad entre entregas y respaldar informes académicos o de ingeniería de software bajo métricas estandarizadas.',
        },
    },
    {
        slug: 'quant-trading',
        title: 'QuantTrading — Bot Cuantitativo 24/7 y Auditoría Multi-LLM',
        description:
            'Laboratorio y motor de trading cuantitativo en ejecución continua (modo paper/simulado) con gestión determinista de riesgo (SL/TP y Near-TP Lock), reconciliación offline, seguimiento de patrimonio/ETFs y auditoría de decisiones asistida por múltiples LLMs.',
        imageUrl: '/projects/quant-trading/01-dashboard.webp',
        galleryUrls: [
            '/projects/quant-trading/01-dashboard.webp',
            '/projects/quant-trading/02-patrimonio.webp',
            '/projects/quant-trading/03-etf.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-05-05T18:00:00.000Z',
        skills: ['Python', 'FastAPI', 'React.js', 'TypeScript', 'SQLite', 'Tailwind CSS', 'Docker'],
        caseStudy: {
            problem:
                'Evaluar estrategias algorítmicas en criptoactivos y ETFs de forma continua exige disciplina estricta de riesgo, trazabilidad histórica de equity/drawdown y protección frente a señales impulsivas o desconexiones de mercado.',
            contribution:
                'Construí el motor 24/7 en FastAPI + CCXT y el panel en React 19 con gráficos TradingView Lightweight Charts: ejecución en modo paper aislado, reglas automáticas de Stop-Loss, Take-Profit y bloqueo Near-TP, módulo de seguimiento de patrimonio global, comparador de ETFs y bitácora auditable de decisiones.',
            decision:
                'Mantengo la ejecución de órdenes estrictamente determinista y gobernada por límites de riesgo en Python, relegando a los modelos LLM únicamente a auditoría contextual y post-mortem, con reconciliación tras reinicios.',
            outcome:
                'Opera de forma desatendida en servidor local ofreciendo observabilidad en tiempo real del rendimiento simulado, exposición por activo y disciplina de gestión de riesgo.',
        },
    },
    {
        slug: 'viralradar-viralcraft',
        title: 'ViralRadar + ViralCraft — Tendencias y Estudio de Video',
        description:
            'Ecosistema en dos aplicaciones desplegadas en servidor local: ViralRadar (descubrimiento diario en Go con puntuación IA y métricas multi-red) integrado con ViralCraft (estudio de producción de videos explicativos, shorts y carruseles con Remotion y FFmpeg).',
        imageUrl: '/projects/viralradar-viralcraft/01-viralradar-inicio.webp',
        galleryUrls: [
            '/projects/viralradar-viralcraft/01-viralradar-inicio.webp',
            '/projects/viralradar-viralcraft/02-viralradar-redes.webp',
            '/projects/viralradar-viralcraft/03-viralcraft-inicio.webp',
            '/projects/viralradar-viralcraft/04-viralcraft-explicativos.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-04-28T18:00:00.000Z',
        skills: ['Go', 'Python', 'FastAPI', 'Nuxt', 'TypeScript', 'FFmpeg', 'Docker'],
        caseStudy: {
            problem:
                'Investigar tendencias técnicas/creativas diariamente y convertirlas en piezas audiovisuales (explicativos, shorts y carruseles) requería saltar entre múltiples herramientas manuales con alto tiempo de investigación y edición.',
            contribution:
                'Desarrollé ambos servicios complementarios: ViralRadar en Go + Nuxt para recolectar señales diarias, puntuar potencial y consolidar métricas de redes; y ViralCraft en FastAPI + Remotion/FFmpeg para guionizar, previsualizar y renderizar videos explicativos y formatos cortos a partir de los hallazgos.',
            decision:
                'Desacoplé la ingesta y scoring de tendencias (Go, bajo consumo en ejecución diaria) del pipeline pesado de composición y renderizado audiovisual (Python/FFmpeg/Remotion), compartiendo contratos estructurados entre ambas apps.',
            outcome:
                'Reduce el flujo desde detección de tema hasta borrador audiovisual renderizable dentro de una infraestructura autohospedada continua.',
        },
    },
    {
        slug: 'procedural-studio',
        title: 'Procedural // Studio — Música Algorítmica y Visuales',
        description:
            'Estudio web 100% frontend y determinista (sin IA) para componer música algorítmica en 6 géneros, editar arreglos en piano roll y progresiones de acordes, mezclar síntesis Web Audio, generar visuales Canvas 2D/3D (Mandala Polar, Vórtice, Túnel) y exportar WAV/MIDI/video.',
        imageUrl: '/projects/procedural-studio/04-visuales.webp',
        galleryUrls: [
            '/projects/procedural-studio/01-crear.webp',
            '/projects/procedural-studio/02-arreglo.webp',
            '/projects/procedural-studio/03-sonido.webp',
            '/projects/procedural-studio/04-visuales.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-04-20T18:00:00.000Z',
        skills: ['Svelte', 'TypeScript', 'HTML', 'CSS'],
        caseStudy: {
            problem:
                'Crear bases instrumentales reproducibles y visuales reactivos al audio suele requerir DAWs pesados o modelos generativos opacos sin control exacto sobre escala, armonía, compases ni stems.',
            contribution:
                'Construí el motor de composición procedimental y la interfaz completa en Svelte 5: generador determinista por semilla y género, editor interactivo de arreglo/acordes, consola de diseño sonoro sobre Web Audio API, visualizador matemático en Canvas (Forma de Onda, Lissajous, Túnel 3D, Mandala Polar, Vórtice) y exportación local de WAV, MIDI, stems y video WebM/MP4.',
            decision:
                'Ejecuté toda la síntesis DSP, secuenciación y renderizado visual en el navegador sin servidor ni base de datos, garantizando latencia mínima, privacidad total y composiciones 100% reproducibles por parámetros.',
            outcome:
                'Permite generar, personalizar y exportar pistas completas con visuales sincronizados en segundos directamente desde el navegador.',
        },
    },
    {
        slug: 'verba',
        title: 'Verba — Transcripción Local-First y Lector con Mermaid',
        description:
            'Aplicación de escritorio local-first en Tauri v2 + Rust para grabar reuniones (micrófono y audio de sistema), transcribir offline con `whisper.cpp`, gestionar perfiles y vocabulario técnico, y revisar minutas en un lector Markdown con diagramas Mermaid.',
        imageUrl: '/projects/verba/03-lector-markdown-mermaid.webp',
        galleryUrls: [
            '/projects/verba/01-grabadora.webp',
            '/projects/verba/02-reuniones.webp',
            '/projects/verba/03-lector-markdown-mermaid.webp',
            '/projects/verba/04-perfiles-y-vocabulario.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-04-12T18:00:00.000Z',
        skills: ['Rust', 'Tauri', 'Vue', 'TypeScript', 'SQLite', 'Tailwind CSS'],
        caseStudy: {
            problem:
                'Los servicios cloud de grabación y transcripción de reuniones suben audio confidencial a terceros y suelen deformar acrónimos técnicos, nombres de servicios y decisiones de arquitectura.',
            contribution:
                'Diseñé la app de escritorio con backend Rust (Tauri v2) y frontend Vue 3: captura de audio dual, transcripción local con `whisper.cpp` y marcas `[MM:SS]`, base SQLite de reuniones, perfiles con glosario de vocabulario personalizado y lector integrado de minutas Markdown con renderizado nativo de diagramas Mermaid.',
            decision:
                'Implementé una arquitectura de puertos/adaptadores que separa el runtime nativo Tauri/Rust de un adaptador web en memoria, facilitando pruebas UI aisladas y manteniendo el 100% del audio y transcripciones en disco local.',
            outcome:
                'Agiliza la documentación técnica de sesiones de ingeniería sin filtrar audio a la nube y con precisión superior en terminología propia de cada proyecto.',
        },
    },
    {
        slug: 'mori',
        title: 'Mori — App Móvil para Parejas con Bosque y Widgets',
        description:
            'Aplicación móvil multiplataforma en Kotlin (KMP) para parejas con bosque compartido de progreso diario, habitación interactiva «Nosotros», latidos y estados de ánimo, cápsulas del tiempo con voz, pixel art y widgets nativos Android Glance.',
        imageUrl: '/projects/mori/01-nosotros-y-bosque.webp',
        galleryUrls: [
            '/projects/mori/01-nosotros-y-bosque.webp',
            '/projects/mori/02-latidos-y-animos.webp',
            '/projects/mori/03-capsulas-del-tiempo.webp',
            '/projects/mori/04-modulos-y-widgets.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-04-04T18:00:00.000Z',
        skills: ['Kotlin', 'Jetpack Compose', 'Android', 'Supabase', 'Cloudflare R2', 'PostgreSQL'],
        caseStudy: {
            problem:
                'Construir una experiencia íntima y diaria para parejas exige baja fricción en el uso cotidiano, estética cuidada en modo día/noche, sincronización confiable de medios y presencia ligera en la pantalla de inicio del teléfono.',
            contribution:
                'Diseñé y desarrollé la arquitectura KMP + Jetpack Compose, los widgets nativos con Jetpack Glance, la lógica compartida de rachas y crecimiento del bosque, el sistema de latidos/ánimos en tiempo real, las cápsulas del tiempo desbloqueables por fecha y el backend sobre Supabase (Auth/Postgres/Realtime) y Cloudflare R2 para almacenamiento de medios.',
            decision:
                'Combiné Supabase con políticas RLS estrictas por pareja junto a Cloudflare R2 con URLs firmadas para notas de voz e imágenes, reduciendo costos de transferencia y protegiendo la privacidad de cada vínculo.',
            outcome:
                'Aplicación funcional en uso diario con interfaz fluida, soporte dual claro/oscuro, widgets interactivos en escritorio Android y sincronización resiliente.',
        },
    },
    {
        slug: 'menta',
        title: 'Menta — Finanzas Personales 100% Offline para Android',
        description:
            'Aplicación Android nativa en Kotlin + Jetpack Compose orientada a privacidad absoluta: cero cuentas ni servidores, resumen visual en «La cinta», control de cuentas y presupuestos, gastos recurrentes programados y respaldo/restauración JSON y CSV.',
        imageUrl: '/projects/menta/01-resumen-cinta.webp',
        galleryUrls: [
            '/projects/menta/01-resumen-cinta.webp',
            '/projects/menta/02-movimientos.webp',
            '/projects/menta/03-programados.webp',
            '/projects/menta/04-anotar-movimiento.webp',
        ],
        repoUrl: null,
        liveUrl: null,
        isPublished: true,
        isFeatured: false,
        createdAt: '2026-03-28T18:00:00.000Z',
        skills: ['Kotlin', 'Jetpack Compose', 'Android', 'SQLite'],
        caseStudy: {
            problem:
                'La mayoría de apps de finanzas personales exigen suscripciones, cuentas en la nube o conexión bancaria invasiva, y hacen lento registrar un gasto cotidiano en pocos segundos.',
            contribution:
                'Construí la app Android completa en Kotlin y Jetpack Compose con almacenamiento local SQLite/Room: vista principal «La cinta» de flujo mensual, gestión de múltiples cuentas y presupuestos por categoría, motor de movimientos programados/recurrentes, captura rápida con teclado numérico propio y exportación/importación íntegra en JSON y CSV.',
            decision:
                'Diseñé el producto con arquitectura 100% offline-first sin permisos de red ni telemetría, priorizando velocidad de registro en 2 toques y portabilidad total de los datos mediante respaldos legibles.',
            outcome:
                'Herramienta personal rápida, predecible y verificada con suites de QA en dispositivo Android, con control completo del usuario sobre su historial financiero.',
        },
    },
];

type Options = { apply: boolean; publishNew: boolean; removeDemo: boolean };

export function validateCatalog() {
    const publicDir = path.resolve(__dirname, '../../frontend/public');
    const slugs = new Set<string>();
    let images = 0;
    for (const seed of PORTFOLIO_PROJECTS) {
        if (!/^[a-z0-9-]+$/.test(seed.slug) || slugs.has(seed.slug)) {
            throw new Error(`Identificador de carga inválido o duplicado: ${seed.slug}`);
        }
        slugs.add(seed.slug);
        createProjectSchema.parse({ body: seed });
        for (const url of [seed.imageUrl, ...seed.galleryUrls]) {
            if (!url.startsWith(`/projects/${seed.slug}/`) || !fs.existsSync(path.join(publicDir, url))) {
                throw new Error(`Captura ausente o fuera de su carpeta: ${url}`);
            }
        }
        images += seed.galleryUrls.length;
    }
    return { projects: slugs.size, images };
}

async function planPopulation(tx: Prisma.TransactionClient, options: Options) {
    const imports = await tx.portfolioProjectImport.findMany();
    const bySlug = new Map(imports.map(row => [row.slug, row.projectId]));
    const claimed = new Set(imports.map(row => row.projectId));
    const projects = await tx.project.findMany({
        orderBy: { id: 'asc' },
        select: {
            id: true, title: true, createdAt: true, deletedAt: true, repoUrl: true,
            imageUrl: true, galleryUrls: true, hiddenGalleryUrls: true, status: true, isFeatured: true,
        },
    });
    let hasPrimary = projects.some(row => row.isFeatured || row.status === 'PRIMARY');
    const create: { seed: PortfolioProjectSeed; status: ProjectStatus }[] = [];
    const link: { slug: string; projectId: string }[] = [];
    const keep: string[] = [];
    const removed: string[] = [];

    for (const seed of PORTFOLIO_PROJECTS) {
        const known = bySlug.get(seed.slug);
        if (known !== undefined) {
            (known === null ? removed : keep).push(seed.slug);
            continue;
        }

        // Previous imports used the catalog timestamp and local image directory.
        // Never guess between candidates, including records in the trash.
        const prefix = `/projects/${seed.slug}/`;
        const matches = projects.filter(row =>
            row.title === seed.title || row.createdAt.getTime() === Date.parse(seed.createdAt) ||
            (seed.repoUrl && row.repoUrl === seed.repoUrl) || row.imageUrl?.startsWith(prefix) ||
            [...row.galleryUrls, ...row.hiddenGalleryUrls].some(url => url.startsWith(prefix))
        );
        if (matches.length > 1 || (matches.length === 1 && claimed.has(matches[0].id))) {
            throw new Error(`Coincidencia ambigua para ${seed.slug}. Revisa los proyectos ${matches.map(p => p.id).join(', ')}.`);
        }
        if (matches.length) {
            claimed.add(matches[0].id);
            link.push({ slug: seed.slug, projectId: matches[0].id });
            continue;
        }
        let status: ProjectStatus = 'DRAFT';
        if (options.publishNew && seed.isPublished) {
            status = seed.isFeatured && !hasPrimary ? 'PRIMARY' : 'FEATURED';
            if (status === 'PRIMARY') hasPrimary = true;
        }
        create.push({ seed, status });
    }

    const demos = options.removeDemo ? projects.filter(row =>
        !claimed.has(row.id) && !row.deletedAt && row.title.startsWith('Demo ·')
    ).map(row => row.id) : [];

    // Only missing projects need skills. Never restore or publish an existing skill.
    const required = new Map<string, string>();
    for (const { seed } of create) {
        for (const name of seed.skills) required.set(normalizeSkillName(name), name);
    }
    const existing = await tx.skill.findMany({
        where: { normalizedName: { in: [...required.keys()] } },
        orderBy: { normalizedName: 'asc' },
        select: { id: true, normalizedName: true, deletedAt: true, isPublic: true },
    });
    const skillIds = new Map<string, string>();
    const archived: string[] = [];
    const hidden: string[] = [];
    for (const skill of existing) {
        required.delete(skill.normalizedName);
        if (skill.deletedAt) {
            archived.push(skill.normalizedName);
            continue;
        }
        if (!skill.isPublic) hidden.push(skill.normalizedName);
        skillIds.set(skill.normalizedName, skill.id);
    }
    const skills = [...required].map(([normalizedName, name]) => ({
        name, normalizedName, isPublic: options.publishNew,
    }));
    return { create, link, keep, removed, demos, skills, skillIds, archived, hidden };
}

type Plan = Awaited<ReturnType<typeof planPopulation>>;

async function applyPlan(tx: Prisma.TransactionClient, plan: Plan) {
    if (plan.skills.length) {
        const added = await tx.skill.createManyAndReturn({
            data: plan.skills, select: { id: true, normalizedName: true },
        });
        for (const row of added) plan.skillIds.set(row.normalizedName, row.id);
    }
    if (plan.link.length) await tx.portfolioProjectImport.createMany({ data: plan.link });
    if (plan.demos.length) {
        await tx.project.updateMany({
            where: { id: { in: plan.demos } },
            data: { deletedAt: new Date(), status: 'DRAFT', isFeatured: false, isPublished: false },
        });
    }
    for (const { seed, status } of plan.create) {
        const ids = new Set(seed.skills.map(name => plan.skillIds.get(normalizeSkillName(name))));
        await tx.project.create({
            data: {
                title: seed.title, description: seed.description, imageUrl: seed.imageUrl,
                galleryUrls: seed.galleryUrls, repoUrl: seed.repoUrl, liveUrl: seed.liveUrl,
                status, isPublished: status !== 'DRAFT', isFeatured: status === 'PRIMARY',
                caseStudy: seed.caseStudy, createdAt: new Date(seed.createdAt),
                portfolioImport: { create: { slug: seed.slug } },
                skills: { create: [...ids].filter(id => id !== undefined).map(skillId => ({ skillId })) },
            },
        });
    }
}

export async function populatePortfolio(prisma: PrismaClient, options: Options) {
    return prisma.$transaction(async tx => {
        const plan = await planPopulation(tx, options);
        if (options.apply) await applyPlan(tx, plan);
        return {
            create: plan.create.map(({ seed, status }) => ({ slug: seed.slug, status })),
            link: plan.link, keep: plan.keep, removed: plan.removed, archiveDemos: plan.demos,
            createSkills: plan.skills, skipArchivedSkills: plan.archived, keepHiddenSkills: plan.hidden,
        };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 10_000, timeout: 30_000 });
}

async function main() {
    const args = new Set(process.argv.slice(2));
    for (const arg of args) {
        if (!['--apply', '--publish-new', '--remove-demo', '--validate-only', '--dry-run'].includes(arg)) {
            throw new Error(`Opción desconocida: ${arg}`);
        }
    }
    const apply = args.has('--apply');
    const removeDemo = args.has('--remove-demo');
    const publishNew = args.has('--publish-new');
    if ((apply && args.has('--dry-run')) || (args.has('--validate-only') && args.size > 1)) {
        throw new Error('Opciones incompatibles. Usa --validate-only, --dry-run o --apply por separado.');
    }
    const catalog = validateCatalog();
    console.log(`Validados ${catalog.projects} proyectos y ${catalog.images} capturas.`);
    if (args.has('--validate-only')) return;
    if (!process.env.DATABASE_URL) {
        if (!args.size) return console.log('Sin DATABASE_URL. Solo se validó el catálogo local.');
        throw new Error('Configura DATABASE_URL para calcular los cambios.');
    }
    const database = new URL(process.env.DATABASE_URL);
    if (removeDemo && (process.env.NODE_ENV === 'production' ||
        !['localhost', '127.0.0.1', '[::1]'].includes(database.hostname))) {
        throw new Error('--remove-demo solo está disponible en desarrollo local.');
    }

    console.log(`Destino: ${database.host} | ${apply ? 'APPLY' : 'DRY-RUN'}`);
    const prisma = new PrismaClient();
    try {
        const summary = await populatePortfolio(prisma, { apply, publishNew, removeDemo });
        console.log(JSON.stringify(summary, null, 2));
        console.log(`${apply ? 'POPULATE_OK' : 'DRY_RUN'} | crear=${summary.create.length} vincular=${summary.link.length} conservar=${summary.keep.length} eliminados=${summary.removed.length} archivarDemos=${summary.archiveDemos.length}`);
    } finally {
        await prisma.$disconnect();
    }
}

if (require.main === module) {
    main().catch(error => {
        console.error('POPULATE_ERROR:', error instanceof Prisma.PrismaClientKnownRequestError
            ? `Error de base de datos ${error.code}. Revisa las migraciones y vuelve a calcular el plan.`
            : error instanceof Prisma.PrismaClientInitializationError
                ? 'No se pudo conectar a la base de datos.'
                : error.message);
        process.exitCode = 1;
    });
}
