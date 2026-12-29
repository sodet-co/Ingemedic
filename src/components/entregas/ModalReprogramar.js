'use client'
import { useRef, useState } from 'react'
import { CalendarClock, Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { ui } from '@/lib/ui'
import { paraGuardar, paraInput } from '@/lib/fechas'

// Cambiar el repartidor o la fecha de cualquier visita a domicilio pendiente
// (entrega, recogida, recarga o cambio). La usan Entregas y Préstamos; guarda
// lib/gestionPrestamo.js → reprogramarVisita.
//
// onGuardar({ repartidorId, repartidor, fecha }) → devuelve un error ({ message }) o null
export default function ModalReprogramar({ nombre = 'visita', destino, repartidores, repartidorId, fecha, enCamino = false, onGuardar, onCerrar }) {
  const [rep, setRep] = useState(repartidores.some(r => r.id === repartidorId) ? repartidorId : '')
  const [cuando, setCuando] = useState(fecha ? paraInput(fecha) : '')
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const campoRep = useRef(null)
  const campoFecha = useRef(null)
  const conError = k => errores[k] ? '!border-red-400 !ring-2 !ring-red-100' : ''

  async function guardar() {
    const e = {}
    if (!rep) e.rep = 'Elige el repartidor'
    if (!cuando) e.fecha = 'Elige la fecha y hora'
    setErrores(e)
    if (e.rep) { campoRep.current?.focus(); return }
    if (e.fecha) { campoFecha.current?.focus(); return }
    setGuardando(true)
    const err = await onGuardar({ repartidorId: rep, repartidor: repartidores.find(r => r.id === rep), fecha: paraGuardar(cuando) })
    setGuardando(false)
    if (err) setErrores({ general: err.message || 'No se pudo guardar' })
  }

  return (
    <Modal onCerrar={onCerrar} titulo="Repartidor y fecha" subtitulo={[nombre, destino].filter(Boolean).join(' · ')}
      icono={<CalendarClock size={17} />} tamano="sm" bloqueado={guardando} z="z-[60]"
      pie={<>
        <button type="button" onClick={onCerrar} disabled={guardando} className={ui.btnSecundario}>Cancelar</button>
        <button type="button" onClick={guardar} disabled={guardando} className={ui.btnPrimario}>
          {guardando ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : 'Guardar'}
        </button>
      </>}>
      <div className="space-y-4">
        {enCamino && (
          <div className="px-3 py-2.5 rounded-[9px] bg-[#FFFBEB] border border-[#F59E0B]/40 text-[12.5px] text-[#B45309]">
            Ya va en camino. Al guardar vuelve a “Por iniciar”.
          </div>
        )}
        <div>
          <label htmlFor="rep-visita" className={ui.label}>Repartidor</label>
          <select id="rep-visita" ref={campoRep} value={rep} onChange={e => { setRep(e.target.value); setErrores({}) }}
            aria-invalid={!!errores.rep} className={`${ui.input} ${conError('rep')}`}>
            <option value="">Seleccionar…</option>
            {repartidores.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
          {errores.rep && <p className="mt-1.5 text-[12.5px] font-medium text-red-600">{errores.rep}</p>}
        </div>
        <div>
          <label htmlFor="fecha-visita" className={ui.label}>Fecha y hora</label>
          <input id="fecha-visita" ref={campoFecha} type="datetime-local" value={cuando} onChange={e => { setCuando(e.target.value); setErrores({}) }}
            aria-invalid={!!errores.fecha} className={`${ui.input} ${conError('fecha')}`} />
          {errores.fecha && <p className="mt-1.5 text-[12.5px] font-medium text-red-600">{errores.fecha}</p>}
        </div>
        {errores.general && <p className="text-[12.5px] font-medium text-red-600">{errores.general}</p>}
      </div>
    </Modal>
  )
}
