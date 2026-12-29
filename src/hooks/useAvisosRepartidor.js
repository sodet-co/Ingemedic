'use client'
import { useEffect, useState } from 'react'
import { formatear } from '@/lib/fechas'
import { nombreVisita, NOMBRE_ACCION } from '@/lib/accionesPrestamo'

// Avisos para el repartidor: qué cambió en su lista desde la última vez que la vio
// (visita nueva, cambio de fecha, cancelada por la oficina o pasada a otro). Compara
// con una foto guardada en este celular, así también avisa lo que cambió con la app
// cerrada. No es una notificación push: se ve al abrir la app o con ella abierta.

const CLAVE = 'visitas_vistas:'
const esAccion = e => !!e?.tipo && e.tipo !== 'entrega'
const cuando = iso => iso ? formatear(iso, { year: undefined, hour: '2-digit', minute: '2-digit' }) : 'sin hora'

// Sus visitas pendientes: { clave: { fecha, nombre, quien } }. La entrega de un
// préstamo usa el préstamo como clave, esté por iniciar o en camino.
export function fotoDeVisitas(ordenes, entregas) {
  const foto = {}
  const quien = o => o?.paciente?.nombre || o?.cliente?.nombre || o?.codigo || ''
  for (const o of ordenes) foto[`p-${o.id}`] = { fecha: o.fecha_entrega || null, nombre: NOMBRE_ACCION.prestamo, quien: quien(o) }
  for (const e of entregas) {
    if (!['No iniciada', 'En progreso'].includes(e.estado?.nombre)) continue
    if (esAccion(e)) foto[`v-${e.id}`] = { fecha: e.fecha_programada || null, nombre: nombreVisita(e), quien: quien(e.orden) }
    else foto[`p-${e.orden_id || e.orden?.id}`] = { fecha: e.orden?.fecha_entrega || null, nombre: NOMBRE_ACCION.prestamo, quien: quien(e.orden) }
  }
  return foto
}

export function compararVisitas(antes, ahora, entregas) {
  const avisos = []
  for (const [clave, v] of Object.entries(ahora)) {
    const previa = antes.visitas[clave]
    if (!previa) avisos.push({ id: `${clave}:nueva`, tipo: 'nueva', texto: `${v.nombre} nueva: ${v.quien}`.replace('Cambio de equipo nueva', 'Cambio de equipo nuevo'), detalle: cuando(v.fecha) })
    else if (new Date(previa.fecha || 0).getTime() !== new Date(v.fecha || 0).getTime()) avisos.push({ id: `${clave}:fecha:${v.fecha}`, tipo: 'fecha', texto: `Cambió la hora: ${v.quien}`, detalle: `${v.nombre} · ${cuando(v.fecha)}` })
  }
  for (const [clave, v] of Object.entries(antes.visitas)) {
    if (ahora[clave]) continue
    // ¿Salió porque él la completó o la canceló? Eso no se avisa
    const suya = entregas.find(e => clave === (esAccion(e) ? `v-${e.id}` : `p-${e.orden_id || e.orden?.id}`)
      && new Date(e.fecha_completada || e.datos?.cancelacion?.fecha || 0).getTime() > antes.t)
    const c = suya?.datos?.cancelacion
    if (suya?.estado?.nombre === 'Completada' || c?.desde === 'repartidor') continue
    avisos.push({ id: `${clave}:fuera`, tipo: 'fuera', detalle: v.nombre,
      texto: c && !c.reemplazada ? `La oficina canceló: ${v.quien}` : `Ya no está a tu nombre: ${v.quien}` })
  }
  return avisos
}

export function useAvisosRepartidor(repartidorId, ordenes, entregas) {
  const [avisos, setAvisos] = useState([])
  useEffect(() => {
    // Un respiro: al completar o cancelar, la lista cambia en dos pasos
    const t = setTimeout(() => {
      try {
        const ahora = fotoDeVisitas(ordenes, entregas)
        const antes = JSON.parse(localStorage.getItem(CLAVE + repartidorId) || 'null')
        localStorage.setItem(CLAVE + repartidorId, JSON.stringify({ t: Date.now(), visitas: ahora }))
        if (!antes?.visitas) return // primera vez en este celular: todo sería "nuevo"
        const nuevos = compararVisitas(antes, ahora, entregas)
        if (!nuevos.length) return
        setAvisos(l => [...nuevos, ...l.filter(a => !nuevos.some(n => n.id.split(':')[0] === a.id.split(':')[0]))].slice(0, 6))
        navigator.vibrate?.([200, 100, 200])
      } catch { /* sin almacenamiento: no hay avisos, la lista sigue igual */ }
    }, 1200)
    return () => clearTimeout(t)
  }, [repartidorId, ordenes, entregas])
  // Una visita que él mismo sacó de la lista: no es un aviso
  function olvidar(clave) {
    try {
      const foto = JSON.parse(localStorage.getItem(CLAVE + repartidorId) || 'null')
      if (!foto?.visitas) return
      delete foto.visitas[clave]
      localStorage.setItem(CLAVE + repartidorId, JSON.stringify(foto))
    } catch { /* sin almacenamiento */ }
  }
  return [avisos, () => setAvisos([]), olvidar]
}
