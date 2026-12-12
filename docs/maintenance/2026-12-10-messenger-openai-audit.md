# Auditoría de conexión Messenger y OpenAI — 2026-12-10

## Alcance y método
Revisión de solo lectura del código de `main`, metadatos de GitHub y Vercel. No se enviaron mensajes, no se consultó contenido privado de ciudadanos, no se cambiaron secretos ni configuración de Meta/Vercel, y no se modificó Production. Esta ficha no sustituye una prueba funcional autorizada.

## Evidencia confirmada en el código de main
- `server.js` conserva el cuerpo HTTP original con `express.json({ verify })`, montando el mismo router en `/webhook/messenger` y `/api/webhook/facebook`.
- El mismo archivo monta `/api/internal/messenger-worker` y `/api/internal/axial-pipelines`.
- `routes/messenger.js` valida `X-Hub-Signature-256` con HMAC-SHA256 sobre `req.rawBody` y comparación de tiempo constante. Si falta secreto, cuerpo o firma, rechaza el evento.
- La ruta GET de verificación compara el verify token local y devuelve el challenge. `/status` y `/diagnose` informan presencia de configuración; el propio diagnóstico declara que no consulta Graph API ni certifica token/suscripción remota.
- Si Redis no está configurado, el webhook conserva un camino síncrono: procesa el evento mediante Kernel y construye/envía respuesta. Si Redis está configurado, encola el evento y llama a `dispatchQueued`.
- En el archivo inspeccionado, la respuesta se construye mediante lógica local y el agente institucional `circuloIA.responder`; no se observa una llamada al SDK/API de OpenAI en ese router. La búsqueda de código GitHub por `openai` no devolvió resultados, aunque el índice indicó resultados incompletos. Por lo tanto, no se certifica ausencia de una integración OpenAI en todo el repositorio: queda pendiente inspección completa de dependencias, servicios y variables.

## Estado de despliegue observado
- Último deployment Production listado: READY, commit `5e320c7428535bb16e7d1a77ffcfc365459ba392`, rama `main`, creado el 1 de diciembre de 2026. El estado READY solo confirma despliegue, no conectividad real con Meta/Graph ni entrega de mensajes.
- Preview reciente de PR #25: READY en los registros de Vercel, rama `feat/axial-flow-metrics-v01`; no es Production.
- Vercel reportó cero clusters de errores de runtime en las últimas 24 h. La consulta de logs individuales de 24 h fue rechazada porque el plan Hobby conserva solo una hora; una consulta de 30 minutos no encontró registros de error/advertencia. No equivale a prueba de ausencia de fallos o tráfico.
- La URL pública y los endpoints de estado no pudieron recuperarse con el lector web disponible en esta ejecución; queda pendiente una comprobación HTTP directa desde un entorno con acceso.

## Coordinación con trabajo existente
- PR #12 sigue abierto y en borrador. Su descripción registra CI simulada aprobada, pero Redis real, credenciales Meta y Microsoft Graph/Entra siguen siendo puertas de staging. No duplicar el port de Semantic Frame, router AUTO/SUPERVISION/MANUAL ni notificaciones Outlook.
- PR #17 conserva la dependencia de credenciales Upstash no productivas para ejecutar pruebas reales de Streams/Lua y Worker.
- PR #25 continúa abierto y en borrador. No se ha demostrado lectura autenticada del contador ni persistencia de extremo a extremo; su descripción indica además que Production no tenía variables Redis declaradas en el inventario consultado. No habilitarlo en Production.
- PR #26 es una ficha documental institucional independiente y no debe mezclarse con esta auditoría técnica.

## Pendientes verificables, por orden
1. Confirmar en Meta Developers cuál de las dos URLs está suscrita realmente, campos de webhook habilitados y estado de permisos de la Página. Requisito: acceso autorizado a la app Meta; nunca copiar tokens al registro.
2. Consultar Graph API con credenciales de prueba para validar token, Page ID, suscripción y permisos de mensajería. La ruta `/diagnose` actual no realiza esa comprobación.
3. Preparar una Meta Test Page y un evento sintético firmado para validar recepción, deduplicación, cola, Worker, Kernel y respuesta controlada sin ciudadanos reales.
4. Revisar dependencias y servicios del repositorio para determinar si ya existe cliente OpenAI. Si no existe, diseñar una integración aislada mediante API con `OPENAI_API_KEY` solo en variables seguras de Preview, límites de uso, timeout, trazabilidad mínima y fallback AXIAL. Una suscripción ChatGPT no acredita acceso ni saldo de API.
5. Antes de activar respuesta automática, definir el punto único de envío para evitar competencia entre Metricool Inbox y AXIAL, y conservar SUPERVISION/MANUAL para incertidumbre, reclamos y casos sensibles.

## Conclusión
La recepción HMAC y los dos mounts del webhook están presentes en el código de `main`. La conectividad real con Meta, la suscripción de la Página, la entrega Graph, la persistencia Redis real y el circuito OpenAI no quedaron demostrados en esta revisión. El camino síncrono sin Redis es una ruta funcional alternativa que debe incluirse en las pruebas de seguridad y política, porque procesa directamente sin la cola/Worker.
