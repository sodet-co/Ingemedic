import { hoyBogota, sumarDias, formatear } from '@/lib/fechas'
import { estaVencida, diasParaVencer } from '@/lib/vigencia'
import { proximaRecarga, visitaPorReprogramar, visitaAtrasada, recargaProgramada, nombreVisita } from '@/lib/accionesPrestamo'
import { ESTADOS_ENTREGA, ESTADO_OS_PROGRAMADA } from '@/lib/entregas'

// Motor de reglas de atención — cada regla sabe consultar sus propios
// candidatos y filtrarlos con precisión (ver crearReglaVigencia). Agregar
// una regla nueva es agregar un objeto al arreglo REGLAS_ATENCION; nada
// más del dashboard, PanelAtencion ni BuzonNovedades necesita cambiar,
// leen el arreglo genéricamente.
//
// Las alertas se calculan en cada llamada a consulta() — nunca se guardan
// como filas. Si el equipo vuelve o la orden se extiende, la próxima
// consulta ya no la trae; no hay estado que se desincronice.

// estados_orden: excluir Finalizada y Cancelada de cualquier regla de
// vigencia — una orden en esos estados ya no está "en préstamo" activo.
const ESTADO_FINALIZADA = '45383dd9-7f9a-426d-830e-d093f105bef9'
const ESTADO_CANCELADA  = '6a595a41-89b1-4ab0-a1c3-9dec15a099ef'

const SELECT_ORDEN_ATENCION = `
  id, codigo, fecha_vigencia,
  cliente:clientes(id, nombre),
  paciente:pacientes(id, nombre),
  estado:estados_orden(id, nombre),
  equipos:orden_equipos(
    id, equipo_id, fecha_devolucion,
    equipo:equipos(id, codigo, tipo_equipo:tipos_equipo(id, nombre, atributos))
  )
`

// Claves pospuestas de esta regla que siguen vigentes (hasta > ahora).
// La clave es "<regla_id>:<orden_id>" — el prefijo aísla el pospuesto de
// una regla del de otra sobre la misma orden.
async function idsPospuestos(supabase, reglaId) {
  const prefijo = `${reglaId}:`
  const { data, error } = await supabase.from('atencion_pospuestas')
    .select('clave')
    .like('clave', `${prefijo}%`)
    .gt('hasta', new Date().toISOString())
  if (error) { console.error(`[atencion.js] Error consultando pospuestos de ${reglaId}:`, error.message); return [] }
  return (data || []).map(p => p.clave.slice(prefijo.length))
}

// Trae las órdenes con fecha_vigencia <= `hasta`, activas y no pospuestas.
// El filtro de fecha en la BD es deliberadamente amplio (una cota superior
// simple); el corte exacto lo aplica cada regla con estaVencida()/
// diasParaVencer() de src/lib/vigencia.js, para no poder nunca desacordar
// con el badge "Vencida" que ya usa esas mismas funciones en Préstamos.
async function ordenesConVigenciaHasta(supabase, { reglaId, hasta }) {
  const excluidos = await idsPospuestos(supabase, reglaId)
  let q = supabase.from('ordenes_servicio')
    .select(SELECT_ORDEN_ATENCION)
    .not('fecha_vigencia', 'is', null)
    .not('estado_id', 'in', `(${ESTADO_FINALIZADA},${ESTADO_CANCELADA})`)
    .lte('fecha_vigencia', hasta)
    .order('fecha_vigencia', { ascending: true })
  if (excluidos.length > 0) q = q.not('id', 'in', `(${excluidos.join(',')})`)
  const { data, error } = await q
  if (error) { console.error(`[atencion.js] Error consultando ${reglaId}:`, error.message); return [] }
  return data || []
}

function crearReglaVigencia({ id, titulo, severidad, hasta, filtroPreciso }) {
  return {
    id, titulo, severidad,
    acciones: ['recoger', 'extender', 'posponer'],
    // limite acota cuántas filas de detalle se devuelven — el conteo (ver
    // contarRegla) pide un limite alto porque en este dominio (préstamos
    // activos) el universo de candidatos ya es chico por sí solo.
    async consulta(supabase, { limite = 20 } = {}) {
      const candidatas = await ordenesConVigenciaHasta(supabase, { reglaId: id, hasta: hasta() })
      return candidatas.filter(filtroPreciso).slice(0, limite)
    },
  }
}

// Préstamos con recarga cada X días a los que ya les toca (o mañana) y no
// tienen una recarga programada (lib/accionesPrestamo.js → proximaRecarga)
const reglaRecargas = {
  id: 'recargas_pendientes', titulo: 'Recargas por hacer', severidad: 'media', acciones: ['recargar', 'posponer'],
  async consulta(supabase, { limite = 20 } = {}) {
    const excluidos = await idsPospuestos(supabase, 'recargas_pendientes')
    const { data, error } = await supabase.from('ordenes_servicio')
      .select(`${SELECT_ORDEN_ATENCION}, fecha_entrega, recarga_cada_dias, ultima_recarga,
        visitas:entregas(id, tipo, datos, estado:estados_entrega(nombre))`)
      .not('recarga_cada_dias', 'is', null)
      .not('estado_id', 'in', `(${ESTADO_FINALIZADA},${ESTADO_CANCELADA})`)
    if (error) { console.error('[atencion.js] Error consultando recargas_pendientes:', error.message); return [] }
    const limiteDia = sumarDias(hoyBogota(), 1)
    return (data || [])
      .filter(o => !excluidos.includes(o.id))
      .filter(o => !recargaProgramada(o))
      .map(o => ({ ...o, _proxima: proximaRecarga(o) }))
      .filter(o => o._proxima && o._proxima.slice(0, 10) <= limiteDia)
      .sort((a, b) => a._proxima.localeCompare(b._proxima))
      .slice(0, limite)
  },
}

// Visitas a domicilio que no se pudieron hacer (las canceló el repartidor, o la
// oficina cerró la pregunta sin decidir) y esperan que la oficina decida si se
// reprograman. Sale de entregas.datos.cancelacion (lib/accionesPrestamo.js →
// cancelarVisita, visitaPorReprogramar): deja de salir al reprogramarla o al
// decir que no. Un ítem por préstamo, con la visita en _visita.
const reglaVisitasCanceladas = {
  id: 'visitas_canceladas', titulo: 'Visitas canceladas por reprogramar', severidad: 'alta', acciones: ['reprogramar', 'no_reprogramar'],
  etiqueta: o => `${nombreVisita(o._visita)} cancelada`,
  detalle: o => `“${o._visita?.datos?.cancelacion?.motivo || ''}”`,
  irA: o => `/ordenes?abrir=${o.id}`,
  async consulta(supabase, { limite = 20 } = {}) {
    const { data: canceladas, error } = await supabase.from('entregas').select('orden_id')
      .eq('estado_id', ESTADOS_ENTREGA.Cancelada)
      .eq('datos->cancelacion->>pedir_reprogramar', 'true')
    if (error) { console.error('[atencion.js] Error consultando visitas_canceladas:', error.message); return [] }
    const ids = [...new Set((canceladas || []).map(c => c.orden_id).filter(Boolean))]
    if (!ids.length) return []
    const { data, error: errOrdenes } = await supabase.from('ordenes_servicio')
      .select(`${SELECT_ORDEN_ATENCION}, visitas:entregas(id, codigo, tipo, modo, datos, fecha_creacion, fecha_programada,
        estado:estados_entrega(nombre), repartidor:usuarios!entregas_repartidor_id_fkey(id, nombre))`)
      .in('id', ids)
    if (errOrdenes) { console.error('[atencion.js] Error consultando visitas_canceladas:', errOrdenes.message); return [] }
    return (data || [])
      .map(o => ({ ...o, _visita: visitaPorReprogramar(o) }))
      .filter(o => o._visita)
      .sort((a, b) => new Date(b._visita.datos.cancelacion.fecha) - new Date(a._visita.datos.cancelacion.fecha))
      .slice(0, limite)
  },
}

// Visitas que se pasaron de la hora sin iniciarse, o que llevan horas "en camino"
// (lib/accionesPrestamo.js → visitaAtrasada). Un ítem por préstamo, con la más
// atrasada en _atraso. Deja de salir al iniciarla, completarla o cambiarle la fecha.
const reglaVisitasAtrasadas = {
  id: 'visitas_atrasadas', titulo: 'Visitas atrasadas', severidad: 'alta', acciones: ['reasignar'],
  etiqueta: o => tituloAtraso(o._atraso),
  detalle: o => textoAtraso(o._atraso),
  irA: o => `/ordenes?abrir=${o.id}`,
  async consulta(supabase, { limite = 20 } = {}) {
    const ahora = new Date().toISOString()
    const [programadas, visitas] = await Promise.all([
      supabase.from('ordenes_servicio').select('id').eq('estado_id', ESTADO_OS_PROGRAMADA).lt('fecha_entrega', ahora),
      supabase.from('entregas').select('orden_id').in('estado_id', [ESTADOS_ENTREGA.NoIniciada, ESTADOS_ENTREGA.EnProgreso]),
    ])
    const err = programadas.error || visitas.error
    if (err) { console.error('[atencion.js] Error consultando visitas_atrasadas:', err.message); return [] }
    const ids = [...new Set([...(programadas.data || []).map(o => o.id), ...(visitas.data || []).map(v => v.orden_id)].filter(Boolean))]
    if (!ids.length) return []
    const { data, error } = await supabase.from('ordenes_servicio')
      .select(`${SELECT_ORDEN_ATENCION}, fecha_entrega, repartidor:usuarios!ordenes_servicio_repartidor_id_fkey(id, nombre),
        visitas:entregas(id, tipo, modo, datos, fecha_programada, fecha_inicio,
          estado:estados_entrega(nombre), repartidor:usuarios!entregas_repartidor_id_fkey(id, nombre))`)
      .in('id', ids)
    if (error) { console.error('[atencion.js] Error consultando visitas_atrasadas:', error.message); return [] }
    return (data || [])
      .map(o => ({ ...o, _atraso: visitaAtrasada(o) }))
      .filter(o => o._atraso)
      .sort((a, b) => new Date(a._atraso.desde) - new Date(b._atraso.desde))
      .slice(0, limite)
  },
}

// "Era para el 28 dic, 10:00 a. m. · Juan Pérez" / "En camino desde el …"
export const tituloAtraso = a => a && `${a.nombre} ${a.nombre.startsWith('Cambio') ? 'atrasado' : 'atrasada'}`
export const textoAtraso = a => a && [
  `${a.enCamino ? 'En camino desde el' : 'Era para el'} ${formatear(a.desde, { year: undefined, hour: '2-digit', minute: '2-digit' })}`,
  a.repartidor || 'sin repartidor',
].join(' · ')

export const REGLAS_ATENCION = [
  reglaVisitasAtrasadas,
  reglaVisitasCanceladas,
  crearReglaVigencia({
    id: 'prestamos_vencidos',
    titulo: 'Préstamos vencidos',
    severidad: 'alta',
    hasta: () => hoyBogota(),
    filtroPreciso: estaVencida,
  }),
  crearReglaVigencia({
    id: 'prestamos_por_vencer',
    titulo: 'Préstamos por vencer',
    severidad: 'media',
    hasta: () => sumarDias(hoyBogota(), 7),
    filtroPreciso: o => !estaVencida(o) && diasParaVencer(o) <= 7,
  }),
  reglaRecargas,
]

export async function contarRegla(supabase, regla) {
  const items = await regla.consulta(supabase, { limite: 500 })
  return items.length
}

// Clave para atencion_pospuestas — un solo lugar de verdad para el formato
// "<regla_id>:<orden_id>" que usan tanto la exclusión de consulta() como
// el upsert al posponer desde PanelAtencion/BuzonNovedades.
export function clavePospuesto(reglaId, ordenId) {
  return `${reglaId}:${ordenId}`
}
