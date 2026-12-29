import { devolverEquipo, cambiarEquipo } from '@/lib/prestamos'
import { ESTADOS_ENTREGA, ESTADO_OS_BORRADOR, visitaCambio } from '@/lib/entregas'
import { hoyBogota } from '@/lib/fechas'

// Recoger, recargar y cambiar equipos de un préstamo, con su acta. Cada acción
// es una fila de `entregas` (como la entrega del préstamo):
//  - a domicilio: queda "No iniciada" con repartidor y fecha; el repartidor la
//    inicia y la completa con las firmas (Entregas → su lista);
//  - en oficina: se registra ya completada.
// Lo que cambia en los equipos (devolución, cambio) se aplica al completar.
//
// entregas.datos = {
//   equipos:  [{ orden_equipo_id, equipo }]          los que se recogen o recargan
//   cambios:  [{ orden_equipo_id, sale, entra }]     en un cambio de equipo
//   motivo, observaciones,
//   recarga: true                                    un cambio por recarga (ver abajo)
//   plantillas: [ids]                                los formatos de la acción
//   datos_acta: { recibe, ciudad, observaciones, manuales, … }  (lib/actas/campos.js)
// }  — los equipos van copiados (código, tipo, serie): la historia no cambia
// aunque después se edite el equipo.

export const TIPO_DE_ACCION = { prestamo: 'entrega', devolucion: 'retiro', recarga: 'recarga', cambio: 'cambio' }
export const ACCION_DE_TIPO = { entrega: 'prestamo', retiro: 'devolucion', recarga: 'recarga', cambio: 'cambio' }
export const NOMBRE_ACCION = { prestamo: 'Entrega', devolucion: 'Recogida', recarga: 'Recarga', cambio: 'Cambio de equipo' }
export const accionDeEntrega = e => ACCION_DE_TIPO[e?.tipo] || 'prestamo'
// La recarga se hace como cambio de equipo (se deja uno recargado y el vacío vuelve
// a la bodega) con datos.recarga: usa los formatos de recarga y cuenta como recarga.
// Las filas viejas con tipo 'recarga' siguen funcionando igual.
export const esRecargaVisita = e => e?.tipo === 'recarga' || (e?.tipo === 'cambio' && !!e?.datos?.recarga)
// Acciones de los formatos de una visita. Una recarga hecha como cambio lleva los
// dos: el acta de cambio de equipo (para el préstamo) y la de recarga (para el
// equipo en el inventario). Cada acta queda con la acción de su plantilla.
export const formatosDeVisita = e => e?.tipo === 'cambio' && e?.datos?.recarga ? ['cambio', 'recarga'] : [accionDeEntrega(e)]
export const nombreVisita = e => esRecargaVisita(e) ? 'Recarga' : NOMBRE_ACCION[accionDeEntrega(e)]

// Copia de un equipo con lo que piden las actas y la historia
export const copiaEquipo = eq => eq && ({
  id: eq.id, codigo: eq.codigo, atributos: eq.atributos || {}, tipo_equipo_id: eq.tipo_equipo_id || eq.tipo_equipo?.id || null,
  tipo_equipo: eq.tipo_equipo ? {
    id: eq.tipo_equipo.id, nombre: eq.tipo_equipo.nombre, atributos: eq.tipo_equipo.atributos || {},
    categoria: eq.tipo_equipo.categoria ? { id: eq.tipo_equipo.categoria.id, nombre: eq.tipo_equipo.categoria.nombre } : null,
  } : null,
})

// Equipos que salen en el acta: los que se entregan (en un cambio, los nuevos) y los que se retiran
export function equiposDelActa(accion, datos = {}) {
  if (accion === 'cambio') return { equipos: (datos.cambios || []).map(c => c.entra), retirados: (datos.cambios || []).map(c => c.sale) }
  return { equipos: (datos.equipos || []).map(x => x.equipo), retirados: [] }
}

async function codigoNuevo(supabase) {
  const { count } = await supabase.from('entregas').select('id', { count: 'exact', head: true })
  return `ENT-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(3, '0')}`
}

async function idEstadoEquipo(supabase, nombre) {
  const { data } = await supabase.from('estados_equipo').select('id').eq('nombre', nombre).maybeSingle()
  return data?.id || null
}

// Acción a domicilio: el repartidor la ve en su lista. En un cambio, el equipo
// nuevo queda "Reservado" para que nadie más lo preste mientras tanto.
export async function programarAccion(supabase, { orden, accion, repartidorId, fecha, datos }) {
  if (accion === 'cambio') {
    const reservado = await idEstadoEquipo(supabase, 'Reservado')
    const ids = (datos.cambios || []).map(c => c.entra.id)
    const { data: actuales } = await supabase.from('equipos').select('codigo, estado:estados_equipo(nombre)').in('id', ids)
    const ocupado = (actuales || []).find(x => x.estado?.nombre !== 'Disponible')
    if (ocupado) return { error: { message: `El equipo ${ocupado.codigo} ya no está disponible.` } }
    const { error } = await supabase.from('equipos').update({ estado_id: reservado }).in('id', ids)
    if (error) return { error }
  }
  return supabase.from('entregas').insert({
    codigo: await codigoNuevo(supabase),
    orden_id: orden.id, cliente_id: orden.cliente_id || orden.cliente?.id || null,
    repartidor_id: repartidorId, tipo: TIPO_DE_ACCION[accion], modo: 'domicilio',
    estado_id: ESTADOS_ENTREGA.NoIniciada,
    fecha_asignacion: new Date().toISOString(), fecha_programada: fecha, datos,
  }).select('*').single()
}

// El repartidor sale para la acción (no toca el estado del préstamo)
export async function iniciarAccion(supabase, entrega) {
  const cambio = await visitaCambio(supabase, entrega)
  if (cambio) return { data: null, error: cambio }
  return supabase.from('entregas').update({ estado_id: ESTADOS_ENTREGA.EnProgreso, fecha_inicio: new Date().toISOString() })
    .eq('id', entrega.id).select('*').single()
}

// ── Cancelar una visita a domicilio ──
// Una visita (la entrega del préstamo, una recogida, recarga o cambio) que no se
// hizo: queda "Cancelada" con el motivo, quién, cuándo y, desde el celular del
// repartidor, dónde estaba. En los equipos no se mueve nada (lo que una visita
// cambia se aplica solo al completarla), salvo:
//  - cambio: el equipo nuevo que estaba reservado vuelve a "Disponible";
//  - entrega del préstamo: el préstamo vuelve a "Borrador" sin fecha (sus equipos
//    siguen reservados) y pide fecha nueva. El préstamo NO se cancela.
// Con pedirReprogramar, la oficina ve el aviso "Visitas canceladas por reprogramar"
// (lib/atencion.js) hasta que la reprograme o diga que no (decidirNoReprogramar).
//
// entregas.datos.cancelacion = {
//   motivo, fecha, por: { id, nombre }, desde: 'repartidor' | 'oficina',
//   estaba: 'por iniciar' | 'en camino', ubicacion?: { lat, lng, precision },
//   fecha_entrega_anterior?,            la fecha que tenía la entrega del préstamo
//   pedir_reprogramar,
//   reemplazada?: true,                 la entrega volvió a "Por iniciar", se hizo en
//                                       oficina o se deshizo (lib/gestionPrestamo.js)
//   decision?: { valor: 'no_reprogramar', por, fecha }
// }
export async function cancelarVisita(supabase, { entrega, orden, motivo, por = null, desde, ubicacion = null, pedirReprogramar = true }) {
  const texto = (motivo || '').trim()
  if (!texto) return { error: { message: 'Escribe por qué no se hizo' } }
  const ahora = new Date().toISOString()
  const esEntregaPrestamo = !entrega || entrega.tipo === 'entrega'
  const cancelacion = {
    motivo: texto, fecha: ahora, por: por ? { id: por.id || null, nombre: por.nombre || null } : null, desde,
    estaba: entrega?.estado?.nombre === 'En progreso' ? 'en camino' : 'por iniciar',
    ...(ubicacion ? { ubicacion } : {}),
    ...(esEntregaPrestamo && orden?.fecha_entrega ? { fecha_entrega_anterior: orden.fecha_entrega } : {}),
    pedir_reprogramar: !!pedirReprogramar,
  }

  let fila
  if (entrega) {
    const cambio = await visitaCambio(supabase, entrega)
    if (cambio) return { error: cambio }
    const { data, error } = await supabase.from('entregas')
      .update({ estado_id: ESTADOS_ENTREGA.Cancelada, datos: { ...(entrega.datos || {}), cancelacion } })
      .eq('id', entrega.id).select('*').single()
    if (error) return { error }
    fila = data
  } else {
    // La entrega del préstamo, antes de iniciarla, aún no tiene fila: se crea ya
    // cancelada, para que quede el motivo en el historial
    const { data: actual, error: errOrden } = await supabase.from('ordenes_servicio').select('repartidor_id, estado:estados_orden(nombre)').eq('id', orden.id).maybeSingle()
    if (errOrden) return { error: errOrden }
    if (actual?.estado?.nombre !== 'Programada' || (actual.repartidor_id || null) !== (orden.repartidor?.id || orden.repartidor_id || null)) {
      return { error: { message: 'Esta entrega cambió: se reasignó, se inició o se cerró. Vuelve a abrir la lista.' } }
    }
    const { data, error } = await supabase.from('entregas').insert({
      codigo: await codigoNuevo(supabase),
      orden_id: orden.id, cliente_id: orden.cliente_id || orden.cliente?.id || null,
      repartidor_id: orden.repartidor?.id || orden.repartidor_id || null, tipo: 'entrega', modo: 'domicilio',
      estado_id: ESTADOS_ENTREGA.Cancelada, fecha_asignacion: ahora, fecha_programada: orden.fecha_entrega || null,
      datos: { cancelacion },
    }).select('*').single()
    if (error) return { error }
    fila = data
  }

  if (entrega?.tipo === 'cambio') {
    const disponible = await idEstadoEquipo(supabase, 'Disponible')
    const ids = (entrega.datos?.cambios || []).map(c => c.entra?.id).filter(Boolean)
    if (ids.length) {
      const { error } = await supabase.from('equipos').update({ estado_id: disponible }).in('id', ids).eq('estado_id', await idEstadoEquipo(supabase, 'Reservado'))
      if (error) return { error, data: fila }
    }
  }

  if (esEntregaPrestamo && orden?.id) {
    const { error } = await supabase.from('ordenes_servicio').update({ estado_id: ESTADO_OS_BORRADOR, fecha_entrega: null }).eq('id', orden.id)
    if (error) return { error, data: fila }
  }
  return { data: fila, error: null }
}

// Cancela todo lo que siga pendiente (por iniciar o en camino) de un préstamo que
// se cierra: ya no aplica y no se reprograma. En un cambio libera el equipo que se
// había reservado. Se consulta la BD, no la pantalla.
export async function cancelarVisitasPendientes(supabase, ordenId, { motivo = 'El préstamo se finalizó', excepto = null } = {}) {
  const { data, error } = await supabase.from('entregas').select('*, estado:estados_entrega(nombre)')
    .eq('orden_id', ordenId).in('estado_id', [ESTADOS_ENTREGA.NoIniciada, ESTADOS_ENTREGA.EnProgreso])
  if (error) return { error }
  let primero = null
  for (const entrega of (data || []).filter(e => e.id !== excepto)) {
    const r = await cancelarVisita(supabase, { entrega, orden: null, motivo, desde: 'oficina', pedirReprogramar: false })
    if (r.error && !primero) primero = r.error
  }
  return { error: primero }
}

// Una visita que se pasó de la hora: nadie la inició una hora después de lo
// programado, o lleva más de 4 horas en camino. La más atrasada del préstamo, o
// null. orden: con estado, fecha_entrega, repartidor y visitas (con fecha_inicio).
const GRACIA_MS = 60 * 60000
const MAX_EN_CAMINO_MS = 4 * 60 * 60000
export const pasoLaHora = (fecha, ahora = Date.now()) => !!fecha && ahora - new Date(fecha).getTime() > GRACIA_MS
export function visitaAtrasada(orden, ahora = Date.now()) {
  if (!orden || ['Finalizada', 'Cancelada'].includes(orden.estado?.nombre)) return null
  const lista = []
  if (orden.estado?.nombre === 'Programada' && pasoLaHora(orden.fecha_entrega, ahora)) {
    lista.push({ nombre: NOMBRE_ACCION.prestamo, desde: orden.fecha_entrega, enCamino: false, repartidor: orden.repartidor?.nombre || null })
  }
  for (const v of orden.visitas || []) {
    if (v.estado?.nombre === 'No iniciada' && pasoLaHora(v.fecha_programada, ahora)) {
      lista.push({ nombre: nombreVisita(v), desde: v.fecha_programada, enCamino: false, repartidor: v.repartidor?.nombre || null })
    } else if (v.estado?.nombre === 'En progreso' && v.fecha_inicio && ahora - new Date(v.fecha_inicio).getTime() > MAX_EN_CAMINO_MS) {
      lista.push({ nombre: nombreVisita(v), desde: v.fecha_inicio, enCamino: true, repartidor: v.repartidor?.nombre || null })
    }
  }
  return lista.sort((a, b) => new Date(a.desde) - new Date(b.desde))[0] || null
}

// ¿Tiene una recarga pendiente? (también las que se hacen como cambio de equipo)
export const recargaProgramada = orden => (orden?.visitas || []).some(v => esRecargaVisita(v) && !['Completada', 'Cancelada'].includes(v.estado?.nombre))

// La última visita cancelada de un préstamo que espera que la oficina decida si
// la reprograma, o null. Deja de esperar cuando la oficina dice que no, cuando
// después de cancelarla se programó otra visita igual o, si era la entrega del
// préstamo, cuando el préstamo ya tiene fecha otra vez (salió de "Borrador").
// orden: con estado y visitas (entregas con estado, tipo, datos, fecha_creacion).
export function visitaPorReprogramar(orden) {
  if (!orden || ['Finalizada', 'Cancelada'].includes(orden.estado?.nombre)) return null
  const visitas = orden.visitas || []
  const esperando = visitas.filter(v => {
    const c = v.datos?.cancelacion
    if (v.estado?.nombre !== 'Cancelada' || !c?.pedir_reprogramar || c.decision) return false
    if (v.tipo === 'entrega') return orden.estado?.nombre === 'Borrador'
    const desde = new Date(c.fecha).getTime()
    return !visitas.some(o => o.id !== v.id && o.tipo === v.tipo && !!o.datos?.recarga === !!v.datos?.recarga
      && new Date(o.fecha_creacion || 0).getTime() > desde)
  })
  return esperando.sort((a, b) => new Date(b.datos.cancelacion.fecha) - new Date(a.datos.cancelacion.fecha))[0] || null
}

// A dónde ir para reprogramarla: el mismo asistente de Préstamos con los mismos
// equipos (recogida, recarga, cambio) o el préstamo, para ponerle fecha nueva a
// la entrega. Lo lee OrdenesClient (?abrir=&accion=&equipos=).
export function urlReprogramar(orden, visita) {
  const q = new URLSearchParams({ abrir: orden.id })
  if (visita.tipo !== 'entrega') {
    q.set('accion', esRecargaVisita(visita) ? 'recarga' : accionDeEntrega(visita))
    const ids = visita.tipo === 'cambio'
      ? (visita.datos?.cambios || []).map(c => c.orden_equipo_id)
      : (visita.datos?.equipos || []).map(x => x.orden_equipo_id)
    q.set('equipos', ids.filter(Boolean).join(','))
  }
  return `/ordenes?${q}`
}

// La oficina decide no reprogramarla: el aviso desaparece
export async function decidirNoReprogramar(supabase, visita, por = null) {
  const cancelacion = { ...(visita.datos?.cancelacion || {}), decision: { valor: 'no_reprogramar', por: por ? { id: por.id || null, nombre: por.nombre || null } : null, fecha: new Date().toISOString() } }
  return supabase.from('entregas').update({ datos: { ...(visita.datos || {}), cancelacion } }).eq('id', visita.id)
}

// Frase corta de la cancelación: "Cancelada por Juan · en camino"
export function textoCancelacion(visita) {
  const c = visita?.datos?.cancelacion
  if (!c) return null
  return [c.por?.nombre && `por ${c.por.nombre}`, c.estaba === 'en camino' ? 'ya iba en camino' : null].filter(Boolean).join(' · ')
}

// Lo que la acción cambia en los equipos y el préstamo
export async function aplicarAccion(supabase, { orden, accion, datos, fecha = hoyBogota(), yaReservado = false }) {
  if (accion === 'devolucion') {
    let todosDevueltos = false
    for (const x of datos.equipos || []) {
      const r = await devolverEquipo({
        supabase, ordenEquipoId: x.orden_equipo_id, equipoId: x.equipo.id, ordenId: orden.id,
        fechaDevolucion: fecha, observaciones: datos.observaciones || 'Recogido con acta',
      })
      if (r.error) return r
      todosDevueltos = r.todosDevueltos
    }
    return { error: null, todosDevueltos }
  }
  if (accion === 'recarga') {
    return supabase.from('ordenes_servicio').update({ ultima_recarga: new Date().toISOString() }).eq('id', orden.id)
  }
  if (accion === 'cambio') {
    for (const c of datos.cambios || []) {
      const r = await cambiarEquipo({
        supabase, orden: { ...orden, estado: { nombre: 'Entregada' } }, ordenEquipoId: c.orden_equipo_id,
        equipoAnteriorId: c.sale.id, equipoNuevo: c.entra, fecha, motivo: datos.motivo, yaReservado,
        // En una recarga el que sale va vacío: queda "Por recargar" (Inventario lo marca recargado)
        estadoSale: datos.recarga ? 'Por recargar' : 'Disponible',
      })
      if (r.error) return r
    }
    if (datos.recarga) {
      const { error } = await supabase.from('ordenes_servicio').update({ ultima_recarga: new Date().toISOString() }).eq('id', orden.id)
      if (error) return { error }
    }
    return { error: null }
  }
  return { error: null }
}

// En oficina: se aplica y queda registrada como completada
// fecha: el día en que se hizo, si no es hoy (orden_equipos.fecha_devolucion es solo día)
export async function registrarEnOficina(supabase, { orden, accion, datos, recibidoPor, firma, fecha }) {
  const r = await aplicarAccion(supabase, { orden, accion, datos, ...(fecha ? { fecha } : {}) })
  if (r.error) return r
  const ahora = new Date().toISOString()
  const { data, error } = await supabase.from('entregas').insert({
    codigo: await codigoNuevo(supabase),
    orden_id: orden.id, cliente_id: orden.cliente_id || orden.cliente?.id || null,
    repartidor_id: null, tipo: TIPO_DE_ACCION[accion], modo: 'oficina',
    estado_id: ESTADOS_ENTREGA.Completada,
    fecha_asignacion: ahora, fecha_inicio: ahora, fecha_completada: ahora, duracion_minutos: 0,
    recibido_por: recibidoPor || null, firma_iniciales: firma || null, observaciones: datos.observaciones || null, datos,
  }).select('*').single()
  if (!error && r.todosDevueltos) await cancelarVisitasPendientes(supabase, orden.id, { excepto: data?.id })
  return { data, error, todosDevueltos: r.todosDevueltos }
}

// A domicilio, al firmar: se aplica y la fila queda completada.
// Parcial: `datos` trae solo los equipos o cambios que sí se hicieron (y
// datos.parcial, lo que quedó por fuera). Lo que no se recogió sigue en el
// préstamo; el equipo nuevo de un cambio que no se hizo se libera.
// enOficina: era a domicilio y se terminó haciendo en la oficina, sin firmas
// (se firma después desde las Actas del préstamo).
export async function completarAccion(supabase, { entrega, orden, recibidoPor = null, firma = null, observaciones, datos, enOficina = false }) {
  const accion = accionDeEntrega(entrega)
  const cambio = await visitaCambio(supabase, entrega)
  if (cambio) return { error: cambio }
  const r = await aplicarAccion(supabase, { orden, accion, datos: { ...entrega.datos, ...datos }, yaReservado: true })
  if (r.error) return r
  if (accion === 'cambio' && datos?.cambios) {
    const hechos = new Set(datos.cambios.map(c => c.orden_equipo_id))
    const sinHacer = (entrega.datos?.cambios || []).filter(c => !hechos.has(c.orden_equipo_id)).map(c => c.entra?.id).filter(Boolean)
    if (sinHacer.length) {
      const { error } = await supabase.from('equipos').update({ estado_id: await idEstadoEquipo(supabase, 'Disponible') })
        .in('id', sinHacer).eq('estado_id', await idEstadoEquipo(supabase, 'Reservado'))
      if (error) return { error }
    }
  }
  const ahora = new Date().toISOString()
  const inicio = entrega.fecha_inicio ? new Date(entrega.fecha_inicio) : new Date()
  const cambios = {
    estado_id: ESTADOS_ENTREGA.Completada, recibido_por: recibidoPor, firma_iniciales: firma,
    observaciones: observaciones || null, fecha_completada: ahora,
    duracion_minutos: Math.round((new Date() - inicio) / 60000),
    datos: { ...entrega.datos, ...datos },
    ...(enOficina ? { modo: 'oficina', repartidor_id: null, fecha_inicio: ahora, duracion_minutos: 0 } : {}),
  }
  const { error } = await supabase.from('entregas').update(cambios).eq('id', entrega.id)
  // Se devolvió todo y el préstamo quedó finalizado: nada más pendiente
  if (!error && r.todosDevueltos) await cancelarVisitasPendientes(supabase, orden.id, { excepto: entrega.id })
  return { error, cambios: { ...cambios, estado: { id: ESTADOS_ENTREGA.Completada, nombre: 'Completada' } } }
}

// ── Recargas periódicas ──
// Próxima recarga de un préstamo con frecuencia: desde la última (o la entrega)
export function proximaRecarga(orden) {
  if (!orden?.recarga_cada_dias) return null
  const desde = orden.ultima_recarga || orden.fecha_entrega
  if (!desde) return null
  const d = new Date(desde)
  d.setDate(d.getDate() + orden.recarga_cada_dias)
  return d.toISOString()
}
