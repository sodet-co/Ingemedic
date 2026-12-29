import { ESTADOS_ENTREGA, ESTADO_OS_BORRADOR, ESTADO_OS_PROGRAMADA, ESTADO_OS_ENTREGADA, ESTADO_OS_EN_REPARTO, NO_ENTREGADO, visitaCambio, marcarEquiposEntregados } from '@/lib/entregas'
import { completarAccion, nombreVisita, NOMBRE_ACCION } from '@/lib/accionesPrestamo'
import { equiposConMantenimientoAbierto } from '@/lib/mantenimientos'
import { plantillasSugeridas } from '@/lib/actas/acciones'
import { leerDatosActa } from '@/lib/actas/campos'
import { formatear, hoyBogota } from '@/lib/fechas'

// Correcciones de la oficina a un préstamo o a una visita que ya existen:
// cambiar el repartidor o la fecha, pasarla a oficina, agregar equipos, corregir
// cliente/paciente, reabrir y deshacer. Cada una devuelve { error, ... }; quien
// llama registra la bitácora con detalle.descripcion y detalle.historial (lo que
// sale en el historial del préstamo, lib/historialPrestamo.js).
//
// `entrega` es la fila de entregas, o null si es la entrega del préstamo y nadie
// la ha iniciado (en ese caso los datos viven en ordenes_servicio).

const esEntregaPrestamo = entrega => !entrega || !entrega.tipo || entrega.tipo === 'entrega'
const idEstado = async (supabase, nombre) => (await supabase.from('estados_equipo').select('id').eq('nombre', nombre).maybeSingle()).data?.id || null
const cuando = iso => iso ? formatear(iso, { year: undefined, hour: '2-digit', minute: '2-digit' }) : 'sin fecha'
export const nombreDe = entrega => entrega ? nombreVisita(entrega) : NOMBRE_ACCION.prestamo

// La fila de una entrega del préstamo ya iniciada no se puede devolver a "por
// iniciar" (ese estado es no tener fila): queda cancelada, con el porqué, y el
// préstamo sigue por su lado.
async function reemplazarEntrega(supabase, { entrega, motivo, por, desde = 'oficina', estaba = 'en camino' }) {
  const cancelacion = {
    motivo, fecha: new Date().toISOString(), por: por ? { id: por.id || null, nombre: por.nombre || null } : null,
    desde, estaba, pedir_reprogramar: false, reemplazada: true,
  }
  return supabase.from('entregas')
    .update({ estado_id: ESTADOS_ENTREGA.Cancelada, datos: { ...(entrega.datos || {}), cancelacion } }).eq('id', entrega.id)
}

// ── Cambiar repartidor o fecha ──
// Sirve para cualquier visita pendiente. Si ya iba en camino vuelve a "Por
// iniciar". También es como el repartidor deshace un "Iniciar" por error (mismo
// repartidor y misma fecha, desde: 'repartidor').
export async function reprogramarVisita(supabase, { orden, entrega = null, repartidorId, fecha, por = null, desde = 'oficina' }) {
  if (!repartidorId) return { error: { message: 'Elige el repartidor' } }
  if (!fecha) return { error: { message: 'Elige la fecha y hora' } }
  if (entrega) {
    const cambio = await visitaCambio(supabase, entrega)
    if (cambio) return { error: cambio }
  }

  if (!esEntregaPrestamo(entrega)) {
    const { data, error } = await supabase.from('entregas').update({
      estado_id: ESTADOS_ENTREGA.NoIniciada, fecha_inicio: null, repartidor_id: repartidorId, fecha_programada: fecha,
    }).eq('id', entrega.id).select('*').single()
    return { data, error }
  }

  if (entrega) {
    const { error } = await reemplazarEntrega(supabase, { entrega, por, desde, motivo: desde === 'repartidor' ? 'Se inició por error' : 'La oficina cambió el repartidor o la fecha' })
    if (error) return { error }
  }
  const { data, error } = await supabase.from('ordenes_servicio')
    .update({ estado_id: ESTADO_OS_PROGRAMADA, repartidor_id: repartidorId, fecha_entrega: fecha })
    .eq('id', orden.id).in('estado_id', [ESTADO_OS_BORRADOR, ESTADO_OS_PROGRAMADA, ESTADO_OS_EN_REPARTO]).select('id')
  if (error) return { error }
  if (!data?.length) return { error: { message: 'El préstamo ya fue entregado o cerrado.' } }
  return { error: null }
}

// Frase de la bitácora y del historial para un cambio de repartidor o fecha
export function describirReprogramacion({ orden, entrega = null, antes, ahora }) {
  const nombre = nombreDe(entrega)
  const cambios = [
    antes.repartidor !== ahora.repartidor && `repartidor: ${antes.repartidor || 'sin asignar'} → ${ahora.repartidor}`,
    new Date(antes.fecha || 0).getTime() !== new Date(ahora.fecha).getTime() && `fecha: ${cuando(antes.fecha)} → ${cuando(ahora.fecha)}`,
    antes.enCamino && 'volvió a "Por iniciar"',
  ].filter(Boolean).join(' · ')
  return {
    codigo: orden.codigo, visita: nombre, antes, ahora,
    descripcion: `Cambió la ${nombre.toLowerCase()} del préstamo ${orden.codigo} · ${cambios || 'sin cambios'}`.replace('Cambió la cambio', 'Cambió el cambio'),
    historial: { tipo: 'programado', texto: `${nombre}: ${cambios || 'sin cambios'}` },
  }
}

// ── Era a domicilio y se hizo en la oficina ──
// Queda hecha hoy y sin firmas: se firma desde las Actas del préstamo.
export async function pasarAOficina(supabase, { orden, entrega = null, por = null }) {
  if (!esEntregaPrestamo(entrega)) {
    const { error } = await completarAccion(supabase, { entrega, orden, datos: {}, enOficina: true, observaciones: entrega.datos?.observaciones })
    return { error }
  }
  if (entrega) {
    const cambio = await visitaCambio(supabase, entrega)
    if (cambio) return { error: cambio }
    const { error } = await reemplazarEntrega(supabase, { entrega, por, motivo: 'Se entregó en la oficina' })
    if (error) return { error }
  }
  const { data, error } = await supabase.from('ordenes_servicio')
    .update({ estado_id: ESTADO_OS_ENTREGADA, repartidor_id: null, fecha_entrega: new Date().toISOString() })
    .eq('id', orden.id).in('estado_id', [ESTADO_OS_BORRADOR, ESTADO_OS_PROGRAMADA, ESTADO_OS_EN_REPARTO]).select('id')
  if (error) return { error }
  if (!data?.length) return { error: { message: 'El préstamo ya fue entregado o cerrado.' } }
  return marcarEquiposEntregados(supabase, orden.id)
}

// ── Agregar equipos a un préstamo ──
// Antes de entregarlo salen con la misma entrega (quedan "Reservado" y se suman
// los formatos que pida su tipo). Ya entregado, quedan prestados desde `fecha`
// (YYYY-MM-DD). En reparto no: el repartidor ya salió sin ellos.
export async function agregarEquipos(supabase, { orden, equipos, fecha = hoyBogota(), plantillas = [], equiposActuales = [] }) {
  const { data: actual, error: errOrden } = await supabase.from('ordenes_servicio').select('estado_id, cliente_id, paciente_id, plantillas_acta').eq('id', orden.id).single()
  if (errOrden) return { error: errOrden }
  const entregada = actual.estado_id === ESTADO_OS_ENTREGADA
  if (!entregada && ![ESTADO_OS_BORRADOR, ESTADO_OS_PROGRAMADA].includes(actual.estado_id)) {
    return { error: { message: 'Ahora no se le pueden agregar equipos: va en camino o ya se cerró.' } }
  }
  const ids = equipos.map(e => e.id)
  const { data: estados, error: errEst } = await supabase.from('equipos').select('codigo, estado:estados_equipo(nombre)').in('id', ids)
  if (errEst) return { error: errEst }
  const ocupados = (estados || []).filter(x => x.estado?.nombre !== 'Disponible')
  if (ocupados.length) return { error: { message: `Ya no está disponible: ${ocupados.map(x => x.codigo).join(', ')}` } }

  const { error } = await supabase.from('orden_equipos').insert(ids.map(equipo_id => ({ orden_id: orden.id, equipo_id, fecha_entrega: entregada ? fecha : null })))
  if (error) return { error }
  const { error: errEq } = await supabase.from('equipos').update({
    estado_id: await idEstado(supabase, entregada ? 'En préstamo' : 'Reservado'),
    paciente_actual_id: actual.paciente_id, cliente_actual_id: actual.cliente_id,
  }).in('id', ids)
  if (errEq) return { error: errEq }

  if (!entregada && actual.plantillas_acta?.length) {
    const nuevas = plantillasSugeridas(plantillas, actual.cliente_id, 'prestamo', [...equiposActuales, ...equipos])
    const todas = [...new Set([...actual.plantillas_acta, ...nuevas])]
    if (todas.length > actual.plantillas_acta.length) {
      const { error: errPl } = await supabase.from('ordenes_servicio').update({ plantillas_acta: todas }).eq('id', orden.id)
      if (errPl) return { error: errPl }
    }
  }
  return { error: null, entregada }
}

// ── Corregir cliente, paciente u observaciones ──
// Los equipos que siguen en el préstamo y sus visitas pasan al cliente/paciente
// nuevo. Las actas ya firmadas no cambian: son copia de lo que se firmó.
export async function editarPrestamo(supabase, { orden, clienteId, pacienteId, observaciones, plantillas = [], equiposActuales = [] }) {
  const cambioCliente = clienteId !== orden.cliente_id
  const cambioPaciente = (pacienteId || null) !== (orden.paciente_id || null)
  const entregada = orden.estado?.nombre === 'Entregada'
  const cambios = { cliente_id: clienteId, paciente_id: pacienteId || null, observaciones: observaciones?.trim() || null }
  if (cambioCliente && !entregada) cambios.plantillas_acta = plantillasSugeridas(plantillas, clienteId, 'prestamo', equiposActuales)
  if (cambioPaciente && !entregada) {
    // Lo escrito para los formatos del paciente anterior no sirve para el nuevo
    const d = leerDatosActa(orden.datos_acta)
    cambios.datos_acta = { ...d, edad: '', ciudad: '', recibe: leerDatosActa({}).recibe,
      valores: Object.fromEntries(Object.entries(d.valores).filter(([k]) => !/^(paciente|recibe|responsable)_/.test(k))) }
  }
  const { error } = await supabase.from('ordenes_servicio').update(cambios).eq('id', orden.id)
  if (error) return { error }
  if (cambioCliente) {
    const { error: errE } = await supabase.from('entregas').update({ cliente_id: clienteId }).eq('orden_id', orden.id)
    if (errE) return { error: errE }
  }
  if (cambioCliente || cambioPaciente) {
    const { data: abiertos, error: errA } = await supabase.from('orden_equipos').select('equipo_id').eq('orden_id', orden.id).is('fecha_devolucion', null)
    if (errA) return { error: errA }
    if (abiertos.length) {
      const { error: errEq } = await supabase.from('equipos')
        .update({ cliente_actual_id: clienteId, paciente_actual_id: pacienteId || null }).in('id', abiertos.map(a => a.equipo_id))
      if (errEq) return { error: errEq }
    }
  }
  return { error: null }
}

// ── Reabrir: devolver al préstamo equipos que se marcaron devueltos por error ──
// Un equipo cambiado, no recibido o eliminado no "vuelve": se agrega de nuevo.
const NO_VUELVE = new RegExp(`^(Cambiado por|${NO_ENTREGADO}|Equipo eliminado)`, 'i')
export const equiposQueVuelven = orden => (orden?.equipos || []).filter(oe => oe.fecha_devolucion && !NO_VUELVE.test(oe.observaciones_devolucion || ''))

export async function reabrirPrestamo(supabase, { orden, ordenEquipoIds }) {
  if (!ordenEquipoIds?.length) return { error: { message: 'Elige al menos un equipo' } }
  const [{ data: filas, error }, { data: entregas, error: errV }, { data: actual, error: errO }] = await Promise.all([
    supabase.from('orden_equipos').select('id, equipo_id, fecha_entrega, fecha_devolucion, equipo:equipos(codigo, activo, estado:estados_equipo(nombre))').eq('orden_id', orden.id),
    supabase.from('entregas').select('id').eq('orden_id', orden.id).eq('tipo', 'entrega').eq('estado_id', ESTADOS_ENTREGA.Completada),
    supabase.from('ordenes_servicio').select('estado_id, cliente_id, paciente_id').eq('id', orden.id).single(),
  ])
  if (error || errV || errO) return { error: error || errV || errO }
  const elegidas = filas.filter(f => ordenEquipoIds.includes(f.id) && f.fecha_devolucion)
  const ocupados = elegidas.filter(f => !f.equipo?.activo || f.equipo?.estado?.nombre !== 'Disponible')
  if (ocupados.length) return { error: { message: `No se puede: ${ocupados.map(f => `${f.equipo?.codigo} está ${f.equipo?.activo ? `"${f.equipo?.estado?.nombre}"` : 'eliminado'}`).join(', ')}` } }
  if (!elegidas.length) return { error: { message: 'Esos equipos ya están en el préstamo' } }

  // ¿Se alcanzó a entregar? Si no, vuelve a "Borrador" a esperar repartidor y fecha
  const entregado = actual.estado_id === ESTADO_OS_ENTREGADA || entregas.length > 0 || filas.some(f => f.fecha_entrega)
  const { error: errOe } = await supabase.from('orden_equipos').update({ fecha_devolucion: null, observaciones_devolucion: null }).in('id', elegidas.map(f => f.id))
  if (errOe) return { error: errOe }
  const { error: errEq } = await supabase.from('equipos').update({
    estado_id: await idEstado(supabase, entregado ? 'En préstamo' : 'Reservado'),
    cliente_actual_id: actual.cliente_id, paciente_actual_id: actual.paciente_id,
  }).in('id', elegidas.map(f => f.equipo_id))
  if (errEq) return { error: errEq }
  if (actual.estado_id !== ESTADO_OS_ENTREGADA) {
    const { error: errOrden } = await supabase.from('ordenes_servicio')
      .update(entregado ? { estado_id: ESTADO_OS_ENTREGADA } : { estado_id: ESTADO_OS_BORRADOR, fecha_entrega: null }).eq('id', orden.id)
    if (errOrden) return { error: errOrden }
  }
  return { error: null, entregado }
}

// ── Deshacer una entrega a domicilio registrada por error ──
// El préstamo vuelve a "Programada". Las actas firmadas no se borran: quedan
// aparte como anuladas (actas.accion = 'anulada') y al entregar se firman otras.
export function entregaDeshacible(orden) {
  if (orden?.estado?.nombre !== 'Entregada') return null
  // Si después se recogió, cambió o devolvió algo, la entrega sí se hizo
  if ((orden.visitas || []).some(v => v.tipo !== 'entrega' && v.estado?.nombre !== 'Cancelada')) return null
  if ((orden.equipos || []).some(oe => oe.fecha_devolucion && !(oe.observaciones_devolucion || '').startsWith(NO_ENTREGADO))) return null
  return (orden.visitas || []).find(v => v.tipo === 'entrega' && v.estado?.nombre === 'Completada') || null
}

export async function deshacerEntrega(supabase, { orden, motivo, por = null }) {
  const entrega = entregaDeshacible(orden)
  if (!entrega) return { error: { message: 'Esta entrega ya no se puede deshacer' } }
  if (!motivo?.trim()) return { error: { message: 'Escribe por qué se deshace' } }
  // Primero las actas: sin permiso de UPDATE, la BD no falla, solo no cambia nada
  const { data: firmadas, error: errF } = await supabase.from('actas').select('id').eq('orden_id', orden.id).eq('accion', 'prestamo')
  if (errF) return { error: errF }
  if (firmadas.length) {
    const { data: anuladas, error: errA } = await supabase.from('actas').update({ accion: 'anulada' }).in('id', firmadas.map(a => a.id)).select('id')
    if (errA) return { error: errA }
    if (anuladas.length < firmadas.length) return { error: { message: 'Falta el permiso para anular actas en la base de datos. No se cambió nada.' } }
  }
  const { data: tomada, error } = await supabase.from('ordenes_servicio')
    .update({ estado_id: ESTADO_OS_PROGRAMADA, recibido_por: null }).eq('id', orden.id).eq('estado_id', ESTADO_OS_ENTREGADA).select('id')
  if (error) return { error }
  if (!tomada?.length) return { error: { message: 'El préstamo cambió. Vuelve a abrirlo.' } }
  const { error: errE } = await reemplazarEntrega(supabase, { entrega, por, motivo: motivo.trim(), estaba: 'completada' })
  if (errE) return { error: errE }

  const { data: abiertos, error: errOe } = await supabase.from('orden_equipos')
    .update({ fecha_entrega: null }).eq('orden_id', orden.id).is('fecha_devolucion', null).select('equipo_id')
  if (errOe) return { error: errOe }
  const ids = abiertos.map(a => a.equipo_id)
  let enMant
  try { enMant = await equiposConMantenimientoAbierto(supabase, ids) } catch (e) { return { error: e } }
  const libres = ids.filter(id => !enMant.has(id))
  if (!libres.length) return { error: null }
  const { error: errEq } = await supabase.from('equipos').update({ estado_id: await idEstado(supabase, 'Reservado') }).in('id', libres)
  return { error: errEq || null }
}

// ── Desactivar un repartidor: lo que tiene pendiente ──
export async function pendientesDeRepartidor(supabase, repartidorId) {
  const [ordenes, entregas] = await Promise.all([
    supabase.from('ordenes_servicio').select('id, codigo, fecha_entrega').eq('repartidor_id', repartidorId).eq('estado_id', ESTADO_OS_PROGRAMADA),
    supabase.from('entregas').select('*, estado:estados_entrega(nombre), orden:ordenes_servicio(id, codigo, fecha_entrega)')
      .eq('repartidor_id', repartidorId).in('estado_id', [ESTADOS_ENTREGA.NoIniciada, ESTADOS_ENTREGA.EnProgreso]),
  ])
  if (ordenes.error || entregas.error) return { error: ordenes.error || entregas.error, lista: [] }
  return {
    error: null,
    lista: [
      ...ordenes.data.map(orden => ({ orden, entrega: null, fecha: orden.fecha_entrega })),
      ...entregas.data.filter(e => e.orden).map(e => ({ orden: e.orden, entrega: e, fecha: (esEntregaPrestamo(e) ? e.orden.fecha_entrega : e.fecha_programada) || e.fecha_inicio })),
    ],
  }
}

