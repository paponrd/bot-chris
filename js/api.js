import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
import { config } from './config.js'
import * as demo from './demo.js'

export const enDemo = new URLSearchParams(location.search).has('demo')
const sb = enDemo ? null : createClient(config.supabaseUrl, config.supabaseClave)

export async function sesion() {
  if (enDemo) return demo.sesion
  const { data } = await sb.auth.getSession()
  const u = data.session?.user
  if (!u) return null
  const d = u.user_metadata ?? {}
  return { nombre: d.custom_claims?.global_name ?? d.full_name ?? d.name ?? 'Tu cuenta', avatar: d.avatar_url ?? null }
}

export function entrar() {
  return sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: location.href.split('#')[0] } })
}

export async function salir() {
  if (enDemo) return location.replace(location.pathname)
  await sb.auth.signOut()
  location.reload()
}

export class SinPermiso extends Error {
  constructor(id) {
    super('no es admin')
    this.id = id
  }
}

export async function pedir(accion, datos = {}) {
  if (enDemo) return demo.pedir(accion, datos)
  const { data } = await sb.auth.getSession()
  const r = await fetch(`${config.supabaseUrl}/functions/v1/panel`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token ?? ''}`, apikey: config.supabaseClave },
    body: JSON.stringify({ accion, ...datos }),
  })
  const cuerpo = await r.json().catch(() => ({}))
  if (r.status === 403) throw new SinPermiso(cuerpo.tu_id)
  if (!r.ok) throw new Error(cuerpo.error ?? `El servidor respondió ${r.status}`)
  return cuerpo
}
