import { Caducado, enDemo, pedir, salir, sesion } from './api.js'

const $ = sel => document.querySelector(sel)
const $$ = sel => [...document.querySelectorAll(sel)]

function h(etiqueta, atributos = {}, ...hijos) {
  const el = document.createElement(etiqueta)
  for (const [k, v] of Object.entries(atributos)) {
    if (v === false || v == null) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k === 'class') el.className = v
    else if (k in el && k !== 'list') el[k] = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...hijos.flat(Infinity).filter(x => x != null && x !== false))
  return el
}

let datos
let guardado
let borrador
let vistaActual = 'kick'
let filtro = 'todas'

const tiempo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
function haceCuanto(fecha) {
  const seg = (new Date(fecha).getTime() - Date.now()) / 1000
  const tramos = [[60, 'second'], [3600, 'minute', 60], [86400, 'hour', 3600], [604800, 'day', 86400], [Infinity, 'week', 604800]]
  for (const [tope, unidad, div = 1] of tramos) if (Math.abs(seg) < tope) return tiempo.format(Math.round(seg / div), unidad)
}
function duracion(desde) {
  const min = Math.round((Date.now() - new Date(desde).getTime()) / 60000)
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`
}

let temporizador
function avisar(texto, tipo = 'ok') {
  const el = $('#aviso')
  el.textContent = texto
  el.dataset.tipo = tipo
  el.classList.add('visible')
  clearTimeout(temporizador)
  temporizador = setTimeout(() => el.classList.remove('visible'), tipo === 'error' ? 6000 : 3200)
}

async function conBoton(boton, tarea, textoOcupado = 'Un momento…') {
  const antes = boton.textContent
  boton.disabled = true
  boton.textContent = textoOcupado
  try {
    return await tarea()
  } catch (e) {
    avisar(e.message, 'error')
  } finally {
    boton.disabled = false
    boton.textContent = antes
  }
}

function mostrar(id) {
  for (const p of $$('.pantalla, .panel')) p.hidden = p.id !== id
}

const nombreCanal = id => datos.servidor.canales?.find(c => c.id === id)?.nombre
const rol = id => datos.servidor.roles?.find(r => r.id === id)

function opcionesCanal(seleccion = '', vacio = '— Ninguno —') {
  return [h('option', { value: '' }, vacio), ...(datos.servidor.canales ?? []).map(c => h('option', { value: c.id, selected: c.id === seleccion }, `# ${c.nombre}`))]
}

function rellenarListas() {
  const roles = (datos.servidor.roles ?? []).filter(r => r.id !== datos.servidor.id)
  const listas = {
    canales: () => opcionesCanal(),
    'canales-libre': () => opcionesCanal('', '— Elige un canal —'),
    categorias: () => [h('option', { value: '' }, '— Sin categoría —'), ...(datos.servidor.categorias ?? []).map(c => h('option', { value: c.id }, c.nombre))],
    'roles-mencion': () => [
      h('option', { value: '' }, '— No mencionar a nadie —'),
      h('option', { value: datos.servidor.id ?? '' }, '@everyone (todo el servidor)'),
      ...roles.map(r => h('option', { value: r.id }, `@${r.nombre}`)),
    ],
    'roles-equipo': () => [h('option', { value: '' }, '— Solo los admins —'), ...roles.map(r => h('option', { value: r.id }, `@${r.nombre}`))],
    'roles-entrada': () => [h('option', { value: '' }, '— Ninguno —'), ...roles.map(r => h('option', { value: r.id }, `@${r.nombre}`))],
    'roles-panel': () => [h('option', { value: '' }, '— Solo «Administrar servidor» —'), ...roles.map(r => h('option', { value: r.id }, `@${r.nombre}`))],
  }
  for (const select of $$('select[data-lista]')) {
    select.replaceChildren(...listas[select.dataset.lista]())
    if (select.dataset.ajuste) select.value = borrador[select.dataset.ajuste] ?? ''
  }
}

function pintarAjustes() {
  for (const el of $$('[data-ajuste]')) {
    const clave = el.dataset.ajuste
    if (el.tagName === 'SELECT') {
      if (!el.dataset.lista) el.value = String(borrador[clave] ?? '')
      continue
    }
    if (el.type === 'checkbox') el.checked = !!borrador[clave]
    else if (el.type === 'color') el.value = `#${borrador.color}`
    else el.value = borrador[clave] ?? ''
  }
  rellenarListas()
  pintarEquipo()
  pintarRedes()
  pintarVista()
  revisarCambios()
}

function leerCampo(el) {
  const clave = el.dataset.ajuste
  if (el.type === 'checkbox') borrador[clave] = el.checked
  else if (el.type === 'color') borrador.color = el.value.replace('#', '')
  else if (el.tagName === 'SELECT' && !el.dataset.lista) borrador[clave] = Number(el.value)
  else if (el.tagName === 'SELECT') borrador[clave] = el.value || null
  else borrador[clave] = el.value
  if (clave.endsWith('_mensaje')) vistaActual = clave.split('_')[0]
  pintarVista()
  revisarCambios()
}

function cambios() {
  return Object.fromEntries(Object.entries(borrador).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(guardado[k])))
}

function revisarCambios() {
  const hay = Object.keys(cambios()).length > 0
  const barra = $('#barra-guardar')
  if (hay && barra.hidden) {
    barra.hidden = false
    requestAnimationFrame(() => barra.classList.add('visible'))
  } else if (!hay) {
    barra.classList.remove('visible')
    barra.hidden = true
  }
}

async function guardar() {
  const lista = cambios()
  const redesMalas = (lista.redes ?? []).filter(r => !r.nombre.trim() || !/^https?:\/\/\S+\.\S+/.test(r.url.trim()))
  if (redesMalas.length) return avisar('Cada red necesita un nombre y un enlace que empiece por https://', 'error')
  if (lista.redes) lista.redes = lista.redes.map(r => ({ nombre: r.nombre.trim(), url: r.url.trim() }))
  for (const k of ['kick_usuario', 'tiktok_usuario']) if (k in lista) lista[k] = lista[k].trim().replace(/^@/, '')
  await conBoton($('#b-guardar'), async () => {
    await pedir('guardar_ajustes', { cambios: lista })
    guardado = structuredClone({ ...guardado, ...lista })
    borrador = structuredClone(guardado)
    pintarAjustes()
    avisar('Cambios guardados.')
  }, 'Guardando…')
}

function deshacer() {
  borrador = structuredClone(guardado)
  pintarAjustes()
}

function pintarCabecera(yo) {
  const sesionEl = $('#sesion')
  const foto = yo.avatar ? h('img', { src: yo.avatar, alt: '', width: 28, height: 28 }) : h('span', { class: 'inicial', 'aria-hidden': 'true' }, yo.nombre[0])
  sesionEl.replaceChildren(foto, h('span', { class: 'nombre' }, yo.nombre), h('button', { class: 'boton enlace', type: 'button', onclick: salir }, 'Salir'))
}

function pintarDirectoMini() {
  const vivos = datos.estado.filter(e => e.en_vivo)
  const el = $('#directo-mini')
  el.hidden = !vivos.length
  el.replaceChildren(h('span', { class: 'punto', 'aria-hidden': 'true' }), `En directo en ${vivos.map(e => e.plataforma === 'kick' ? 'Kick' : 'TikTok').join(' y ')}`)
}

function pintarEstados() {
  for (const e of datos.estado) {
    const el = $(`[data-estado="${e.plataforma}"]`)
    if (!el) continue
    el.dataset.vivo = e.en_vivo
    if (e.error) {
      el.dataset.vivo = 'error'
      el.textContent = `No se pudo comprobar: ${e.error}`
    } else if (e.en_vivo) {
      el.textContent = `En directo desde hace ${duracion(e.desde)}${e.titulo ? ` · ${e.titulo}` : ''}`
    } else {
      el.textContent = e.fin ? `Sin directo. El último acabó ${haceCuanto(e.fin)}.` : 'Sin directo ahora mismo.'
    }
    if (e.revisado) el.title = `Revisado ${haceCuanto(e.revisado)}`
  }
}

function pintarVista() {
  const p = vistaActual
  for (const b of $$('[data-vista]')) b.setAttribute('aria-selected', b.dataset.vista === p)
  const plantilla = borrador[`${p}_mensaje`] ?? ''
  const usuario = borrador[`${p}_usuario`] || '…'
  const enlace = p === 'kick' ? `https://kick.com/${usuario}` : `https://www.tiktok.com/@${usuario}/live`
  const estado = datos.estado.find(e => e.plataforma === p)
  const titulo = estado?.titulo || 'Título del directo'
  const r = borrador.rol_directo ? (borrador.rol_directo === datos.servidor.id ? { nombre: 'everyone' } : rol(borrador.rol_directo)) : null

  const partes = plantilla.split(/(\{rol\}|\{titulo\}|\{enlace\})/)
  const texto = partes.map(t => {
    if (t === '{rol}') return r ? h('span', { class: 'mencion' }, `@${r.nombre}`) : null
    if (t === '{titulo}') return titulo
    if (t === '{enlace}') return h('span', { class: 'enlace-dc' }, enlace)
    return t
  })
  const nombre = p === 'kick' ? 'Kick' : 'TikTok Live'
  $('#vista-previa').replaceChildren(
    h('img', { class: 'avatar-dc', src: 'img/el-pana.png', alt: '', width: 40, height: 40 }),
    h('div', { class: 'cuerpo-dc' },
      h('p', { class: 'autor-dc' }, h('strong', {}, 'El Pana'), h('span', { class: 'etiqueta-app' }, 'APP'), h('span', { class: 'hora-dc' }, 'hoy a las 21:04')),
      h('p', { class: 'texto-dc' }, texto),
      h('div', { class: `embed-dc ${p}` },
        h('p', { class: 'embed-autor' }, `En directo en ${nombre}`),
        h('p', { class: 'embed-titulo' }, titulo),
        h('div', { class: 'embed-imagen', 'aria-hidden': 'true' }, h('span', {}, 'Portada del directo')),
      ),
      h('span', { class: 'boton-dc' }, `Ver en ${nombre}`, h('span', { 'aria-hidden': 'true' }, ' ↗')),
    ),
  )
}

function pintarArranque() {
  const s = datos.servidor
  const caja = $('#arranque')
  if (!s.conectado && s.opciones?.length) {
    const select = h('select', { id: 'elegir-servidor' }, s.opciones.map(g => h('option', { value: g.id }, g.nombre)))
    caja.replaceChildren(h('div', { class: 'arranque' },
      h('h2', {}, 'Elige el servidor de Chris'),
      h('p', {}, 'El bot ya está dentro. Dile cuál es el servidor que tiene que manejar.'),
      h('div', { class: 'fila' }, select, h('button', {
        class: 'boton principal', type: 'button', onclick: e => conBoton(e.target, async () => {
          await pedir('guardar_ajustes', { cambios: { guild_id: select.value } })
          await cargar()
        }),
      }, 'Usar este servidor')),
    ))
  } else if (!s.conectado) {
    caja.replaceChildren(h('div', { class: 'arranque' },
      h('h2', {}, 'Primero, mete el bot en el servidor'),
      h('p', {}, s.error ? `No llego al servidor: ${s.error}. Vuelve a invitar al bot o revisa sus permisos.` : 'Tiene que hacerlo alguien con permiso de «Administrar servidor» (Chris o un admin). Después recarga esta página.'),
      h('a', { class: 'boton principal', href: datos.invitacion, target: '_blank', rel: 'noopener' }, 'Invitar al bot'),
    ))
  } else {
    const falta = [
      !guardado.canal_directo && ['directo', 'el canal de los avisos de directo'],
      !guardado.canal_logs && ['moderacion', 'el canal de registro de moderación'],
      !guardado.canal_sugerencias && ['propuestas', 'el canal de sugerencias'],
      !guardado.canal_clips && ['propuestas', 'el canal de clips'],
    ].filter(Boolean)
    caja.replaceChildren(falta.length ? h('div', { class: 'arranque suave' },
      h('p', {}, h('strong', {}, `Conectado a ${s.nombre}. `), 'Falta elegir: ', falta.map(([sec, txt], i) => [i ? (i === falta.length - 1 ? ' y ' : ', ') : '', h('a', { href: `#${sec}` }, txt)]), '.'),
    ) : '')
  }
  for (const el of $$('.seccion select, .seccion input, .seccion textarea, .seccion button')) el.disabled = !s.conectado && !el.closest('#s-redes')
}

function pintarRedes() {
  const lista = $('#lista-redes')
  lista.replaceChildren(...borrador.redes.map((r, i) => h('div', { class: 'fila red' },
    h('label', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Nombre'), h('input', {
      type: 'text', value: r.nombre, maxLength: 40, oninput: e => { borrador.redes[i].nombre = e.target.value; revisarCambios() },
    })),
    h('label', { class: 'campo ancho' }, h('span', { class: 'etiqueta' }, 'Enlace'), h('input', {
      type: 'url', value: r.url, spellcheck: false, oninput: e => { borrador.redes[i].url = e.target.value; revisarCambios() },
    })),
    h('button', { class: 'boton peligro', type: 'button', 'aria-label': `Quitar ${r.nombre || 'red'}`, onclick: () => { borrador.redes.splice(i, 1); pintarRedes(); revisarCambios() } }, 'Quitar'),
  )))
  $('#b-nueva-red').hidden = borrador.redes.length >= 5
}

function pintarPaneles() {
  const lista = $('#lista-paneles')
  if (!datos.paneles.length) {
    lista.replaceChildren(h('p', { class: 'vacio' }, 'Todavía no hay paneles. Un buen primero: «Avisos de directo», para que cada uno elija si quiere que lo mencionen cuando Chris abre directo.'))
    return
  }
  lista.replaceChildren(...datos.paneles.map(p => h('article', { class: 'tarjeta-panel' },
    h('div', {},
      h('h3', {}, p.titulo),
      h('p', { class: 'nota' }, nombreCanal(p.canal_id) ? `En #${nombreCanal(p.canal_id)}` : 'Su canal ya no existe'),
      h('ul', { class: 'chips' }, p.roles.map(r => h('li', { style: rol(r.id)?.color ? `--chip:${rol(r.id).color}` : '' }, r.emoji ? `${r.emoji} ` : '', r.etiqueta))),
    ),
    h('div', { class: 'acciones' },
      h('button', { class: 'boton', type: 'button', onclick: () => abrirEditor(p) }, 'Editar'),
      h('button', {
        class: 'boton peligro', type: 'button', onclick: e => {
          if (!confirm(`¿Borrar el panel «${p.titulo}»? También se borra su mensaje en Discord.`)) return
          conBoton(e.target, async () => {
            await pedir('borrar_panel', { id: p.id })
            datos.paneles = datos.paneles.filter(x => x.id !== p.id)
            pintarPaneles()
            avisar('Panel borrado.')
          })
        },
      }, 'Borrar'),
    ),
  )))
}

function abrirEditor(panel) {
  const form = $('#editor-panel')
  const p = structuredClone(panel ?? { titulo: 'Elige tus roles', descripcion: 'Pulsa un botón para ponerte o quitarte el rol. Púlsalo otra vez para quitarlo.', canal_id: '', roles: [] })
  const asignables = (datos.servidor.roles ?? []).filter(r => r.id !== datos.servidor.id)

  const filaRol = (r, i) => h('div', { class: 'fila rol' },
    h('label', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Rol'),
      h('select', { onchange: e => { r.id = e.target.value; if (!r.etiqueta) r.etiqueta = rol(r.id)?.nombre ?? ''; pintar() } },
        h('option', { value: '' }, '— Elige un rol —'),
        asignables.map(x => h('option', { value: x.id, disabled: !x.asignable, selected: x.id === r.id }, x.asignable ? x.nombre : `${x.nombre} (el bot no puede darlo)`)))),
    h('label', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Texto del botón'), h('input', { type: 'text', value: r.etiqueta, maxLength: 80, oninput: e => { r.etiqueta = e.target.value } })),
    h('label', { class: 'campo corto' }, h('span', { class: 'etiqueta' }, 'Emoji'), h('input', { type: 'text', value: r.emoji ?? '', maxLength: 8, placeholder: '🎮', oninput: e => { r.emoji = e.target.value.trim() } })),
    h('button', { class: 'boton peligro', type: 'button', 'aria-label': 'Quitar este rol', onclick: () => { p.roles.splice(i, 1); pintar() } }, 'Quitar'),
  )

  function pintar() {
    form.replaceChildren(...[
      h('h2', {}, panel ? 'Editar panel de roles' : 'Nuevo panel de roles'),
      h('label', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Título'), h('input', { type: 'text', value: p.titulo, maxLength: 200, required: true, oninput: e => { p.titulo = e.target.value } })),
      h('label', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Descripción'), h('textarea', { rows: 2, maxLength: 1000, value: p.descripcion, oninput: e => { p.descripcion = e.target.value } })),
      h('label', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Canal donde se publica'), h('select', { required: true, onchange: e => { p.canal_id = e.target.value } }, opcionesCanal(p.canal_id, '— Elige un canal —'))),
      h('h3', {}, 'Botones'),
      p.roles.length ? p.roles.map(filaRol) : h('p', { class: 'vacio' }, 'Añade al menos un rol.'),
      p.roles.length < 25 && h('button', { class: 'boton', type: 'button', onclick: () => { p.roles.push({ id: '', etiqueta: '', emoji: '' }); pintar() } }, 'Añadir rol'),
      asignables.some(x => !x.asignable) && h('p', { class: 'ayuda' }, 'Los roles marcados «el bot no puede darlo» están por encima del rol del bot. Para usarlos, en Ajustes del servidor → Roles, arrastra «El Pana» por encima de ellos.'),
      h('div', { class: 'acciones' },
        h('button', { class: 'boton principal', type: 'submit' }, panel ? 'Guardar y actualizar en Discord' : 'Publicar en Discord'),
        h('button', { class: 'boton enlace', type: 'button', onclick: cerrarEditor }, 'Cancelar'),
      ),
    ].flat().filter(Boolean))
  }

  form.onsubmit = e => {
    e.preventDefault()
    const roles = p.roles.filter(r => r.id).map(r => ({ ...r, etiqueta: r.etiqueta.trim() || rol(r.id)?.nombre || 'Rol' }))
    if (new Set(roles.map(r => r.id)).size !== roles.length) return avisar('Hay un rol repetido.', 'error')
    conBoton(e.submitter, async () => {
      const nuevo = await pedir('guardar_panel', { panel: { ...p, roles } })
      datos.paneles = [...datos.paneles.filter(x => x.id !== nuevo.id), nuevo]
      cerrarEditor()
      pintarPaneles()
      avisar(panel ? 'Panel actualizado en Discord.' : 'Panel publicado en Discord.')
    }, 'Publicando…')
  }

  pintar()
  form.hidden = false
  $('#b-nuevo-panel').hidden = true
  form.querySelector('input').focus()
}

function cerrarEditor() {
  $('#editor-panel').hidden = true
  $('#b-nuevo-panel').hidden = false
}

const ACCION = {
  advertir: 'Advertencia', silenciar: 'Silencio', expulsar: 'Expulsión', banear: 'Baneo', desbanear: 'Desbaneo',
}
const DURACION = { 5: '5 min', 10: '10 min', 60: '1 hora', 360: '6 horas', 1440: '1 día', 10080: '1 semana' }

function pintarSanciones() {
  const lista = $('#lista-sanciones')
  if (!datos.sanciones.length) {
    lista.replaceChildren(h('p', { class: 'vacio' }, 'Sin sanciones todavía. Cuando un mod use /advertir, /silenciar, /expulsar o /banear, aparecerá aquí.'))
    return
  }
  lista.replaceChildren(h('ol', { class: 'registro' }, datos.sanciones.map(s => h('li', { 'data-accion': s.accion },
    h('span', { class: 'accion' }, ACCION[s.accion], s.minutos ? ` · ${DURACION[s.minutos] ?? `${s.minutos} min`}` : ''),
    h('span', { class: 'quien' }, h('strong', {}, s.usuario_nombre ?? s.usuario_id), h('code', {}, s.usuario_id)),
    h('span', { class: 'motivo' }, s.motivo || 'Sin motivo'),
    h('span', { class: 'nota' }, `${s.moderador_nombre} · ${haceCuanto(s.creado)}`),
  ))))
}

const ESTADO = { abierta: 'Sin decidir', aceptada: 'Aceptada', rechazada: 'Descartada' }

function pintarPropuestas() {
  for (const b of $$('[data-filtro]')) b.setAttribute('aria-pressed', b.dataset.filtro === filtro)
  const vistas = datos.propuestas.filter(p => filtro === 'todas' || p.tipo === filtro || p.estado === filtro)
  const lista = $('#lista-propuestas')
  if (!vistas.length) {
    lista.replaceChildren(h('p', { class: 'vacio' }, datos.propuestas.length ? 'Nada con este filtro.' : 'Todavía nadie ha mandado nada. En cuanto alguien use /sugerir o /clip, saldrá aquí.'))
    return
  }
  const cambiar = (p, estado) => e => conBoton(e.target, async () => {
    await pedir('estado_propuesta', { id: p.id, estado })
    p.estado = estado
    pintarPropuestas()
    avisar(estado === 'abierta' ? 'Votación reabierta.' : `Marcada como ${ESTADO[estado].toLowerCase()}. Su mensaje en Discord ya lo dice.`)
  })
  lista.replaceChildren(...vistas.map(p => h('article', { class: 'propuesta', 'data-estado': p.estado },
    h('div', { class: 'votos', 'aria-label': `${p.a_favor} a favor, ${p.en_contra} en contra` },
      h('strong', {}, p.a_favor), p.tipo === 'sugerencia' && h('span', {}, `−${p.en_contra}`)),
    h('div', { class: 'cuerpo' },
      h('p', { class: 'nota' }, `${p.tipo === 'clip' ? 'Clip' : 'Sugerencia'} #${p.id} · ${p.autor_nombre} · ${haceCuanto(p.creado)}`),
      h('p', { class: 'texto' }, p.texto || 'Sin descripción'),
      p.enlace && h('a', { href: p.enlace, target: '_blank', rel: 'noopener noreferrer' }, 'Ver el clip'),
    ),
    h('div', { class: 'acciones' },
      h('span', { class: 'estado' }, ESTADO[p.estado]),
      p.estado === 'abierta'
        ? [h('button', { class: 'boton', type: 'button', onclick: cambiar(p, 'aceptada') }, 'Aceptar'), h('button', { class: 'boton enlace', type: 'button', onclick: cambiar(p, 'rechazada') }, 'Descartar')]
        : h('button', { class: 'boton enlace', type: 'button', onclick: cambiar(p, 'abierta') }, 'Reabrir'),
    ),
  )))
}

function pintarTickets() {
  const lista = $('#lista-tickets')
  if (!datos.tickets.length) {
    lista.replaceChildren(h('p', { class: 'vacio' }, 'Todavía no hay tickets. Publica el botón en un canal (por ejemplo #soporte) y la gente ya puede abrirlos.'))
    return
  }
  lista.replaceChildren(h('ol', { class: 'registro' }, datos.tickets.map(t => h('li', { 'data-accion': t.abierto ? 'abierto' : 'cerrado' },
    h('span', { class: 'accion' }, `#${t.id} · ${t.abierto ? 'Abierto' : 'Cerrado'}`),
    h('span', { class: 'quien' }, h('strong', {}, t.usuario_nombre ?? t.usuario_id), h('code', {}, t.usuario_id)),
    h('span', { class: 'motivo' }, t.motivo || 'Sin motivo'),
    h('span', { class: 'nota' }, t.abierto ? `Abierto ${haceCuanto(t.creado)}` : `Lo cerró ${t.cerrado_por ?? 'alguien'} ${haceCuanto(t.cerrado)}`),
  ))))
}

function pintarActividades() {
  const c = datos.conteo
  $('#estado-conteo').textContent = c?.canal_id
    ? `En #${nombreCanal(c.canal_id) ?? 'un canal borrado'} van por el ${c.numero}. Récord: ${c.record}.`
    : 'Todavía no hay canal de counting.'
  const select = $('#form-conteo select')
  if (c?.canal_id) select.value = c.canal_id
  const lista = $('#lista-niveles')
  if (!datos.niveles.length) {
    lista.replaceChildren(h('p', { class: 'vacio' }, 'Nadie tiene XP todavía. En cuanto la gente hable en el server, aparecerá aquí.'))
    return
  }
  lista.replaceChildren(h('ol', { class: 'registro' }, datos.niveles.map((f, k) => h('li', {},
    h('span', { class: 'accion' }, `#${k + 1}`),
    h('span', { class: 'quien' }, h('strong', {}, f.nombre ?? f.usuario_id), h('code', {}, f.usuario_id)),
    h('span', { class: 'motivo' }, `${f.xp} XP · ${f.mensajes} mensajes con XP`),
  ))))
}

function pintarEquipo() {
  const roles = (datos.servidor.roles ?? []).filter(r => r.id !== datos.servidor.id)
  const elegidos = borrador.roles_equipo ?? []
  if (!roles.length) {
    $('#lista-equipo').replaceChildren(h('p', { class: 'vacio' }, 'Aparecerán los roles cuando el bot esté en el server.'))
    return
  }
  $('#lista-equipo').replaceChildren(...roles.map(r => h('label', { class: 'interruptor' },
    h('input', {
      type: 'checkbox', checked: elegidos.includes(r.id), onchange: e => {
        const lista = (borrador.roles_equipo ?? []).filter(id => id !== r.id)
        borrador.roles_equipo = e.target.checked ? [...lista, r.id] : lista
        revisarCambios()
      },
    }),
    h('span', { style: r.color ? `color:${r.color}` : '' }, `@${r.nombre}`),
  )))
}

function pintarSorteos() {
  const lista = $('#lista-sorteos')
  if (!datos.sorteos.length) {
    lista.replaceChildren(h('p', { class: 'vacio' }, 'Todavía no hay sorteos.'))
    return
  }
  lista.replaceChildren(h('ol', { class: 'registro' }, datos.sorteos.map(s => {
    const abierto = !s.terminado
    return h('li', { 'data-accion': abierto ? 'abierto' : 'cerrado' },
      h('span', { class: 'accion' }, abierto ? `Acaba ${new Date(s.termina).toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' })}` : 'Terminado'),
      h('span', { class: 'quien' }, h('strong', {}, s.premio), h('code', {}, `#${nombreCanal(s.canal_id) ?? 'canal borrado'}`)),
      h('span', { class: 'motivo' }, `${s.ganadores} ganador${s.ganadores === 1 ? '' : 'es'}`),
      abierto && h('button', {
        class: 'boton enlace', type: 'button', onclick: e => {
          if (!confirm(`¿Terminar ya el sorteo de «${s.premio}»? El bot elige ganador en menos de un minuto.`)) return
          conBoton(e.target, async () => {
            await pedir('terminar_sorteo', { id: s.id })
            avisar('Hecho. En menos de un minuto el bot anuncia al ganador.')
          })
        },
      }, 'Terminar ya'),
    )
  })))
}

function pintarAdmins() {
  $('#lista-admins').replaceChildren(h('ul', { class: 'admins' }, datos.admins.map(a => h('li', {},
    h('strong', {}, a.nombre ?? 'Sin nombre'), h('code', {}, a.discord_id),
    datos.admins.length > 1 && h('button', {
      class: 'boton peligro', type: 'button', onclick: e => {
        if (!confirm(`¿Quitarle el acceso al panel a ${a.nombre}?`)) return
        conBoton(e.target, async () => {
          await pedir('admin_quitar', { discord_id: a.discord_id })
          datos.admins = datos.admins.filter(x => x.discord_id !== a.discord_id)
          pintarAdmins()
        })
      },
    }, 'Quitar'),
  ))))
}

function irA(seccion) {
  const valida = $$('.seccion').some(s => s.dataset.seccion === seccion) ? seccion : 'directo'
  for (const s of $$('.seccion')) s.hidden = s.dataset.seccion !== valida
  for (const a of $$('.secciones a')) a.toggleAttribute('aria-current', a.dataset.seccion === valida)
  const titulo = $(`#s-${valida} h1`)
  if (a11yFoco && titulo) {
    titulo.tabIndex = -1
    titulo.focus({ preventScroll: true })
  }
  window.scrollTo({ top: 0 })
}
let a11yFoco = false

async function cargar() {
  datos = await pedir('resumen')
  guardado = structuredClone(datos.ajustes)
  borrador = structuredClone(guardado)
  pintarDirectoMini()
  pintarEstados()
  pintarAjustes()
  pintarArranque()
  pintarPaneles()
  pintarSanciones()
  pintarPropuestas()
  pintarTickets()
  pintarActividades()
  pintarSorteos()
  pintarAdmins()
}

function enlazar() {
  for (const el of $$('[data-ajuste]')) el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', () => leerCampo(el))
  for (const b of $$('[data-vista]')) b.addEventListener('click', () => { vistaActual = b.dataset.vista; pintarVista() })
  for (const b of $$('[data-filtro]')) b.addEventListener('click', () => { filtro = b.dataset.filtro; pintarPropuestas() })
  for (const b of $$('[data-probar]')) b.addEventListener('click', () => {
    if (Object.keys(cambios()).length) return avisar('Guarda los cambios antes de probar el aviso.', 'error')
    conBoton(b, async () => {
      const r = await pedir('probar_aviso', { plataforma: b.dataset.probar })
      avisar(`Aviso de prueba enviado a #${nombreCanal(guardado.canal_directo) ?? 'el canal'}. ${r.deteccion}`)
    }, 'Enviando…')
  })
  $('#b-guardar').addEventListener('click', guardar)
  $('#b-deshacer').addEventListener('click', deshacer)
  $('#b-nuevo-panel').addEventListener('click', () => abrirEditor(null))
  $('#b-nueva-red').addEventListener('click', () => {
    borrador.redes.push({ nombre: '', url: 'https://' })
    pintarRedes()
    revisarCambios()
    $('#lista-redes .red:last-child input').focus()
  })
  $('#form-tickets').addEventListener('submit', e => {
    e.preventDefault()
    const canal = e.target.canal_id.value
    if (!canal) return avisar('Elige el canal donde va el botón.', 'error')
    if (Object.keys(cambios()).length) return avisar('Guarda los cambios antes de publicar el botón.', 'error')
    conBoton(e.submitter, async () => {
      await pedir('publicar_tickets', { canal_id: canal })
      avisar(`Botón publicado en #${nombreCanal(canal) ?? 'el canal'}.`)
    }, 'Publicando…')
  })
  $('#form-conteo').addEventListener('submit', e => {
    e.preventDefault()
    const canal = e.target.canal_id.value
    if (!canal) return avisar('Elige el canal del counting.', 'error')
    if (!confirm(`¿Usar #${nombreCanal(canal)} para el counting? El número vuelve a 1.`)) return
    conBoton(e.submitter, async () => {
      await pedir('conteo_canal', { canal_id: canal })
      datos.conteo = { ...(datos.conteo ?? { record: 0 }), canal_id: canal, numero: 0 }
      pintarActividades()
      avisar(`Counting activado en #${nombreCanal(canal)}. El bot ya puso las reglas.`)
    }, 'Guardando…')
  })
  $('#b-apagar-conteo').addEventListener('click', e => {
    if (!datos.conteo?.canal_id) return avisar('El counting ya está apagado.')
    if (!confirm('¿Apagar el counting? El bot dejará de contar en ese canal.')) return
    conBoton(e.target, async () => {
      await pedir('conteo_canal', { canal_id: null })
      datos.conteo = { ...datos.conteo, canal_id: null, numero: 0 }
      pintarActividades()
      avisar('Counting apagado.')
    })
  })
  $('#form-anuncio').addEventListener('submit', e => {
    e.preventDefault()
    const f = e.target
    const datosAnuncio = { titulo: f.titulo.value.trim(), texto: f.texto.value.trim(), imagen: f.imagen.value.trim(), mencion: f.mencion.value, canal_id: borrador.canal_anuncios }
    if (!datosAnuncio.titulo || !datosAnuncio.texto) return avisar('El anuncio necesita título y texto.', 'error')
    if (!datosAnuncio.canal_id) return avisar('Elige arriba el canal de anuncios (y guarda).', 'error')
    if (datosAnuncio.mencion === 'everyone' && !confirm('Vas a mencionar a TODO el server con @everyone. ¿Seguro?')) return
    conBoton(e.submitter, async () => {
      await pedir('publicar_anuncio', datosAnuncio)
      f.reset()
      avisar(`Anuncio publicado en #${nombreCanal(datosAnuncio.canal_id)}.`)
    }, 'Publicando…')
  })
  $('#form-sorteo').addEventListener('submit', e => {
    e.preventDefault()
    const f = e.target
    const premio = f.premio.value.trim()
    if (!premio) return avisar('Escribe qué se sortea.', 'error')
    if (!f.canal_id.value) return avisar('Elige el canal del sorteo.', 'error')
    conBoton(e.submitter, async () => {
      const s = await pedir('crear_sorteo', { premio, canal_id: f.canal_id.value, minutos: Number(f.minutos.value), ganadores: Number(f.ganadores.value) })
      datos.sorteos = [s, ...datos.sorteos]
      pintarSorteos()
      f.premio.value = ''
      avisar(`Sorteo publicado en #${nombreCanal(s.canal_id)}.`)
    }, 'Publicando…')
  })
  $('#form-admin').addEventListener('submit', e => {
    e.preventDefault()
    const campo = e.target.discord_id
    conBoton(e.submitter, async () => {
      await pedir('admin_agregar', { discord_id: campo.value })
      campo.value = ''
      datos = { ...datos, admins: (await pedir('resumen')).admins }
      pintarAdmins()
      avisar('Admin añadido. Ya puede escribir /panel en el servidor para entrar.')
    })
  })
  addEventListener('hashchange', () => { a11yFoco = true; irA(location.hash.slice(1)) })
  addEventListener('beforeunload', e => { if (borrador && Object.keys(cambios()).length) e.preventDefault() })
}

async function arrancar() {
  const yo = await sesion()
  if (!yo) return mostrar('p-entrar')
  pintarCabecera(yo)
  try {
    await cargar()
  } catch (e) {
    if (e instanceof Caducado) {
      $('#sesion').replaceChildren()
      $('#texto-entrar').textContent = `${e.message || 'Tu enlace caducó.'}`
      return mostrar('p-entrar')
    }
    $('#texto-error').textContent = e.message
    return mostrar('p-error')
  }
  enlazar()
  mostrar('p-panel')
  irA(location.hash.slice(1))
  if (enDemo) avisar('Modo demo: datos de ejemplo, nada llega a Discord.')
  setInterval(async () => {
    try {
      const nuevo = await pedir('resumen')
      datos.estado = nuevo.estado
      pintarDirectoMini()
      pintarEstados()
    } catch {
      // si falla una vez no pasa nada, se reintenta en el siguiente
    }
  }, 60000)
}

arrancar()
