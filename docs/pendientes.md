# Pendientes de CrisV2

El [informe del 1 de enero de 2027](revision-2027-01-01.md) contiene las mediciones, las reproducciones y las referencias al código original. Esta lista recoge el estado actual. Una casilla marcada indica que el cambio se verificó en desarrollo. Las verificaciones de producción se registran por separado.

## Seguimiento de la revisión

### 1. Integridad de datos y seguridad

- [x] **01. Guardar tecnologías y vínculos en una sola transacción.** Validar las listas, conservar los grupos omitidos, permitir vaciarlos explícitamente y revertir la escritura completa ante una referencia inválida. Ver [contrato y pruebas](#guardado-de-tecnologías).
- [x] **02. Proteger la carga de proyectos.** Registrar claves estables, previsualizar cambios, crear solo faltantes y confirmar las escrituras juntas. Se verificaron renombrados, ediciones, visibilidad, papelera y bajas definitivas. Ver [carga de proyectos](#carga-de-proyectos).
- [x] **03. Preservar la trayectoria importada.** Se revisan y confirman filas concretas. Se conservan ediciones y bajas. Se verificaron las tres secciones con el proveedor real. Las pruebas simulan también múltiples páginas y el agotamiento de cuota. Ver [alcance y comprobación con el proveedor](#importación-de-linkedin).
- [x] **04. Recuperar el CI.** Se separaron las auditorías, se incorporó ESLint y se comprobó el flujo con instalación limpia en Node.js 22. Ver [integración continua](#integración-continua).
- [ ] **05. Verificar controles de producción.** Se ensayaron la restauración y los escenarios de Turnstile con claves ausentes. Ver [resultados y verificaciones pendientes](#controles-de-producción).

### 2. API, panel y operación

- [x] **06. Validar periodos de experiencia y educación.** Se valida el estado final bajo bloqueo y se aplican restricciones en PostgreSQL. Se probaron los cambios de una sola fecha, los extremos iguales y el fin abierto.
- [x] **07. Sincronizar las cachés del panel.** Al editar, publicar o mover a la papelera se actualizan las consultas activas y se descartan las listas inactivas afectadas. Ver la [prueba de React Query](../frontend/tests/portfolio-cache.mjs). El recorrido visual completo queda en el punto 21.
- [x] **08. Evitar envíos de contacto duplicados.** Los reintentos del formulario recuperan el mismo mensaje y solo la primera solicitud puede generar un aviso. Ver [alcance y pruebas](#reintentos-de-contacto).
- [x] **09. Reducir los datos de la bandeja.** El resumen pide cuatro encabezados y los recuentos. La bandeja y la papelera permiten buscar, filtrar sin leer y paginar. Ver [lectura y retención de mensajes](#lectura-y-retención-de-mensajes).
- [x] **10. Alinear los límites del editor de proyectos.** El formulario mide el JSON en UTF-8 y bloquea los envíos superiores a 16 KiB. Cada imagen se envía una sola vez. Ver [tamaño del editor de proyectos](#tamaño-del-editor-de-proyectos).
- [ ] **11. Mantener la portada disponible.** Acotar consultas, decidir qué secciones admiten fallos parciales y probar el build inicial y la revalidación sin perder contenido válido.
- [ ] **12. Comprobar disponibilidad y caché.** Separar proceso activo de base disponible, devolver 503 cuando corresponda y verificar `no-store` en errores y respuestas 429.
- [ ] **13. Mejorar la operación.** Centralizar registros con retención definida, alertar por fallos de acceso, cuotas y revalidación, y ensayar restauraciones periódicas de Neon.
- [ ] **14. Revisar cabeceras.** Medir compatibilidad con Next.js, tema, Turnstile y caché antes de endurecer la CSP de scripts. Comprobar las cabeceras efectivas en Netlify.

### 3. Rendimiento y experiencia del portafolio

- [ ] **15. Diferenciar portada y catálogo.** Probar un principal y tres destacados entre los 14 proyectos. Comparar LCP, interacción y fluidez en móvil, incluido el coste de los efectos de fondo. Conservar la galería de 86 capturas.
- [ ] **16. Aclarar la selección editorial.** Resolver el caso sin destacados y reflejarlo en el panel. Comprobar que los enlaces del catálogo llevan a secciones existentes con datos parciales.
- [ ] **17. Mejorar la accesibilidad.** Completar la navegación de miniaturas, foco y semántica. Añadir controles para reordenar sin arrastrar. Verificar teclado y pantalla táctil.
- [ ] **18. Aclarar la privacidad de las capturas.** Indicar que ocultar cambia la presentación. Retirar del directorio público cualquier archivo que requiera control de acceso y comprobarlo por URL directa.
- [ ] **19. Facilitar el descubrimiento de proyectos.** Generar sitemap de fichas publicadas, comprobar la retirada de bajas y las vistas previas sociales. Mostrar el enlace al caso de estudio en la cuadrícula cuando corresponda y recomendar otro proyecto al final de la ficha.
- [x] **23. Respetar las descripciones con guiones.** Se conserva el texto y se muestran listas semánticas. El resumen mantiene completa la primera viñeta. Ver [criterios de diseño](trayectoria-y-proyectos.md#regla-de-diseño-para-las-descripciones).
- [x] **24. Conectar experiencias y proyectos.** Se implementaron el editor, los enlaces de ida y vuelta y las [seis asociaciones](trayectoria-y-proyectos.md#qué-mostrar). Las notas diferencian cada etapa.

### 4. Mantenimiento y cobertura

- [ ] **20. Unificar lógica compartida.** Extraer el comportamiento común de las galerías, centralizar la conversión de estados de proyecto y actualizar los datos de ejemplo que solo usan indicadores anteriores.
- [ ] **21. Automatizar recorridos de navegador en CI.** Incluir publicación, ocultación, restauración, edición de vínculos, navegación por teclado y contacto con proveedores simulados.
- [ ] **22. Actualizar guías.** Revisar la dependencia de Zustand y su mención en el frontend. Ya se corrigieron el inventario de migraciones del backend, el recuento de capturas y el tiempo límite del cliente.

## Verificación de producción del 1 de enero de 2027

**Contacto.** Se ensayó la migración en una rama temporal de Neon y se creó el respaldo `crisv2-before-contact-20270102`, que vence el 4 de enero a las 23:00 de Ecuador continental. Se aplicó la migración 16 en producción y se compararon los tres mensajes completos antes y después. No hubo cambios en ellos ni diferencias con el esquema de Prisma. Render devolvió HTTP 200 con la revisión `c1786d2b88d6`. Las pruebas de envío se hicieron en local con proveedores simulados.

**Trayectoria.** Tras probar las dos migraciones en una copia temporal, se aplicaron en producción. El historial de Neon quedó en 15 migraciones. Las seis asociaciones se guardaron en una transacción, verificando que el contenido original de los proyectos y las experiencias y los recuentos de tecnologías vinculadas se mantuvieran intactos.

**Importaciones.**

Tras ensayar en una rama temporal de Neon y crear un respaldo, se aplicaron las dos migraciones de seguimiento de importaciones. El historial de producción quedó al día con 13 migraciones. Se vincularon los 14 proyectos originales. La comparación de proyectos y relaciones antes y después de vincular no mostró cambios. Una segunda vista previa conservó los 14. No se ejecutó el seed ni se importaron datos de LinkedIn.

Se verificó la revisión `9c4eb5955d08` en Render antes de publicar el panel. La API respondió correctamente y devolvió 11 proyectos públicos, todos con tecnologías asociadas.

## Tamaño del editor de proyectos

El contador usa la misma preparación del JSON que el guardado. Incluye los campos de texto, URL, tecnologías y caracteres escapados. Al pasar de 16.384 bytes se muestra el exceso y se desactiva el guardado. Los campos se conservan y se puede seguir editando o cancelar.

La galería envía la visibilidad junto a cada imagen y referencia la portada por su posición en el mismo envío. Se admite también una portada externa a la galería. La API conserva el formato anterior de escritura y las respuestas actuales. No se requiere migración. Ver el [contrato de imágenes](../backend/README.md#imágenes-y-tamaño-de-los-proyectos).

Las pruebas del [formulario](../frontend/tests/project-payload.mjs), [gateway](../frontend/tests/security-gateway.cjs) y [API](../backend/tests/security.api.cjs) usan cuerpos de 16.383, 16.384 y 16.385 bytes. Se aceptan los dos primeros y se rechaza el tercero sin modificar el proyecto. Se comprobó también que un caso de 30 URL largas, 29 capturas ocultas y cuatro textos de 1.496 caracteres cabe en el límite con el formato nuevo.

**Prueba local del 2 de enero de 2027.** En Chrome se comprobó el bloqueo al crear y editar con 16.385 bytes, con «Cancelar» disponible. El tamaño real del alta fue de 16.384 bytes y el de la edición de 16.383. El diálogo no tuvo desbordamiento horizontal a 375 px. Las escrituras se hicieron exclusivamente en PostgreSQL local con datos de prueba.

## Lectura y retención de mensajes

- **Vista general.** Se consultan cuatro encabezados recientes y los totales de la bandeja. En una prueba local con 100 mensajes sintéticos de 500 caracteres, 50 sin leer, el resumen ocupó 1.024 bytes de JSON sin comprimir. La respuesta anterior con todos los mensajes ocupaba 78.369 bytes. Es una medición de la carga útil, no de la latencia de producción.
- **Bandeja y papelera.** Cada página contiene hasta diez encabezados. La búsqueda se aplica a todos los registros de la carpeta, incluidos los cuerpos, y admite términos sin tilde. El servidor devuelve solo los encabezados coincidentes. La selección de un mensaje se mantiene al marcarlo como leído aunque deje de cumplir el filtro.
- **Lectura.** El panel obtiene el cuerpo al abrir el mensaje. Si falla la carga, se puede reintentar sin marcarlo como leído. La consulta del detalle se descarta de la caché de React Query al cerrar el diálogo.
- **Retención manual.** Los mensajes permanecen en la bandeja o en la papelera hasta que el administrador decida moverlos, restaurarlos o eliminarlos. No hay purga por antigüedad. El borrado definitivo exige confirmación en el panel y que el mensaje siga en la papelera al ejecutar la operación. Los respaldos siguen su propio ciclo de conservación.
- **Verificación.** Las [pruebas de API](../backend/tests/security.api.cjs) cubren permisos, encabezados sin cuerpo, orden estable, búsqueda, paginación, lectura y eliminación tras restaurar. Las [pruebas del gateway](../frontend/tests/security-gateway.cjs) comprueban los parámetros y el acceso administrativo. Ver el [contrato de la bandeja](../backend/README.md#bandeja-y-papelera-de-contacto).

## Reintentos de contacto

- El formulario conserva en la pestaña el UUID pendiente y una huella de los cuatro campos normalizados. No guarda el texto ni el correo en el almacenamiento de sesión. Tras un error de red o una espera de 15 segundos, reenviar los mismos datos reutiliza la clave incluso después de recargar. Si se bloquea el almacenamiento, solo funciona mientras el formulario sigue abierto. Al confirmar el envío se descarta la clave y se permite un nuevo mensaje idéntico.
- La [API](../backend/README.md#avisos-de-contacto-con-resend) exige una verificación nueva y mantiene los límites por IP. El mensaje y la clave se guardan juntos. Un reintento devuelve el mismo identificador aunque el aviso esté pendiente o haya fallado. Un conflicto de contenido devuelve `409`. La protección se conserva en la papelera y termina con la eliminación definitiva. Clientes antiguos sin clave crean mensajes independientes.
- Se probaron [solicitudes simultáneas y pérdida de respuesta](../backend/tests/security.api.cjs) y [recarga, edición y almacenamiento bloqueado](../frontend/tests/contact-submission.mjs). Además se cortó una conexión HTTP local mientras el proveedor simulado estaba en espera. Tras dos reintentos hubo un mensaje, un solo intento de aviso y el mismo identificador en ambas respuestas.

## Importación de LinkedIn

La [guía del backend](../backend/README.md#importación-de-linkedin) detalla las opciones y el contrato. La vista previa muestra las filas descartadas, las vinculaciones sugeridas y la cuota restante si el proveedor la informa. Una nueva consulta reemplaza la vista previa anterior de la sesión. Al confirmar se usan los datos ya consultados.

- Las [pruebas de LinkedIn](../backend/tests/linkedin.integration.cjs) verifican las tres secciones con PostgreSQL, un proveedor simulado y sesiones independientes. Cubren duplicados, fechas inválidas, vinculación con registros archivados, identificadores estables, bajas definitivas, cambios de perfil, expiración y reversión de importaciones simultáneas.

### Verificación en vivo · 1 de enero de 2027 (Ecuador)

Se ejecutó el caso de uso de vista previa desde el entorno local con la clave local de RapidAPI y el URN guardado en producción. Antes de consultar se creó y verificó una rama de respaldo de Neon, sin cómputo, porque el cupo de instantáneas estaba ocupado. El respaldo contiene el estado posterior a las dos migraciones. No se confirmó la importación. No se inició sesión en el panel de producción ni se comprobó la clave instalada en Render.

| Sección y documentación de SaleLeads | Registros importados en la base | Filas válidas recibidas | Coincidencias sugeridas |
| --- | ---: | ---: | ---: |
| [Experiencia](https://docs.saleleads.ai/api-reference/user-additional-data/get-user-experiences) | 6 | 4 | 2 |
| [Educación](https://docs.saleleads.ai/api-reference/user-additional-data/get-user-education) | 1 | 1 | 1 |
| [Certificados](https://docs.saleleads.ai/api-reference/user-additional-data/get-user-lisences-and-certifications) | 2 | 2 | 2 |

Las tres respuestas correctas llegaron en una página por sección, con `has_more=false`, totales coherentes y fechas de mes y año. No se descartó ninguna fila. Hubo cinco intentos, incluidos un tiempo de espera agotado y un HTTP 500 al consultar experiencia. Las [cabeceras de RapidAPI](https://docs.rapidapi.com/docs/response-headers) indicaron un saldo final de 47 de 50 solicitudes. Se mantiene el límite global de 45 segundos y se amplió el margen por página a 30 segundos, sin reintentos automáticos.

Según el [esquema del proveedor](https://docs.saleleads.ai/api-reference/openapi.json), el ID de educación identifica a la institución. Se corrigió la clave para distinguir varios estudios en un mismo centro. La prueba de regresión incluye dos títulos con el mismo centro y mes de inicio.

**Próxima revisión editorial.** Compara las dos experiencias sin coincidencia con las ya guardadas antes de decidir si vincularlas. Si hay dudas, omítelas. La diferencia de recuentos por sí sola no demuestra que falten registros ni que sobren.

## Integración continua

El [workflow](../.github/workflows/security.yml) ejecuta una auditoría por proyecto y el trabajo de compilación y pruebas de forma independiente. Se actualizaron `js-yaml` en ambos proyectos y `@isaacs/nonrecursive-glob-match` en el backend. La excepción de ESLint para `require` se limita a pruebas CommonJS.

En una instalación limpia con Node.js 22.24.0 se verificaron TypeScript, ESLint, los builds y 42 pruebas locales. Pasaron 22 de API, 8 de seguridad, 6 de carga de proyectos, 5 de LinkedIn y 1 del gateway. El escenario de reversión de LinkedIn se trasladó de la suite de API a la de importación. Las dos auditorías pasaron el umbral alto. Quedan dos avisos de menor gravedad en el backend que conviene revisar en la próxima actualización de dependencias.

## Carga de proyectos

**Verificación local del 1 de enero de 2027.** Se aplicaron las 12 migraciones desde cero y se ensayó la actualización sobre una base con los 14 proyectos de la carga anterior. La primera ejecución vinculó los 14 sin crear proyectos. La segunda los conservó sin cambios. Pasaron las seis [pruebas de carga](../backend/tests/population.integration.cjs), las 23 de integración de la API y las ocho de seguridad.

**En instalaciones nuevas.** Aplicar `20270101000000_track_portfolio_imports`, regenerar Prisma Client y revisar la [vista previa de la carga](plan-poblacion-proyectos.md#3-carga-segura-de-proyectos). Por defecto, los nuevos proyectos se crean en borrador y las tecnologías nuevas quedan ocultas. Las publicaciones y restauraciones de registros existentes se gestionan en el panel.

## Guardado de tecnologías

**Verificación local del 1 de enero de 2027.** Pasaron 23 pruebas de integración (cinco nuevas), ocho de seguridad y una del gateway. También pasaron la compilación del backend, el build de producción del frontend y ESLint sobre los archivos modificados del frontend. La prueba del gateway cubre la sesión. El recorrido visual del formulario queda en el punto 21.

El panel envía una petición por guardado. Primero se debe desplegar el backend que admite los vínculos en `POST /api/skills` y `PATCH /api/skills/:id`. La versión anterior descartaba esos campos. Se conserva `PATCH /api/skills/:id/relations` para clientes que envían únicamente vínculos. No hace falta migrar la base de datos.

- `projectIds`, `experienceIds` y `educationIds` son listas de UUID. Omitir una lista conserva el grupo. Enviar `[]` lo vacía. Los identificadores repetidos cuentan una vez.
- La ruta exclusiva de relaciones exige al menos un grupo y rechaza campos ajenos. Un formato inválido da 400. Una tecnología inexistente o en la papelera da 404.
- Una referencia nueva a un registro eliminado o archivado devuelve 409 con `SKILL_RELATION_CONFLICT`. Se conservan los vínculos ya existentes con registros archivados si siguen seleccionados. Un fallo revierte también los campos de la tecnología.
- Las [pruebas de integración](../backend/tests/api.integration.cjs) cubren reversiones, altas, ediciones parciales, vaciado, duplicados, papelera y validación. Para repetirlas, usar exclusivamente una base PostgreSQL local aislada con las migraciones aplicadas, `CONFIRM_LOCAL_DB_TESTS=yes` y `npm run test:integration --prefix backend`.

## Seguridad implementada

| Área | Control |
| --- | --- |
| Dependencias y CI | El workflow `security.yml` audita ambos proyectos, prueba la API con PostgreSQL aislado y verifica el flujo de sesión del gateway en un build de producción. |
| Sesión | El dashboard usa un gateway Next.js del mismo origen. Guarda la sesión en una cookie `HttpOnly` y `SameSite=Strict`, con `Secure` en producción. PostgreSQL guarda la huella del token opaco, registra el vencimiento y permite revocarlo al cerrar sesión o cambiar la cuenta. |
| Login | Límite por IP y cuenta, segundo factor TOTP opcional por administrador, y errores que omiten credenciales. Los JWT anteriores dejan de autenticar. |
| Peticiones privadas | El gateway permite las operaciones del dashboard y verifica origen y cabecera propia para escrituras. Las respuestas privadas llevan `no-store`. El formulario público usa un cliente aparte. |
| Visibilidad | Experiencia y Educación excluyen las tecnologías ocultas o eliminadas en sus respuestas públicas. Las escrituras del dashboard invalidan los datos públicos y las rutas afectadas de Next.js. |
| Exposición de la API | CORS con orígenes explícitos, documentación de la API restringida en producción, cabeceras defensivas y registros estructurados de accesos y escrituras administrativas. |
| Integraciones | Los avisos de contacto tienen un presupuesto diario persistido; el mensaje se guarda aunque no salga el aviso. La importación de LinkedIn requiere una vista previa y confirmación explícita. |
| Anti-DDoS y anti-bots | Límites escalonados por IP (`120/min` global en `/api`, `60/15m` escrituras, `3/5m` ráfaga y `5/h` en contacto), honeypot silencioso, Cloudflare Turnstile (`action: contact` + `siteverify` fail-closed), caché pública `GET` (`60s` + `SWR 300s`), timeout en cliente (`15s`) y timeouts HTTP anti-Slowloris en Node. |

## Controles de producción

Comprobaciones del 1 de enero de 2027, hora de Ecuador. El punto 05 sigue abierto.

- **Respaldo.** Se restauró la instantánea anterior a las dos migraciones de importación en una rama temporal de Neon. Se comprobó su identidad con una transacción de solo lectura. Coincidieron las 11 migraciones de ese momento, los 14 proyectos, las 72 tecnologías y los recuentos de trayectoria. La rama de ensayo vence el 2 de enero a las 22:10 de Ecuador. Producción sigue en su rama original. Se conserva el respaldo posterior, creado antes de la consulta de LinkedIn.
- **Lecturas públicas.** La portada carga el formulario y el widget de Turnstile. La API acepta el origen de Netlify en la consulta previa de contacto. La documentación de la API devuelve 404. Sin sesión, configuración y sesión del gateway devuelven 401 con `no-store`. Esto no verifica la clave privada ni la entrega de avisos.
- **Ensayo local con PostgreSQL aislado.** Se reprodujo la aceptación sin secreto en modo producción y se corrigió. Las [pruebas de API](../backend/tests/security.api.cjs) comprueban que sin secreto la solicitud recibe 503 sin escritura ni llamadas externas y que con secreto y sin token recibe 403. Las [pruebas del frontend](../frontend/tests/security-gateway.cjs) pasaron en dos builds. Con clave pública de prueba aparece el widget y sin ella se conservan los canales directos y se oculta el formulario. Se usaron proveedores simulados.
- **Por verificar en las cuentas reales.** Rotación de credenciales, estado de MFA y acceso de recuperación, sesión autenticada y revocación en el dominio público, configuración efectiva de Turnstile y entrega de un mensaje a un destinatario controlado. También queda pendiente el ensayo de despublicación y restauración. No se cambiaron credenciales, permisos ni visibilidad de contenidos en estas pruebas.

## Antes de publicar

1. **Rotar credenciales expuestas.** Revocar los valores que todavía estén vigentes de una prueba anterior, en particular la contraseña de aplicación de Gmail y el token de RapidAPI. Si se reutilizaron contraseñas de base de datos o de administrador en otro ambiente, rotarlas allí también. Guardar las nuevas credenciales en los paneles de los servicios o en archivos locales ignorados.
2. **Preparar Neon.** Verificar la rama y el historial, probar la restauración del respaldo y [aplicar las migraciones según la guía](../backend/README.md#despliegue-render--neon--netlify). Usar roles separados para migraciones y ejecución si resulta viable en el proyecto Neon. Probar primero en una rama aislada.
3. **Coordinar Render y Netlify.** Configurar `NEXT_PUBLIC_API_URL` con la API pública de Render. `PORTFOLIO_API_URL` puede indicar la misma dirección en el servidor de Netlify. Configurar `ALLOWED_ORIGINS` para los dominios reales del formulario. El dashboard usa `NEXT_PUBLIC_SITE_URL` como origen para las escrituras. Si se administra desde un alias o desde una vista previa, configurar `ADMIN_SITE_ORIGIN` con el origen HTTPS exacto de ese despliegue. Publicar el backend después de las migraciones y el frontend después del backend en la misma ventana: se pedirá iniciar sesión de nuevo.
4. **Comprobar la sesión en el dominio público.** Probar inicio y cierre de sesión, refresco del dashboard y acceso a rutas protegidas después del cierre. Verificar que la cookie tenga `Secure`, `HttpOnly`, `SameSite=Strict` y `Path=/`. El gateway descarta las cabeceras de IP que envía el navegador. Render puede contabilizar el límite de inicios de sesión por IP sobre la IP de salida de Netlify. El límite por cuenta sigue siendo aplicable. Verificar `TRUST_PROXY_HOPS` con la ruta real de tráfico antes de modificarlo.
5. **Activar MFA.** En Render, configurar `ADMIN_MFA_SECRETS` como mapa JSON privado de correo a secreto TOTP en Base32. Registrar cada secreto directamente en la aplicación de autenticación. Con `ADMIN_MFA_REQUIRED=false`, probar un acceso con el código de cada cuenta administrativa configurada. Después activar `ADMIN_MFA_REQUIRED=true`. Mantener acceso al panel de Render para recuperar una cuenta si se pierde su autenticador.
6. **Probar publicación y contacto.** Ocultar una tecnología y despublicar un proyecto desde el dashboard. Verificar la portada, la ficha y los endpoints públicos en una ventana privada. Enviar un único contacto de prueba con un destinatario controlado y comprobar el mensaje en la bandeja y el aviso en Resend. Confirmar que las rutas privadas llevan `no-store` y que la documentación de API queda fuera del despliegue público.
