# Trayectoria y proyectos

Propuesta editorial y técnica del 1 de enero de 2027. Se revisaron las seis [experiencias públicas](https://crisv2.onrender.com/api/experiences) y los once [proyectos publicados](https://crisv2.onrender.com/api/projects). Los vínculos de este documento son candidatos para revisión. No se ha cambiado la base de datos ni el diseño.

## Qué mostrar

En una experiencia, después de la descripción y antes de las tecnologías, mostrar un enlace de texto por proyecto. Por ejemplo, en el puesto de marzo de 2024 se leería **Ver proyecto de gestión de cheques**. El enlace debe quedar visible aunque «Leer más» esté cerrado. En la ficha del proyecto, junto al resumen, ofrecer el recorrido de vuelta al cargo y periodo exactos. Si no hay asociaciones visibles, omitir el bloque.

Un mismo proyecto puede abarcar varias etapas. El portal de UNIBLOCK reúne el formulario de inscripciones de 2022 y el CMS de 2023. A su vez, el primer puesto incluye el portal y una aplicación de visitas de cobranza. Por eso conviene una relación de muchos a muchos con una breve nota opcional sobre el aporte de cada etapa.

| Empresa y periodo | Ficha candidata | Evidencia y límite de la atribución |
| --- | --- | --- |
| Eclipttica5.0 · desde mayo de 2026 | [CRM IA y Prospección](https://cristianacalo.netlify.app/proyectos/dd4306d1-7316-441b-9176-b4b1c3230c66) | El cargo menciona agentes de IA, gestión de leads y prospección B2B. |
| Banco Desarrollo de los Pueblos · ago–nov de 2025 | Sin enlace | Transferencias y emisión de tarjetas carecen de una ficha pública identificable. Evitar inferir una relación por el uso de Angular o QA. |
| UNIBLOCK · mar–abr de 2024 | [Gestión y Auditoría de Cheques](https://cristianacalo.netlify.app/proyectos/cf6890fd-8ee9-4296-bc6b-9bc6179784b4) | Gestión del ciclo de vida de cheques, roles y reportes. |
| UNIBLOCK · sep–nov de 2023 | [Recaudación Eléctrica](https://cristianacalo.netlify.app/proyectos/d11379e6-04ec-460e-b720-f95a0b3a8a81) | Coinciden CISNERGIA, SOAP, pagos y control de cajas. |
| UNIBLOCK · mar–abr de 2023 | [Portal y CMS](https://cristianacalo.netlify.app/proyectos/f0206937-c338-4eec-bfe3-c16593c5ee08) | Mejoras en la web y administración de contenidos. |
| UNIBLOCK · sep–oct de 2022 | [Control de Mora](https://cristianacalo.netlify.app/proyectos/bb8e1b9f-9360-4bd8-ab84-967282c3d83e) | Mencionar solo visitas a socios en mora. El texto del cargo no atribuye toda la parte de provisiones a esta etapa. |
| UNIBLOCK · sep–oct de 2022 | [Portal y Elecciones](https://cristianacalo.netlify.app/proyectos/f0206937-c338-4eec-bfe3-c16593c5ee08) | Confirmar que el formulario de inscripción de candidatos corresponde al módulo Elecciones de esta ficha. |

## Regla de diseño para las descripciones

Conservar la cadena original en la API, el editor y las importaciones. En la consulta pública se encontraron párrafos, títulos breves y saltos de línea. La edición también debe admitir listas escritas con guiones. El [componente actual](../frontend/src/presentation/components/public/TimelineSection.tsx) corta los textos largos por oración, línea o palabra. Ese corte puede separar una viñeta de su continuación.

- Detectar un guion simple al inicio de línea seguido de espacio o tabulación y contenido. Aceptar sangría y saltos de Windows. Agrupar líneas consecutivas de lista en `ul` y `li`, con un único marcador visual de guion y las líneas siguientes alineadas con el texto.
- Conservar el orden de párrafos, encabezados y listas. Mantener las líneas de continuación con su elemento. Un salto en blanco cierra el grupo. Mantener intactos términos como `Full-stack`, rangos como `2023-2024` y signos negativos.
- Mostrar al menos el primer elemento completo y cortar antes de la siguiente viñeta al plegar. Si solo hay una viñeta, evitar un control que no revelaría nada. Conservar el recorte actual para prosa y no dejar un título aislado al final del resumen.
- Comprobar a 320 px, con teclado y con lector de pantalla que «Leer más» conserva el foco, que los guiones no se duplican y que se puede abrir el proyecto sin expandir la descripción.

Ejemplo de aceptación para el futuro rediseño

```text
Aportes al CRM
- Desarrollé agentes para WhatsApp.
- Integré Google Calendar con el flujo de citas.
  Añadí la actualización de horarios.

Trabajé con el equipo Full-stack.
```

El ejemplo se lee como una introducción, dos elementos y un párrafo final. La actualización de horarios pertenece al segundo elemento.

## Implementación propuesta

1. Añadir a [Prisma](../backend/prisma/schema.prisma) una tabla intermedia `ExperienceProject` con las dos claves foráneas, clave primaria compuesta, índice inverso por proyecto y una nota opcional por vínculo. Mantener los enlaces al archivar. Al eliminar definitivamente, borrar solo los vínculos dependientes. La migración inicial crea la tabla vacía.
2. Empezar con un único editor en [Experiencia](../frontend/src/presentation/components/admin/ExperienceFormModal.tsx). Permitir buscar y seleccionar varias fichas, ver su estado y editar el aporte. Guardar campos, tecnologías y proyectos en la misma transacción. Omitir la lista conserva los vínculos, enviar `[]` los retira y una referencia inválida revierte todo. Evitar escribir una selección vacía si falla la carga del selector.
3. En la API pública devolver solo proyectos publicados y activos y experiencias activas. Usar proyecciones breves, sin objetos anidados recursivos. Filtrar antes de serializar, incluidas las notas. Mantener fotos, galerías y casos de estudio en la ficha. Las asociaciones se basan en UUID y se conservan frente a renombrados y nuevas consultas de LinkedIn.
4. Generar enlaces con [projectPath](../frontend/src/presentation/utils/projectPath.ts) y anclas de experiencia por UUID. Mantener los enlaces anuales existentes. En 2023 hay dos cargos distintos, por lo que el año no sirve como identificador. Actualizar listas y detalles en React Query y revalidar la portada, el catálogo y las fichas afectadas.
5. Ensayar las seis asociaciones en una rama de pruebas. Verificar navegación en ambos sentidos, un cargo sin proyectos, restauración, ocultación de borradores incluso por URL directa, eliminación y repetición de importaciones. Confirmar la atribución de cada aporte antes de publicarlo.
