'use client'
import { useMemo } from 'react'
import { createClient } from '@/lib/supabase'
import { registrarBitacora } from '@/lib/bitacora'
import { useUsuarioActual } from '@/lib/usuario-context'
import { reprogramarVisita, describirReprogramacion, pasarAOficina, nombreDe } from '@/lib/gestionPrestamo'
import ModalReprogramar from '@/components/entregas/ModalReprogramar'
import ConfirmDialog from '@/components/ui/ConfirmDialog'

// Lo que la oficina le cambia a una visita pendiente, igual en Entregas y en
// Préstamos: repartidor y fecha, o marcarla como hecha en la oficina.
// visita: { que: 'reprogramar' | 'oficina', orden, entrega } — entrega null si es
// la entrega del préstamo sin iniciar. onHecho(mensaje, tipo) al terminar.
export default function GestionVisita({ visita, repartidores, onHecho, onCerrar }) {
  const supabase = useMemo(() => createClient(), [])
  const { usuario } = useUsuarioActual()
  const por = usuario ? { id: usuario.id, nombre: usuario.nombre } : null
  if (!visita) return null
  const { que, orden, entrega } = visita
  const nombre = nombreDe(entrega)
  const deAccion = !!entrega?.tipo && entrega.tipo !== 'entrega'
  const enCamino = entrega?.estado?.nombre === 'En progreso'
  const repartidor = deAccion ? entrega.repartidor : entrega?.repartidor || orden.repartidor
  const fecha = deAccion ? entrega.fecha_programada : orden.fecha_entrega
  const destino = [orden.codigo, orden.paciente?.nombre || orden.cliente?.nombre].filter(Boolean).join(' · ')

  async function reprogramar({ repartidorId, repartidor: nuevo, fecha: nuevaFecha }) {
    const { error } = await reprogramarVisita(supabase, { orden, entrega, repartidorId, fecha: nuevaFecha, por })
    if (error) return error
    registrarBitacora({ modulo: 'entregas', accion: 'editar', entidad: 'préstamo', entidad_id: orden.id,
      detalle: describirReprogramacion({ orden, entrega, antes: { repartidor: repartidor?.nombre || null, fecha, enCamino }, ahora: { repartidor: nuevo?.nombre, fecha: nuevaFecha } }) })
    onHecho(`${nombre} a cargo de ${nuevo?.nombre}`)
    return null
  }

  async function enOficina() {
    const { error } = await pasarAOficina(supabase, { orden, entrega, por })
    if (error) { onHecho('Error: ' + error.message, 'error'); return }
    registrarBitacora({ modulo: 'entregas', accion: 'editar', entidad: 'préstamo', entidad_id: orden.id, detalle: {
      codigo: orden.codigo, descripcion: `Pasó a oficina la visita (${nombre.toLowerCase()}) del préstamo ${orden.codigo}`,
      historial: { tipo: deAccion ? 'programado' : 'entrega', texto: deAccion ? `${nombre}: era a domicilio y se hizo en la oficina` : 'Entregado en la oficina (era a domicilio)' },
    } })
    onHecho(`${nombre} registrada en oficina. Falta firmar las actas en el préstamo.`)
  }

  if (que === 'oficina') return (
    <ConfirmDialog abierto titulo={`${nombre}: ¿se hizo en la oficina?`}
      mensaje={`${destino}. Queda hecha hoy y sin firmas; se firma después en las actas del préstamo.${enCamino ? ' El repartidor ya va en camino: avísale.' : ''}`}
      textoConfirmar="Sí, en oficina" textoCancelar="Volver" onConfirmar={enOficina} onCancelar={onCerrar} />
  )
  return (
    <ModalReprogramar nombre={nombre} destino={destino} repartidores={repartidores} repartidorId={repartidor?.id}
      fecha={fecha} enCamino={enCamino} onGuardar={reprogramar} onCerrar={onCerrar} />
  )
}
