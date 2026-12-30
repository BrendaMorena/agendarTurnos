# AGENTS.md

Instrucciones para quien (o qué) trabaje en este repo. **No es el documento de producto.**

## Fuente de verdad

- `SPEC.md` define alcance, estructura y decisiones técnicas.
- Este archivo define **cómo** implementar: proceso, carpetas y límites.
- Si una feature no está en el SPEC, no se implementa: se pregunta.
- Toda decisión técnica nueva se escribe en `SPEC.md`, no solo en el chat.

## Qué es este repo hoy

Base `client/` (React + Vite + TypeScript) y `server/` (Express + TypeScript + Prisma + SQLite) con los Incrementos 1 a 6 del [SPEC.md](./SPEC.md) implementados (MVP completo: CRUD de turnos con validación anti-sobreturno de 30 min, agenda semanal editable, selector de horarios libres, búsqueda/filtros y persistencia en SQLite). Sin autenticación.

## No ampliar el producto

No implementar (hasta que esté pedido por escrito en el SPEC o en la tarea):

- multi-médico, feriados, vacaciones, ausencias, teleconsulta, lista de espera ni reglas de cancelación por X horas
- autenticación o roles
- React Router u otra lib de rutas
- recordatorios (WhatsApp, SMS, email)
- pantallas finales, skeletons, flujos de loading/error “completos”
- persistir la agenda en `localStorage` (el servidor es la autoridad de los turnos)

No extraer componentes genéricos, no DRY agresivo y no optimizar rendimiento (`useMemo`, `React.memo`, etc.) sin que se pida o haya un problema medido.

## Dónde va el código

Usar las carpetas que ya existen. No crear un tercer frontend ni meter rutas de negocio en `server/src/index.ts`.

**Cliente (`client/src`)**

| Qué | Dónde | Ejemplo de nombre |
| --- | --- | --- |
| Vista de una ruta | `pages/` | `AgendaPage` |
| UI reutilizable | `components/` | `AppointmentList` |
| Hook | `hooks/` | `useAgenda` |
| Llamada HTTP | `services/` | `getAvailableSlots` |
| Tipo | `types/` | `Appointment` |

**Servidor (`server/src`)**

| Qué | Dónde |
| --- | --- |
| Rutas HTTP (prefijo `/api`) | `routes/` |
| Adaptar HTTP → servicio | `controllers/` |
| Reglas de aplicación | `services/` |
| Persistencia (cuando exista) | `models/` |
| Config | `config/` |
| Tipos | `types/` |

El client habla al API con `fetch` desde `services/`. El negocio de turnos no vive en el JSX.

## Estilo

- Componentes React: PascalCase (`AppointmentList`).
- Variables y funciones: camelCase (`getAvailableSlots`).
- Tipos e interfaces: PascalCase (`Appointment`).
- No usar `any`. Preferir tipos reales o `unknown`. No enmascarar con `as unknown as …`.
- Servidor: CommonJS (imports sin sufijo `.js`). Cliente: ESM (Vite). No “modernizar” el server a ESM por costumbre.

## Cómo trabajar

1. Leer el código que ya está y el SPEC, antes de proponer cambios.
2. Plan corto. Esperar aprobación. Después implementar solo lo aprobado.
3. Si el SPEC no autoriza la feature: el plan es el gap (una o dos frases). No rellenar archivos/componentes/riesgos/validaciones con “ninguno”. No recitar este archivo.
4. Si hay incremento en el SPEC: el plan lista archivos concretos y componentes de esa entrega. Nada más.
5. No `npm install` ni tocar `vite.config.ts` / configs de build sin consultar. Si se aprueba una dependencia, anotarla en el SPEC.
6. Verificar: client `http://localhost:5173`, API `http://localhost:4000`.

## Preguntar antes de seguir

Para el primer incremento, alcanza con dos cosas en el SPEC:

- quién hace **una** acción
- dónde se guardan los datos (memoria del server o una DB)

Auth, React Router y notificaciones quedan fuera hasta que esa historia los necesite. No pedirlos como prerrequisito de cualquier código.
