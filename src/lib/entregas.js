import { equiposConMantenimientoAbierto, liberarEquipos } from '@/lib/mantenimientos'
import { hoyBogota } from '@/lib/fechas'

// Lógica de negocio de entregas compartida entre la vista de admin (EntregasClient.js)
// y la vista simplificada de repartidor (EntregasRepartidorClient.js) — un solo lugar
// para "iniciar entrega" y "completar entrega" con firma, sin duplicar reglas.

export const ESTADOS_ENTREGA = {
  NoIniciada: '14b43a74-439d-4647-855e-4693339db133',
  EnProgreso: '00baf9e1-8e9d-4da5-b16d-acbfdf3b4354',
  Completada: 'b1f845f1-d69e-4ec8-985b-c7f27c50818c',
  Cancelada:  '76e2de2b-07e1-4165-8f8c-e9cedbe016e7',
}
export const ESTADO_OS_BORRADOR   = 'c0b30011-e902-437d-ab1b-b33f753a04d7'
export const ESTADO_OS_PROGRAMADA = '9430f8fe-008f-494e-ada5-3c667799b26c'
export const ESTADO_OS_ENTREGADA  = 'acafaf48-918e-4681-bf31-3111c218bcc9'
export const ESTADO_OS_EN_REPARTO = 'e87fa300-a4c7-4225-b618-faf162ccf7ef'

// Observación de un equipo que iba en la entrega y no se recibió (entrega parcial)
export const NO_ENTREGADO = 'No se entregó'

const SELECT_ENTREGA = `
  *,
  orden:ordenes_servicio(
    id, codigo, fecha_vigencia, fecha_entrega, observaciones, paciente_id, cliente_id,
    cliente:clientes(id, nombre, tipo_persona, nit_cc, direccion, telefono, municipio:municipios(nombre)),
    paciente:pacientes(id, nombre, direccion, telefono, ciudad),
    equipos:orden_equipos(id, equipo_id, fecha_devolucion, equipo:equipos(id, codigo, tipo_equipo:tipos_equipo(id, nombre, atributos))),
    plantillas:orden_plantillas(id, plantilla_id, firmado, firmado_por, firma_iniciales, fecha_firma, plantilla:plantillas_orden(id, nombre))
  ),
  cliente:clientes(id, nombre),
  repartidor:usuarios!entregas_repartidor_id_fkey(id, nombre),
  estado:estados_entrega(id, nombre)
`

// Una visita puede cambiar mientras alguien la tiene abierta en su celular (la
// oficina la reasigna, la cancela, la pasa a oficina). Antes de iniciarla,
// completarla o cancelarla se confirma en la BD que sigue pendiente y con el
// mismo repartidor. Devuelve un error ({ message }) o null.
export async function visitaCambio(supabase, entrega) {
  const { data, error } = await supabase.from('entregas').select('estado_id, repartidor_id').eq('id', entrega.id).maybeSingle()
  if (error) return error
  const pendiente = data && [ESTADOS_ENTREGA.NoIniciada, ESTADOS_ENTREGA.EnProgreso].includes(data.estado_id)
  const esperado = entrega.repartidor_id !== undefined ? entrega.repartidor_id : entrega.repartidor?.id
  if (!pendiente || (data.repartidor_id || null) !== (esperado || null)) {
    return { message: 'Esta visita cambió: la oficina la reasignó o la cerró. Vuelve a abrir la lista.' }
  }
  return null
}

// Los equipos que siguen en el préstamo quedan entregados: fecha de entrega en
// orden_equipos (sin ella no salen en "Equipos actuales" del cliente) y "En
// préstamo". Los que tienen un mantenimiento abierto siguen "En mantenimiento":
// al cerrarlo vuelven a "En préstamo" (ver lib/mantenimientos.js).
export async function marcarEquiposEntregados(supabase, ordenId, fecha = hoyBogota()) {
  const { data: abiertos, error } = await supabase.from('orden_equipos')
    .select('id, equipo_id, fecha_entrega').eq('orden_id', ordenId).is('fecha_devolucion', null)
  if (error) return { error }
  const sinFecha = (abiertos || []).filter(oe => !oe.fecha_entrega).map(oe => oe.id)
  if (sinFecha.length) {
    const { error: errFecha } = await supabase.from('orden_equipos').update({ fecha_entrega: fecha }).in('id', sinFecha)
    if (errFecha) return { error: errFecha }
  }
  const ids = (abiertos || []).map(oe => oe.equipo_id).filter(Boolean)
  if (!ids.length) return { error: null }
  const { data: estado } = await supabase.from('estados_equipo').select('id').eq('nombre', 'En préstamo').maybeSingle()
  if (!estado) return { error: { message: 'Falta el estado de equipo "En préstamo"' } }
  let enMant = new Set()
  try { enMant = await equiposConMantenimientoAbierto(supabase, ids) } catch { /* si falla la consulta, se sigue como antes */ }
  const aPrestamo = ids.filter(id => !enMant.has(id))
  if (!aPrestamo.length) return { error: null }
  const { error: errEstado } = await supabase.from('equipos').update({ estado_id: estado.id }).in('id', aPrestamo)
  return { error: errEstado || null }
}

// Pasa una orden "Programada" a "En reparto" y crea su fila de entrega.
// El código se genera contando el total real de entregas en BD (no el tamaño de
// la lista local) — importante porque el repartidor solo ve SUS entregas filtradas,
// y contar sobre esa lista parcial produciría códigos duplicados entre repartidores.
export async function crearEntrega(supabase, orden) {
  const { count } = await supabase.from('entregas').select('id', { count: 'exact', head: true })
  const codigo = `ENT-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(3, '0')}`

  // Solo si sigue "Programada" y con este repartidor (la oficina pudo cambiarla)
  let q = supabase.from('ordenes_servicio')
    .update({ estado_id: ESTADO_OS_EN_REPARTO })
    .eq('id', orden.id).eq('estado_id', ESTADO_OS_PROGRAMADA)
  if (orden.repartidor?.id) q = q.eq('repartidor_id', orden.repartidor.id)
  const { data: tomada, error: errOrden } = await q.select('id')
  if (errOrden) return { data: null, error: errOrden }
  if (!tomada?.length) return { data: null, error: { message: 'Esta entrega cambió: la oficina la reasignó o ya se inició. Vuelve a abrir la lista.' } }

  const res = await supabase.from('entregas').insert({
    codigo,
    orden_id:         orden.id,
    cliente_id:       orden.cliente?.id,
    repartidor_id:    orden.repartidor?.id || null,
    tipo:             'entrega',
    estado_id:        ESTADOS_ENTREGA.EnProgreso,
    fecha_asignacion: new Date().toISOString(),
    fecha_inicio:     new Date().toISOString(),
  }).select(SELECT_ENTREGA).single()
  // Sin la fila de entrega el préstamo quedaría "En reparto" sin nadie que lo complete
  if (res.error) await supabase.from('ordenes_servicio').update({ estado_id: ESTADO_OS_PROGRAMADA }).eq('id', orden.id)
  return res
}

// Marca una entrega como completada: guarda firma + quién recibe, aplica la misma
// firma a todos los documentos de la orden, pasa la orden a "Entregada" y el/los
// equipo(s) de "Reservado" a "En préstamo".
// parcial: { fuera: [{ orden_equipo_id, equipo_id, codigo }], motivo } — equipos que
// no se recibieron: salen del préstamo y vuelven a estar disponibles.
export async function finalizarEntrega(supabase, { entrega, recibidoPor, firma, observaciones, parcial = null }) {
  const cambio = await visitaCambio(supabase, entrega)
  if (cambio) return { error: cambio }
  const ahora    = new Date().toISOString()
  const inicio   = entrega.fecha_inicio ? new Date(entrega.fecha_inicio) : new Date()
  const duracion = Math.round((new Date() - inicio) / 60000)

  const { error } = await supabase.from('entregas').update({
    estado_id:        ESTADOS_ENTREGA.Completada,
    recibido_por:     recibidoPor,
    firma_iniciales:  firma,
    observaciones:    observaciones || null,
    fecha_completada: ahora,
    duracion_minutos: duracion,
    ...(parcial?.fuera?.length ? { datos: { ...(entrega.datos || {}), parcial } } : {}),
  }).eq('id', entrega.id)
  if (error) return { error }

  if (parcial?.fuera?.length) {
    const { error: errFuera } = await supabase.from('orden_equipos')
      .update({ fecha_devolucion: hoyBogota(), observaciones_devolucion: `${NO_ENTREGADO} — ${parcial.motivo}` })
      .in('id', parcial.fuera.map(x => x.orden_equipo_id))
    if (errFuera) return { error: errFuera }
    const { data: disponible } = await supabase.from('estados_equipo').select('id').eq('nombre', 'Disponible').maybeSingle()
    const { error: errLiberar } = await liberarEquipos(supabase, parcial.fuera.map(x => x.equipo_id), disponible?.id)
    if (errLiberar) return { error: errLiberar }
  }

  // La misma firma se aplica a todos los documentos de la orden
  const docs = entrega.orden?.plantillas || []
  let erroresFirma = 0
  for (const doc of docs) {
    const { error: errFirma } = await supabase.from('orden_plantillas').update({
      firmado:         true,
      firmado_por:     recibidoPor,
      firma_iniciales: firma,
      fecha_firma:     ahora,
    }).eq('id', doc.id)
    if (errFirma) { erroresFirma++; console.error('Error guardando firma:', errFirma) }
  }

  await supabase.from('ordenes_servicio')
    .update({ estado_id: ESTADO_OS_ENTREGADA, recibido_por: recibidoPor })
    .eq('id', entrega.orden?.id)

  // Fecha de entrega y "En préstamo" — paciente_actual_id/cliente_actual_id ya
  // quedaron asignados al crear la orden. Los devueltos o cambiados no se tocan.
  const { error: errEquipos } = await marcarEquiposEntregados(supabase, entrega.orden?.id)
  if (errEquipos) return { error: errEquipos }

  return {
    error: null,
    erroresFirma,
    cambios: {
      estado:           { id: ESTADOS_ENTREGA.Completada, nombre: 'Completada' },
      recibido_por:      recibidoPor,
      fecha_completada:  ahora,
      duracion_minutos:  duracion,
      observaciones:     observaciones || null,
    },
  }
}
