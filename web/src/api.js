// Cliente de la API REST. Todas las rutas son relativas (/api/...): en Docker las
// reenvía nginx a la API y en desarrollo las reenvía Vite.

const KEY = 'consumo_sesion'

export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null
  } catch {
    return null
  }
}
export function guardarSesion(s) {
  localStorage.setItem(KEY, JSON.stringify(s))
}
export function borrarSesion() {
  localStorage.removeItem(KEY)
}

let alExpirar = () => {}
export function onSesionExpirada(fn) {
  alExpirar = fn
}

export async function api(ruta, { method = 'GET', body } = {}) {
  const s = leerSesion()
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (s?.token) headers.Authorization = `Bearer ${s.token}`
  const r = await fetch(ruta, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined })
  const datos = await r.json().catch(() => ({}))
  if (r.status === 401 && ruta !== '/api/auth/login') {
    alExpirar()
  }
  if (!r.ok) {
    const e = new Error(datos.error || `Error ${r.status}`)
    e.status = r.status
    throw e
  }
  return datos
}

export const login = (username, password) => api('/api/auth/login', { method: 'POST', body: { username, password } })
