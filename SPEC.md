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

## Incremento 3 — Backend en Capas, Anti-Sobreturno, Datos Completos y Persistencia SQLite (Backend Implementado)

- Arquitectura en 4 capas en `server/src/`: `routes/` → `controllers/` → `services/` → `models/` (repositorio con Prisma + SQLite, manteniendo repositorio en memoria para tests unitarios aislados).
- Esquema Prisma (`server/prisma/schema.prisma`), migración inicial en SQLite (`dev.db`) y seed idempotente con 3 turnos iniciales de `Dr. Único`.
- Listado ordenado ascendentemente por `date`.
- Soporte de `reason` (opcional), `notes` (opcional) y `createdAt` (ISO asignado por el servidor).
- Validación de fecha ISO válida y **regla anti-sobreturno con duración fija de 30 minutos**: se rechaza con `HTTP 409` cualquier turno cuyo horario se solape (`|inicioNuevo - inicioExistente| < 30 min`) con un turno activo (`pending` o `confirmed`). Los turnos `cancelled` liberan el horario.
- Pendiente en cliente (próxima entrega de UI): mostrar fecha/hora, estado, `reason`/`notes` y mensajes de error claros en pantalla.

---

## Próximos Incrementos del MVP (Planificados)

### Incremento 4 — Edición, Cambio de Estado y Eliminación
- `PATCH /api/appointments/:id`: editar/reprogramar turno y cambiar estado (`pending`, `confirmed`, `cancelled`), validando conflictos de horario si cambia la fecha.
- `DELETE /api/appointments/:id`: eliminar turno existente (`404` si no existe).
- Acciones en el listado y soporte de edición en el cliente.

### Incremento 5 — Búsqueda y Filtros
- Búsqueda por nombre de paciente en el cliente.
- Filtros por estado y por fecha.

---

## Fuera de Alcance (Versiones Futuras / v2)

- Multi-médico (más de un profesional).
- Autenticación, cuentas de usuario o roles (panel separado para pacientes).
- Librerías de rutas (React Router).
- Notificaciones o recordatorios automáticos (WhatsApp, SMS, email).
- Reglas avanzadas de agenda: configuración de feriados, vacaciones, ausencias, teleconsulta, lista de espera o límite de cancelación por X horas.

---

## Organización del Proyecto

Repositorio único con cliente React y servidor Express en TypeScript.

### Cliente (`client/src`)
- `services/appointments.ts`: llamadas HTTP con `fetch` a `/api/appointments`.
- `components/AppointmentList.tsx`: listado de turnos.
- `components/AppointmentForm.tsx`: formulario de alta (y edición en incrementos futuros).
- `types/appointment.ts`: definición del tipo `Appointment`.
- `App.tsx`: vista principal que integra estado y servicios.

### Servidor (`server/src` y `server/prisma`)
- `prisma/schema.prisma` y `prisma/migrations/`: esquema y migraciones de SQLite con Prisma.
- `config/prisma.ts`: instancia compartida de `PrismaClient`.
- `routes/index.ts`: registra las rutas bajo `/api`.
- `controllers/appointments.ts`: adapta HTTP (request/response y códigos `200`/`201`/`400`/`409`) hacia el servicio.
- `services/appointments.ts`: lógica de negocio (validaciones, ordenamiento y regla anti-sobreturno de 30 minutos).
- `models/appointments.ts`: repositorio de acceso a datos con Prisma + SQLite (y fábrica en memoria para tests unitarios).
- `types/appointment.ts`: tipos TypeScript del dominio en el servidor.

---

## Decisiones Técnicas

1. **TypeScript en Cliente y Servidor** (sin `any`).
2. **Persistencia con Prisma ORM + SQLite (`prisma@^6`, `@prisma/client@^6`).** El servidor y su BD SQLite son la única autoridad de los turnos (no persistir agenda en `localStorage`). La capa `models/` aísla el acceso a datos para facilitar el salto futuro a PostgreSQL/Supabase.
3. **Duración Fija de Turno (30 min) para Anti-Sobreturno.** Se impide solapamiento entre turnos activos dentro de una ventana de 30 minutos (`HTTP 409`), ignorando turnos cancelados.
4. **CommonJS en el Servidor / ESM en Cliente.**
5. **Dependencias Mínimas.** `fetch` nativo en cliente; `express`, `cors`, `prisma@^6` y `@prisma/client@^6` en servidor.
6. **CORS.** Permitido para `http://localhost:5173`.
7. **Prefijo API.** `/api/appointments` en `http://localhost:4000`.
