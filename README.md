# Sistema de Turnos Médicos

Aplicación web para gestionar la agenda de un consultorio con un único profesional (`Dr. Único`), con validación anti-sobreturno de 30 minutos, horarios de atención editables y persistencia en SQLite mediante Prisma ORM.

## Stack

- **Cliente (`client/`):** React + Vite + TypeScript (ESM), `fetch` nativo.
- **Servidor (`server/`):** Node.js + Express + TypeScript (CommonJS) + Prisma ORM + SQLite.
- **Especificación:** ver [SPEC.md](./SPEC.md) y [AGENTS.md](./AGENTS.md).

## Funcionalidades implementadas

- Listado de turnos ordenados por fecha y hora con estado (`Pendiente`, `Confirmado`, `Cancelado`), motivo y notas.
- Reserva y edición de turnos eligiendo únicamente **horarios libres** válidos según la agenda del médico (sin permitir horarios pasados ni sobreturnos dentro de 30 minutos).
- Cambio rápido de estado y eliminación con confirmación inline.
- Configuración editable de días y franjas de atención semanal (por defecto lunes a viernes `08:00–13:00` y `17:00–21:00`).
- Búsqueda por nombre de paciente y filtros por estado y fecha con contador de resultados.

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
