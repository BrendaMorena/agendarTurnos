# Sistema de Turnos Médicos

Aplicación web para gestionar la agenda de un consultorio con un único profesional (`Dr. Único`), con validación anti-sobreturno de 30 minutos, horarios de atención editables y persistencia en SQLite mediante Prisma ORM.

## Stack

- **Cliente (`client/`):** React + Vite + TypeScript (ESM), `fetch` nativo.
- **Servidor (`server/`):** Node.js + Express + TypeScript (CommonJS) + Zod + Prisma ORM + SQLite.
- **Especificación:** ver [SPEC.md](./SPEC.md) y [AGENTS.md](./AGENTS.md).

## Funcionalidades implementadas

- Listado de turnos ordenados por fecha y hora con estado (`Pendiente`, `Confirmado`, `Cancelado`), motivo y notas.
- Reserva y edición de turnos eligiendo únicamente **horarios libres** válidos según la agenda del médico (sin permitir horarios pasados ni sobreturnos dentro de 30 minutos).
- Cambio rápido de estado y eliminación con confirmación inline.
- Configuración editable de días y franjas de atención semanal (por defecto lunes a viernes `08:00–13:00` y `17:00–21:00`).
- Búsqueda por nombre de paciente y filtros por estado y fecha con contador de resultados.
- Separación de vistas en el cliente (modo demostración sin login): **`Reservar (Paciente)`** (solo formulario con horarios libres) y **`Panel Consultorio`** (configuración de agenda + alta/edición manual + listado filtrado de turnos).

## Cómo correr el proyecto en local

### 1. Configurar y levantar el backend (`http://localhost:4000`)

```powershell
cd server
npm install
copy .env.example .env
npx prisma migrate dev
npx tsx prisma/seed.ts
npm run dev
```

### 2. Levantar el frontend (`http://localhost:5173`)

En otra terminal:

```powershell
cd client
npm install
npm run dev
```

## Endpoints de la API

Base en local: `http://localhost:4000/api` (JSON, sin autenticación, CORS habilitado para `http://localhost:5173`).

### Turnos (`/api/appointments`)

| Método y ruta | Qué hace | Entradas requeridas / opcionales (Zod) | Respuesta exitosa |
| --- | --- | --- | --- |
| `GET /api/appointments` | Lista todos los turnos ordenados por `date` ascendente. | Ninguna. | `200` — `Appointment[]` |
| `POST /api/appointments` | Crea un turno (`doctorName: "Dr. Único"`, `status: "confirmed"`). Valida que la fecha sea futura, en múltiplos de 30 min dentro de una franja habilitada y sin sobreturno (< 30 min respecto a turnos no cancelados). | **Body** (objeto estricto): `patientName` (obligatorio, `string` 1–120), `date` (obligatorio, `string` fecha parseable ISO), `reason?` (`string \| null`, máx. 250), `notes?` (`string \| null`, máx. 1000). | `201` — `Appointment` |
| `PATCH /api/appointments/:id` | Actualiza parcialmente un turno. Si cambia `date` o se reactiva desde `cancelled` (y no queda `cancelled`), revalida agenda; si no queda `cancelled`, valida ausencia de sobreturnos excluyendo el propio turno. | **Params**: `id` (obligatorio, `string` no vacío).<br>**Body** (objeto estricto, al menos 1 campo): `patientName?` (`string` 1–120), `date?` (`string` fecha válida), `status?` (`"pending" \| "confirmed" \| "cancelled"`), `reason?` (`string \| null`, máx. 250), `notes?` (`string \| null`, máx. 1000). | `200` — `Appointment` |
| `DELETE /api/appointments/:id` | Elimina un turno existente por `id`. | **Params**: `id` (obligatorio, `string` no vacío). | `204` — Sin cuerpo |

### Agenda semanal y horarios libres (`/api/schedule`)

| Método y ruta | Qué hace | Entradas requeridas / opcionales (Zod) | Respuesta exitosa |
| --- | --- | --- | --- |
| `GET /api/schedule` | Devuelve los 7 días de la agenda ordenados por `dayOfWeek` (`0` domingo a `6` sábado). Si faltan días en la DB, carga los valores por defecto. | Ninguna. | `200` — `DaySchedule[]` |
| `PUT /api/schedule` | Reemplaza la agenda semanal completa en una transacción. Valida días únicos `0–6`, franjas coherentes (`inicio < fin`), sin superposición entre mañana y tarde, y al menos una franja si `enabled: true`. | **Body**: array de exactamente 7 objetos estrictos con `dayOfWeek` (entero `0–6`), `enabled` (`boolean`), `morningStart?`, `morningEnd?`, `afternoonStart?`, `afternoonEnd?` (`HH:MM` cada 30 min, `""` o `null`; `24:00` solo permitido como fin). | `200` — `DaySchedule[]` |
| `GET /api/schedule/slots` | Calcula horarios libres de 30 min para la fecha dada, descartando horarios pasados y los ocupados (< 30 min de un turno no cancelado). Si el día está deshabilitado, devuelve `enabled: false` y `slots: []`. | **Query**: `date` (obligatorio, `YYYY-MM-DD` y fecha válida), `excludeAppointmentId?` (`string` no vacío para omitir ese turno al reprogramar). | `200` — `{ date, enabled, slots: [{ time, iso }] }` |

### Códigos de error

Manejados de forma centralizada por `server/src/middleware/notFound.ts` y `server/src/middleware/errorHandler.ts`:

- **`400 Bad Request`**:
  - Error de validación de schema Zod (`body`, `query` o `params`): `{ "error": "<mensaje>", "details": [{ "field": "<campo | null>", "message": "<mensaje>" }] }`.
  - Error de validación de negocio (fecha pasada o inválida, fuera de franja, día no laborable, franjas superpuestas, etc.): `{ "error": "<mensaje>" }`.
  - JSON malformado en el cuerpo de la petición: `{ "error": "El cuerpo de la petición no es un JSON válido" }`.
- **`404 Not Found`**:
  - Turno no encontrado en `PATCH`/`DELETE /api/appointments/:id` o error Prisma `P2025`: `{ "error": "<mensaje>" }`.
  - Ruta inexistente (`notFound.ts`): `{ "error": "Ruta no encontrada: <METHOD> <URL>" }`.
- **`409 Conflict`**:
  - Conflicto de sobreturno (turno activo dentro de los 30 minutos): `{ "error": "<mensaje>" }`.
  - Errores de Prisma `P2002` (dato único duplicado), `P2003` (registros relacionados) o `P2034` (cambio simultáneo): `{ "error": "<mensaje>" }`.
- **`500 Internal Server Error`**:
  - Cualquier otro error no contemplado: `{ "error": "Error interno del servidor" }`.

## Tests y compilación

```powershell
# Tests unitarios del backend
cd server
npm test
npm run build

# Build y chequeo TypeScript del frontend
cd ../client
npm run build
```

*(Opcional: dentro de `server/`, ejecutá `npx prisma studio` para inspeccionar las tablas de SQLite en el navegador).*
