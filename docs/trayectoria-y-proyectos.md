# Trayectoria y proyectos

El 1 de enero de 2027 se vincularon cinco de las seis [experiencias públicas](https://crisv2.onrender.com/api/experiences) con cinco [proyectos publicados](https://crisv2.onrender.com/api/projects). Hay seis asociaciones porque el portal de UNIBLOCK corresponde a dos etapas. Se conservaron los textos, fechas y tecnologías originales.

## Qué mostrar

En una experiencia, después de la descripción y antes de las tecnologías, se muestra un enlace por proyecto con el título de la ficha. El enlace debe quedar visible aunque «Leer más» esté cerrado. En la ficha del proyecto, junto al resumen, ofrecer el recorrido de vuelta al cargo y periodo exactos. Si no hay asociaciones visibles, omitir el bloque.

Un mismo proyecto puede abarcar varias etapas. El portal de UNIBLOCK reúne el formulario de inscripciones de 2022 y el CMS de 2023. A su vez, el primer puesto incluye el portal y una aplicación de visitas de cobranza. Se implementó una relación de muchos a muchos con una breve nota opcional sobre el aporte de cada etapa.

| Empresa y periodo | Ficha vinculada | Evidencia y límite de la atribución |
| --- | --- | --- |
| Eclipttica5.0 · desde mayo de 2026 | [CRM IA y Prospección](https://cristianacalo.netlify.app/proyectos/dd4306d1-7316-441b-9176-b4b1c3230c66) | El cargo menciona agentes de IA, gestión de leads y prospección B2B. |
| Banco Desarrollo de los Pueblos · ago–nov de 2025 | Sin enlace | Transferencias y emisión de tarjetas carecen de una ficha pública identificable. Evitar inferir una relación por el uso de Angular o QA. |
| UNIBLOCK · mar–abr de 2024 | [Gestión y Auditoría de Cheques](https://cristianacalo.netlify.app/proyectos/cf6890fd-8ee9-4296-bc6b-9bc6179784b4) | Gestión del ciclo de vida de cheques, roles y reportes. |
| UNIBLOCK · sep–nov de 2023 | [Recaudación Eléctrica](https://cristianacalo.netlify.app/proyectos/d11379e6-04ec-460e-b720-f95a0b3a8a81) | Coinciden CISNERGIA, SOAP, pagos y control de cajas. |
| UNIBLOCK · mar–abr de 2023 | [Portal y CMS](https://cristianacalo.netlify.app/proyectos/f0206937-c338-4eec-bfe3-c16593c5ee08) | Mejoras en la web y administración de contenidos. |
| UNIBLOCK · sep–oct de 2022 | [Control de Mora](https://cristianacalo.netlify.app/proyectos/bb8e1b9f-9360-4bd8-ab84-967282c3d83e) | Mencionar solo visitas a socios en mora. El texto del cargo no atribuye toda la parte de provisiones a esta etapa. |
| UNIBLOCK · sep–oct de 2022 | [Portal y Elecciones](https://cristianacalo.netlify.app/proyectos/f0206937-c338-4eec-bfe3-c16593c5ee08) | El caso de estudio incluye el formulario público de Elecciones y la experiencia describe las inscripciones de candidatos. La nota se limita al formulario. |

## Regla de diseño para las descripciones

Conservar la cadena original en la API, el editor y las importaciones. En la consulta pública se encontraron párrafos, títulos breves y saltos de línea. La edición también debe admitir listas escritas con guiones. El [componente de trayectoria](../frontend/src/presentation/components/public/TimelineSection.tsx) conserva el recorte por oración para la prosa y pliega las listas entre elementos completos.

- Detectar un guion simple al inicio de línea seguido de espacio o tabulación y contenido. Aceptar sangría y saltos de Windows. Agrupar líneas consecutivas de lista en `ul` y `li`, con un único marcador visual de guion y las líneas siguientes alineadas con el texto.
- Conservar el orden de párrafos, encabezados y listas. Mantener las líneas de continuación con su elemento. Un salto en blanco cierra el grupo. Mantener intactos términos como `Full-stack`, rangos como `2023-2024` y signos negativos.
- Mostrar al menos el primer elemento completo y cortar antes de la siguiente viñeta al plegar. Si solo hay una viñeta, evitar un control que no revelaría nada. Conservar el recorte actual para prosa y no dejar un título aislado al final del resumen.
- Comprobar a 320 px, con teclado y con lector de pantalla que «Leer más» conserva el foco, que los guiones no se duplican y que se puede abrir el proyecto sin expandir la descripción.

Ejemplo de aceptación

```text
Aportes al CRM
- Desarrollé agentes para WhatsApp.
- Integré Google Calendar con el flujo de citas.
  Añadí la actualización de horarios.

Trabajé con el equipo Full-stack.
```

El ejemplo se lee como una introducción, dos elementos y un párrafo final. La actualización de horarios pertenece al segundo elemento.

## Edición y visibilidad

1. En **Experiencia**, abre el cargo y busca un proyecto por su título. Se pueden seleccionar varias fichas y escribir un aporte de hasta 240 caracteres por cada una. La nota será pública en la ficha cuando ambos registros estén visibles.
2. Para desvincular una ficha, desmarca su casilla y guarda. Si cambia solo el aporte, el editor omite el texto y las fechas sin editar. El [contrato del backend](../backend/README.md#proyectos-por-experiencia-y-periodos) describe los casos de error.
3. Al enviar una de las partes a la papelera se oculta la asociación y se conserva el vínculo. Para verlo otra vez deben estar activos ambos registros y publicado el proyecto. Al borrar definitivamente cualquiera de las partes se elimina el vínculo.

## Verificación

Se ensayaron las migraciones y los seis vínculos en una copia de Neon. Se verificó que la carga no modificara los registros de proyecto o experiencia. Las [pruebas de API](../backend/tests/api.integration.cjs) cubren los filtros públicos, las notas, la edición parcial, la reversión en caso de error, las fechas y la papelera. Las [pruebas sobre el sitio compilado](../frontend/tests/security-gateway.cjs) comprueban listas con guiones, dos cargos del mismo año y los enlaces de vuelta por UUID. Se mantiene el índice anual. La revisión visual y de tecnologías de asistencia queda dentro de los puntos 17 y 21.
