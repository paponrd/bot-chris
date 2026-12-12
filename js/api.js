import { config } from './config.js'
import * as demo from './demo.js'

export const enDemo = new URLSearchParams(location.search).has('demo')
const CLAVE = 'el-pana-sesion'

const decodificar = parte => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parte.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))

function tomarDelEnlace() {
  const m = location.hash.match(/entrar=([\w.-]+)/)
  if (!m) return
  localStorage.setItem(CLAVE, m[1])
  history.replaceState(null, '', location.pathname + location.search)
}

function token() {
  tomarDelEnlace()
  const t = localStorage.getItem(CLAVE)
  if (!t) return null
  try {
    if (decodificar(t.split('.')[0]).exp > Date.now()) return t
  } catch {
    // enlace roto: se trata como si no hubiera sesión
  }
  localStorage.removeItem(CLAVE)
  return null
}

export async function sesion() {
  if (enDemo) return demo.sesion
  const t = token()
  if (!t) return null
  const d = decodificar(t.split('.')[0])
  return { nombre: d.nombre, avatar: d.avatar }
}

export function salir() {
  if (enDemo) return location.replace(location.pathname)
  localStorage.removeItem(CLAVE)
  location.reload()
}

export class Caducado extends Error {}

export async function pedir(accion, datos = {}) {
  if (enDemo) return demo.pedir(accion, datos)
  const r = await fetch(`${config.supabaseUrl}/functions/v1/panel`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token() ?? ''}`, apikey: config.supabaseClave },
    body: JSON.stringify({ accion, ...datos }),
  })
  const cuerpo = await r.json().catch(() => ({}))
  if (r.status === 401) {
    localStorage.removeItem(CLAVE)
    throw new Caducado(cuerpo.error)
  }
  if (!r.ok) throw new Error(cuerpo.error ?? `El servidor respondió ${r.status}`)
  return cuerpo
}
