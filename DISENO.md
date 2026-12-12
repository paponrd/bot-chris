# Plan de diseño del panel

**Brief**
- Qué es: el panel de ajustes del bot de Discord del server de ChrisAbso.
- Para quién: Chris, Elijah y los mods. De noche, a menudo con el directo abierto al lado, a veces desde el móvil.
- Acción principal: dejar los avisos de directo funcionando (canal, rol y mensaje) y comprobarlo con "Probar aviso".
- Material real: la foto de perfil de Chris en Kick, los canales y roles reales del servidor, el estado real del directo.
- Referencia: los ajustes del servidor de Discord, que todos los admins ya conocen (barra de secciones a la izquierda, barra de "cambios sin guardar" abajo). Se toma el patrón, no la identidad.

**Tesis visual**: la consola de un streamer, oscura, con el verde de Kick y el rosa de TikTok usados solo donde hablan de su plataforma.

**Paleta**
- carbón `#101211` (fondo)
- pizarra `#191c1a` (zonas de formulario)
- hueso `#e8ebe5` (texto)
- niebla `#959e97` (texto secundario)
- kick `#53fc18` (acento principal; botones y en directo)
- tiktok `#fe2c55` (solo lo de TikTok y lo peligroso: banear, quitar)

**Letra**: Onest para todo; JetBrains Mono para IDs y variables como `{rol}`.

**Layout**
```
[foto Chris] Bot de Chris          ● Kick en directo   [tú · salir]
┌───────────┬──────────────────────────────────────────────┐
│ Directo   │ Avisos de directo                            │
│ Roles     │ Canal · rol                                  │
│ Moderación│ Kick  [switch] usuario  mensaje  │ vista     │
│ Propuestas│ TikTok [switch] ...              │ previa    │
│ Redes     │                                              │
└───────────┴──────────────────────────────────────────────┘
          [ Tienes cambios sin guardar   Deshacer  Guardar ]
```
En móvil la barra de secciones pasa arriba, en una fila desplazable.

**Momento firmado**: la vista previa del aviso, que imita un mensaje de Discord y se reescribe mientras tecleas el mensaje.

**Movimiento**: solo la barra de cambios sin guardar (sube desde abajo) y el punto de "en directo" (late). Nada más.

**Prueba del gemelo**: el patrón de Discord sale de lo que el admin ya conoce, no de mi gusto; los dos colores salen de las plataformas de Chris; la vista previa solo tiene sentido en este panel.
