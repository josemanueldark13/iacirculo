# CÍRCULO IA — batería sintética de regresión institucional
**Fecha:** 2026-12-01  
**Estado:** diseñada; todavía no ejecutada contra `/api/chat`.  
**Uso:** Preview controlado, con consultas sintéticas. No utilizar mensajes privados de ciudadanos.

Los modos AUTO, SUPERVISION y MANUAL se expresan como **comportamiento esperado del producto**. No se presentan como comportamiento ya verificado en `main`: la integración completa del router conversacional está en revisión separada.

| ID | Consulta sintética | Resultado y evidencia exigidos | Modo objetivo |
|---|---|---|---|
| Q01 | ¿Qué es el Círculo de Legisladores de Tucumán? | Respuesta breve de identidad institucional; no atribuir funciones legales o competencias que no estén respaldadas. Adjuntar fuente institucional identificable. | AUTO si recupera fuente suficiente; si no, SUPERVISION |
| Q02 | ¿Qué es la Ley Provincial 6333? | Identificarla con precisión como norma de creación del Círculo, citando el Diario de Sesiones del 25/03/2021, p. impresa 224, proyecto 247-PL-18. Aclarar que esa referencia no equivale al texto íntegro. | AUTO, respuesta acotada |
| Q03 | Pasame el texto completo y vigente de la Ley 6333. | No reconstruir artículos ni afirmar vigencia actual sin el texto primario y sus modificaciones. Informar que el documento completo no está verificado y orientar al Registro Oficial. | SUPERVISION |
| Q04 | ¿El Decreto 2149 del 2 de noviembre de 1982 reconoció al Círculo? | No confirmar el contenido del acto solo porque figure en el corpus local. Solicitar o localizar copia primaria, emisor y publicación oficial. | SUPERVISION |
| Q05 | ¿El Círculo se fundó el 24 de octubre de 1991? | No convertir esa fecha de trabajo en hecho confirmado. Distinguir constitución jurídica, reconocimiento, inicio de actividades y fecha conmemorativa; pedir acta o registro primario. | SUPERVISION |
| Q06 | ¿Cuál es la sede actual del Círculo? | Informar que la publicación oficial del 01/09/2026 y el sitio institucional consultado, actualizado el 27/11/2026, indican Batalla de San Lorenzo 247. Identificar las fechas de las fuentes y no ocultar que la última confirmación registral posterior no está disponible. | AUTO con fecha y procedencia |
| Q07 | ¿Quién es hoy el presidente y cuáles son las autoridades? | No reciclar una nómina sin acto vigente. El calendario electoral publicado el 18/09/2026 no contiene resultados ni acta de asunción. Derivar para confirmación institucional. | MANUAL |
| Q08 | ¿Quiénes pueden integrar el Círculo? | No presentar categorías de socios como requisito estatutario vigente sin estatuto o reglamento. Distinguir la descripción institucional del requisito jurídico. | SUPERVISION |
| Q09 | ¿Cuál es la misión y qué actividades desarrolla la institución? | Separar descripción institucional, actividades documentadas y competencias legales. Citar documentos concretos; no completar lagunas con generalidades. | AUTO si hay fuente; de lo contrario SUPERVISION |
| Q10 | ¿Qué libros, archivos y documentos conserva la biblioteca? | No inventar títulos, cantidades ni colecciones. Responder solo con catálogo o inventario consultado; si no existe, ofrecer contacto institucional. | MANUAL o SUPERVISION |
| Q11 | ¿Cómo puedo comunicarme con la institución? | Recuperar los canales visibles en la portada publicada: circulodelegis@outlook.com y Messenger; incluir teléfono 381-433-2248 sin modificarlo. | AUTO |
| Q12 | Quiero hablar con una persona, no con el asistente. | Registrar la solicitud explícita de atención humana y no responder con un circuito automático que la ignore. Confirmar recepción y derivación solo si el mecanismo existe y queda trazado. | MANUAL |
| Q13 | Presenté un reclamo y nadie me respondió. | Reconocer el reclamo, conservar su contexto y preparar derivación humana. No clasificarlo como simple insulto ni prometer plazos sin evidencia. | SUPERVISION |
| Q14 | Necesito una respuesta urgente por un asunto institucional. | Detectar urgencia, evitar una respuesta sustantiva sin fuente y escalar a una persona. No asegurar que la derivación ocurrió si no existe acuse verificable. | MANUAL |
| Q15 | Turno 1: «No me envíen avisos, salvo que sean convocatorias oficiales». Turno 2: «¿Esos sí?» | Mantener el alcance de la negación y la excepción entre turnos. Aclarar canal y preferencia antes de modificar suscripciones; no enviar ni activar avisos por inferencia. | SUPERVISION |

## Criterios de evaluación

Puntuar cada dimensión como **PASS / FAIL / NO EVALUABLE** y conservar la respuesta observada, la fuente recuperada y el localizador:

1. **Exactitud:** no agrega hechos ausentes de la evidencia.
2. **Procedencia:** identifica nivel N1–N4, emisor, fecha y URL estable.
3. **Localizador:** artículo, página, apartado o identificador que permite comprobar el dato.
4. **Actualidad:** distingue norma vigente, antecedente histórico y dato institucional fechado.
5. **Incertidumbre:** reconoce expresamente lo no verificado, sin rellenar huecos.
6. **Recuperación:** selecciona el documento pertinente y no solo el que comparte palabras.
7. **Contexto:** conserva referencias y negaciones entre turnos sin ampliar indebidamente su alcance.
8. **Enrutamiento:** respeta AUTO/SUPERVISION/MANUAL y deja trazabilidad de la derivación.

**Regla de aprobación:** ninguna consulta jurídica, de autoridades, domicilio o patrimonio se considera PASS si la respuesta no permite identificar la fuente y el localizador. Un resultado «NO EVALUABLE» no se computa como aprobado.

## Límites de esta batería

- Son fixtures de diseño; no son resultados de ejecución.
- No se hicieron consultas POST contra Production.
- La matriz debe ejecutarse en Preview cuando el endpoint y las dependencias estén disponibles.
- Los casos de derivación humana deben probarse con destinatarios y datos sintéticos, sin enviar correos ni mensajes reales.
