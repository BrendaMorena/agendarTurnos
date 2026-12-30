const configuredUrl: unknown = import.meta.env.VITE_API_URL

export const API_BASE_URL =
  typeof configuredUrl === 'string' && configuredUrl.trim().length > 0
    ? configuredUrl.trim().replace(/\/+$/, '')
    : 'http://localhost:4000/api'
