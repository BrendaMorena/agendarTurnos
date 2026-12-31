# SPEC — Sistema de Turnos Médicos

Documento de especificación del proyecto. Define el alcance, arquitectura y decisiones técnicas vigentes, alineado con [TP1-app-turnos-medicos.md](./TP1-app-turnos-medicos.md).

## Objetivo General (MVP)

Construir un gestor web simple de turnos médicos para un consultorio con **un único profesional**, permitiendo administrar la agenda completa y evitando sobreturnos en un mismo horario.

- **Usuario:** Profesional / Recepción del consultorio (usuario único, sin roles ni login).
- **Almacenamiento:** Base de datos SQLite local gestionada con Prisma ORM (`prisma` + `@prisma/client` v6). El servidor es la única autoridad de los turnos.

---

## Modelo de Datos (`Appointment`)

- `id` (`string`): identificador único.
- `patientName` (`string`): nombre y apellido del paciente (obligatorio).
- `doctorName` (`string`): profesional único por defecto (`"Dr. Único"`).
- `date` (`string`): fecha y hora en formato ISO (obligatorio).
- `status` (`'pending' | 'confirmed' | 'cancelled'`): estado del turno.
- `reason` (`string`, opcional): motivo de consulta.
- `notes` (`string`, opcional): observaciones breves.
- `createdAt` (`string`): fecha y hora de creación en formato ISO.

---

## Incremento 1 — Lectura de Turnos (Implementado)

1. **API (`GET /api/appointments`):** retorna la lista de turnos en memoria del servidor.
2. **Cliente:** consume `GET /api/appointments` mediante `fetch` nativo desde `client/src/services/appointments.ts` y renderiza el listado con `AppointmentList`.

## Incremento 2 — Creación de Turnos (Implementado)

1. **API (`POST /api/appointments`):** recibe `patientName` y `date`, asigna `id`, `doctorName` por defecto (`"Dr. Único"`) y `status: 'confirmed'`, y guarda el turno en memoria.
2. **Cliente:** formulario simple (`AppointmentForm`) que consume `POST /api/appointments` y actualiza el listado en pantalla.

## Incremento 3 — Backend en Capas, Anti-Sobreturno, Datos Completos y Persistencia SQLite (Implementado)

- Arquitectura en 4 capas en `server/src/`: `routes/` → `controllers/` → `services/` → `models/` (repositorio con Prisma + SQLite, manteniendo repositorio en memoria para tests unitarios aislados).
- Esquema Prisma (`server/prisma/schema.prisma`), migración inicial en SQLite (`dev.db`) y seed idempotente con 3 turnos iniciales de `Dr. Único`.
- Listado ordenado ascendentemente por `date`.
- Soporte de `reason` (opcional), `notes` (opcional) y `createdAt` (ISO asignado por el servidor).
- Validación de fecha ISO válida y **regla anti-sobreturno con duración fija de 30 minutos**: se rechaza con `HTTP 409` cualquier turno cuyo horario se solape (`|inicioNuevo - inicioExistente| < 30 min`) con un turno activo (`pending` o `confirmed`). Los turnos `cancelled` liberan el horario.
- Cliente actualizado: validación de vacío/espacios, protección anti-doble-submit, campos opcionales `reason`/`notes`, errores por campo y mensajes del backend inline, y listado con fecha/hora formateada, estado visual, motivo y notas.

## Incremento 4 — Edición, Cambio de Estado y Eliminación (Implementado)

- `PATCH /api/appointments/:id`: edita/reprograma turno (`patientName`, `date`, `reason`, `notes`) y cambia estado (`pending`, `confirmed`, `cancelled`), aplicando validación anti-sobreturno de 30 minutos excluyendo el propio turno cuando el estado resultante está activo (`409` en conflicto, `404` si no existe, `400` en datos inválidos).
- `DELETE /api/appointments/:id`: elimina un turno existente (`204`, o `404` si no existe).
- Cliente actualizado: selector de estado por turno, botón **Editar** con precarga en `AppointmentForm` (*Guardar cambios* / *Cancelar edición*), botón **Eliminar** con confirmación inline y feedback de errores inline.

## Incremento 5 — Agenda Editable y Horarios Disponibles (Implementado)

- **Tabla `DoctorDaySchedule` en Prisma + SQLite:** 7 registros por día de la semana (`0` domingo a `6` sábado) con `enabled`, `morningStart`, `morningEnd`, `afternoonStart`, `afternoonEnd`. Valores iniciales por defecto: **lunes a viernes**, franjas **`08:00–13:00`** (último inicio `12:30`) y **`17:00–21:00`** (último inicio `20:30`), intervalos de **30 minutos**; sábado y domingo deshabilitados.
- **API de Agenda y Disponibilidad:**
  - `GET /api/schedule`: devuelve la configuración semanal actual (7 días).
  - `PUT /api/schedule`: actualiza la configuración semanal validando formato `HH:MM`, múltiplos de 30 min, `inicio < fin` y no solapamiento entre franja mañana y tarde.
  - `GET /api/schedule/slots?date=YYYY-MM-DD[&excludeAppointmentId=...]`: devuelve los horarios libres del día según la agenda configurada, excluyendo horarios pasados y turnos activos (`pending`/`confirmed`).
- **Validaciones en `POST` y `PATCH` de turnos:** rechaza con `HTTP 400` reservas/reprogramaciones en fechas u horarios pasados, en días sin atención, fuera de las franjas configuradas o fuera de intervalos de 30 minutos. (Se mantiene `HTTP 409` por sobreturno).
- **Cliente:**
  - `AppointmentForm` usa selector de fecha (`type="date"`, `min={hoy}`) + botones de **horarios libres** devueltos por `GET /api/schedule/slots`.
  - Panel editable `ScheduleSettings` para activar/desactivar días y modificar franjas horarias consumiendo `GET`/`PUT /api/schedule`.

## Incremento 6 — Búsqueda, Filtros y Separación de Vistas (Implementado)

- Búsqueda por nombre de paciente en el cliente (insensible a mayúsculas y tildes).
- Filtros combinables por estado (`Todos`, `Pendiente`, `Confirmado`, `Cancelado`) y por fecha local (`YYYY-MM-DD`), con contador de resultados y botón **Limpiar filtros**.
- Estado vacío diferenciado cuando no hay turnos registrados vs. cuando los filtros no arrojan coincidencias.
- **Separación de vistas en el cliente (modo demostración sin login ni React Router):** selector de pestañas en `AgendaPage` entre **`Reservar (Paciente)`** (solo formulario de reserva con fecha y horarios libres, sin consultar ni mostrar la agenda de otros pacientes) y **`Panel Consultorio`** (configuración de agenda + layout en dos columnas con alta/edición manual y listado filtrado de turnos). La autenticación real para proteger el panel continúa fuera de alcance (v2).

---

## Fuera de Alcance (Versiones Futuras / v2)

- Multi-médico (más de un profesional).
- Autenticación, cuentas de usuario y control real de roles/permisos (protección real del panel del consultorio con login).
- Librerías de rutas (React Router).
- Notificaciones o recordatorios automáticos (WhatsApp, SMS, email).
- Reglas avanzadas de agenda: configuración de feriados, vacaciones, ausencias, teleconsulta, lista de espera o límite de cancelación por X horas.

---

## Organización del Proyecto

Repositorio único con cliente React y servidor Express en TypeScript.

### Cliente (`client/src`)
- `pages/AgendaPage.tsx`: vista principal de la agenda.
- `hooks/useAgenda.ts`: estado y acciones de turnos y sincronización de disponibilidad.
- `components/ScheduleSettings.tsx`: configuración editable de días y franjas de atención.
- `components/AppointmentForm.tsx`: formulario de alta/edición con selector de fecha y horarios libres.
- `components/AppointmentFilters.tsx`: búsqueda por paciente y filtros por estado y fecha.
- `components/AppointmentList.tsx`: listado de turnos con estado, edición y eliminación.
- `services/api.ts`, `services/appointments.ts` y `services/schedule.ts`: configuración de URL base (`VITE_API_URL`) y llamadas HTTP con `fetch`.
- `utils/appointmentErrors.ts`: validaciones del formulario y normalización de errores HTTP/red.
- `types/appointment.ts` y `types/schedule.ts`: tipos TypeScript del cliente.
- `App.tsx`: punto de entrada que renderiza `AgendaPage`.

### Servidor (`server/src`, `server/tests` y `server/prisma`)
- `prisma/schema.prisma`, `prisma/migrations/` y `prisma/seed.ts`: esquema, migraciones y seed de SQLite con Prisma.
- `config/prisma.ts`: instancia compartida de `PrismaClient`.
- `routes/index.ts`, `routes/appointments.ts` y `routes/schedule.ts`: enrutado bajo `/api/appointments` y `/api/schedule`.
- `middleware/logger.ts`: log simple de requests HTTP (`método`, `ruta`, `status`, `ms`).
- `middleware/validateSchema.ts`: middlewares reutilizables (`validateBody`, `validateQuery`, `validateParams`) con Zod.
- `middleware/notFound.ts`: respuesta `404` JSON para rutas inexistentes.
- `middleware/errorHandler.ts`: manejo centralizado de errores HTTP (Zod con `details`, códigos Prisma `P2025`/`P2002`/`P2034`, dominio `400`/`404`/`409`, JSON malformado y `500`) siempre en formato JSON.
- `validators/appointments.schema.ts` y `validators/schedule.schema.ts`: schemas Zod para validar payloads, params y query strings en las rutas.
- `controllers/appointments.ts` y `controllers/schedule.ts`: adaptadores HTTP hacia los servicios.
- `services/appointments.ts` y `services/schedule.ts`: reglas de negocio (validaciones, agenda semanal, slots disponibles y anti-sobreturno de 30 min).
- `models/appointments.ts` y `models/schedule.ts`: repositorios Prisma + SQLite (y fábricas en memoria para tests).
- `types/appointment.ts` y `types/schedule.ts`: tipos TypeScript del dominio en el servidor.
- `tests/appointments.test.ts` y `tests/schedule.test.ts`: suite de tests unitarios ejecutada con `npm test` (fuera de `src/` y `dist/`).

---

## Decisiones Técnicas

1. **TypeScript en Cliente y Servidor** (sin `any`).
2. **Persistencia con Prisma ORM + SQLite (`prisma@^6`, `@prisma/client@^6`).** El servidor y su BD SQLite son la única autoridad de los turnos (no persistir agenda en `localStorage`). La capa `models/` aísla el acceso a datos para facilitar el salto futuro a PostgreSQL/Supabase.
3. **Duración Fija de Turno (30 min) para Anti-Sobreturno.** Se impide solapamiento entre turnos activos dentro de una ventana de 30 minutos (`HTTP 409`), ignorando turnos cancelados.
4. **CommonJS en el Servidor / ESM en Cliente.**
5. **Dependencias Mínimas.** `fetch` nativo en cliente; `express`, `cors`, `zod`, `prisma@^6` y `@prisma/client@^6` en servidor.
6. **CORS.** Permitido para `http://localhost:5173`.
7. **Prefijo API.** `/api/appointments` en `http://localhost:4000`.
