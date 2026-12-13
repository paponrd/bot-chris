export const sesion = { nombre: 'Admin de prueba', avatar: null }

const hace = min => new Date(Date.now() - min * 60000).toISOString()

const datos = {
  ajustes: {
    guild_id: '100',
    canal_directo: '201',
    rol_directo: '303',
    kick_activo: true,
    kick_usuario: 'chrisabso',
    kick_mensaje: '{rol} ¡Chris está en directo en Kick! Cae por aquí 👇',
    tiktok_activo: true,
    tiktok_usuario: 'chris_abso',
    tiktok_mensaje: '{rol} ¡Chris se conectó a TikTok Live! 👇',
    canal_logs: '205',
    avisar_por_md: true,
    canal_sugerencias: '203',
    canal_clips: '204',
    color: '5b21b6',
    ticket_categoria: '400',
    rol_soporte: '301',
    niveles_activo: true,
    canal_niveles: null,
    rol_panel: '301',
    canal_registro: '205',
    canal_bienvenida: '201',
    mensaje_bienvenida: '¡Bienvenido {usuario} a **{servidor}**! Ya somos {miembros}. Pásate por las reglas y saluda 👋',
    mensaje_despedida: '',
    rol_entrada: null,
    canal_destacados: null,
    estrellas_minimas: 3,
    canal_cumples: null,
    roles_equipo: ['301'],
    canal_anuncios: '202',
    rol_anuncios: null,
    rol_sorteos: null,
    canal_juegos: null,
    canal_encuestas: null,
    redes: [
      { nombre: 'Kick', url: 'https://kick.com/chrisabso' },
      { nombre: 'TikTok', url: 'https://www.tiktok.com/@chris_abso' },
    ],
  },
  estado: [
    { plataforma: 'kick', en_vivo: true, titulo: 'LIMPIATE VEN', desde: hace(47), fin: null, revisado: hace(0.4), error: null },
    { plataforma: 'tiktok', en_vivo: false, titulo: 'NOCHE DE JUTICIA', desde: null, fin: hace(1500), revisado: hace(0.4), error: null },
  ],
  paneles: [
    {
      id: 'a1', titulo: 'Elige tus avisos', descripcion: 'Pulsa un botón para ponerte o quitarte el rol.', canal_id: '202', mensaje_id: '9',
      roles: [{ id: '303', etiqueta: 'Avisos de directo', emoji: '🔴' }, { id: '304', etiqueta: 'Roblox', emoji: '🎮' }, { id: '305', etiqueta: 'Smash', emoji: '🥊' }],
    },
  ],
  sanciones: [
    { id: 4, usuario_id: '5001', usuario_nombre: 'lalo_rd809', moderador_nombre: 'mod_uno', accion: 'silenciar', minutos: 60, motivo: 'spam de enlaces', creado: hace(35) },
    { id: 3, usuario_id: '5002', usuario_nombre: 'pepito.gamer', moderador_nombre: 'mod_uno', accion: 'advertir', minutos: null, motivo: 'insultos en el chat', creado: hace(300) },
    { id: 2, usuario_id: '5003', usuario_nombre: 'cuenta_nueva22', moderador_nombre: 'mod_dos', accion: 'banear', minutos: null, motivo: 'estafa de nitro', creado: hace(2900) },
  ],
  propuestas: [
    { id: 12, tipo: 'clip', autor_nombre: 'fan_del_bagre', texto: 'cuando se cae del puente y culpa al lag', enlace: 'https://kick.com/chrisabso/clips/ejemplo', estado: 'abierta', a_favor: 23, en_contra: 0, creado: hace(90) },
    { id: 11, tipo: 'sugerencia', autor_nombre: 'mika_09', texto: 'Un torneo de Smash con los del server los viernes', enlace: null, estado: 'abierta', a_favor: 41, en_contra: 6, creado: hace(400) },
    { id: 10, tipo: 'sugerencia', autor_nombre: 'nachito', texto: 'Jugar Doors con la cámara volteada', enlace: null, estado: 'aceptada', a_favor: 30, en_contra: 2, creado: hace(3000) },
    { id: 9, tipo: 'sugerencia', autor_nombre: 'random_1', texto: 'Hacer stream de 24 horas', enlace: null, estado: 'rechazada', a_favor: 8, en_contra: 19, creado: hace(5000) },
  ],
  admins: [
    { discord_id: '771796568201625690', nombre: 'Elijah' },
  ],
  servidor: {
    conectado: true,
    id: '100',
    nombre: 'Server de Chris',
    icono: null,
    canales: [
      { id: '200', nombre: 'general' }, { id: '201', nombre: 'avisos-directo' }, { id: '202', nombre: 'roles' },
      { id: '203', nombre: 'sugerencias' }, { id: '204', nombre: 'clips' }, { id: '205', nombre: 'registro-mods' }, { id: '206', nombre: 'counting' },
    ],
    categorias: [{ id: '400', nombre: 'SOPORTE' }, { id: '401', nombre: 'TEXTO' }],
    roles: [
      { id: '300', nombre: 'Chris', color: '#53fc18', asignable: false },
      { id: '301', nombre: 'Mods', color: '#fe2c55', asignable: false },
      { id: '302', nombre: 'El Pana', color: null, asignable: false },
      { id: '303', nombre: 'Avisos', color: '#f0b232', asignable: true },
      { id: '304', nombre: 'Roblox', color: '#3ba55d', asignable: true },
      { id: '305', nombre: 'Smash', color: '#5865f2', asignable: true },
      { id: '306', nombre: 'Minecraft', color: null, asignable: true },
      { id: '100', nombre: '@everyone', color: null, asignable: false },
    ],
  },
  sorteos: [
    { id: 2, premio: 'Nitro de 1 mes', canal_id: '201', ganadores: 1, terminado: false, termina: new Date(Date.now() + 5 * 3600000).toISOString() },
    { id: 1, premio: 'Skin de Fortnite', canal_id: '201', ganadores: 2, terminado: true, termina: hace(3000) },
  ],
  tickets: [
    { id: 3, usuario_id: '5004', usuario_nombre: 'mika_09', motivo: 'No me sale el rol de Roblox al pulsar el botón', abierto: true, creado: hace(20) },
    { id: 2, usuario_id: '5005', usuario_nombre: 'nachito', motivo: 'Alguien me está mandando enlaces raros por MD', abierto: false, cerrado_por: 'mod_uno', creado: hace(900), cerrado: hace(840) },
  ],
  conteo: { canal_id: '206', numero: 137, record: 412 },
  niveles: [
    { usuario_id: '5004', nombre: 'mika_09', xp: 4210, mensajes: 205 },
    { usuario_id: '5005', nombre: 'nachito', xp: 2980, mensajes: 151 },
    { usuario_id: '5001', nombre: 'lalo_rd809', xp: 1320, mensajes: 66 },
  ],
  invitacion: '#',
}

const espera = () => new Promise(listo => setTimeout(listo, 250))

export async function pedir(accion, d) {
  await espera()
  if (accion === 'resumen') return structuredClone(datos)
  if (accion === 'guardar_ajustes') Object.assign(datos.ajustes, d.cambios)
  if (accion === 'guardar_panel') {
    const panel = { ...d.panel, id: d.panel.id ?? crypto.randomUUID(), mensaje_id: '9' }
    datos.paneles = [...datos.paneles.filter(p => p.id !== panel.id), panel]
    return panel
  }
  if (accion === 'borrar_panel') datos.paneles = datos.paneles.filter(p => p.id !== d.id)
  if (accion === 'probar_aviso') return { deteccion: 'Modo demo: no se mandó nada a Discord.' }
  if (accion === 'publicar_tickets' || accion === 'publicar_anuncio') return { ok: true }
  if (accion === 'crear_sorteo') return { id: Date.now(), premio: d.premio, canal_id: d.canal_id, ganadores: d.ganadores, terminado: false, termina: new Date(Date.now() + d.minutos * 60000).toISOString() }
  if (accion === 'estado_propuesta') datos.propuestas.find(p => p.id === d.id).estado = d.estado
  if (accion === 'admin_agregar') datos.admins.push({ discord_id: d.discord_id, nombre: 'Nuevo admin' })
  if (accion === 'admin_quitar') datos.admins = datos.admins.filter(a => a.discord_id !== d.discord_id)
  return { ok: true }
}
