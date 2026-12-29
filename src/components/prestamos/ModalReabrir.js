'use client'
import { useState } from 'react'
import { RotateCcw, Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { ui } from '@/lib/ui'
import { formatearSoloFecha } from '@/lib/fechas'
import { equiposQueVuelven } from '@/lib/gestionPrestamo'

const nombreEquipo = eq => eq?.tipo_equipo?.atributos?.nombre || eq?.tipo_equipo?.nombre || 'Equipo'

// Devolver al préstamo equipos que se marcaron devueltos por error (y, si estaba
// cerrado, reabrirlo). Guarda lib/gestionPrestamo.js → reabrirPrestamo.
// estadoDe(equipoId) → nombre del estado de hoy, para no ofrecer los ya prestados.
// onGuardar(ordenEquipoIds) → devuelve un error ({ message }) o null
export default function ModalReabrir({ orden, estadoDe, onGuardar, onCerrar }) {
  const cerrado = ['Finalizada', 'Cancelada'].includes(orden.estado?.nombre)
  const filas = equiposQueVuelven(orden).map(oe => ({ ...oe, estadoHoy: estadoDe(oe.equipo_id) || 'Eliminado' }))
    .sort((a, b) => String(b.fecha_devolucion).localeCompare(String(a.fecha_devolucion)))
  const libres = filas.filter(f => f.estadoHoy === 'Disponible')
  // Al reabrir vienen marcados los del último día: los que cerraron el préstamo
  const [ids, setIds] = useState(() => cerrado ? libres.filter(f => f.fecha_devolucion === filas[0]?.fecha_devolucion).map(f => f.id) : [])
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function guardar() {
    if (!ids.length) { setError('Elige al menos un equipo'); return }
    setGuardando(true)
    const err = await onGuardar(ids)
    setGuardando(false)
    if (err) setError(err.message || 'No se pudo guardar')
  }

  return (
    <Modal onCerrar={onCerrar} titulo={cerrado ? 'Reabrir préstamo' : 'Devolver equipos al préstamo'} subtitulo={orden.codigo}
      icono={<RotateCcw size={17} />} tamano="sm" bloqueado={guardando} z="z-[60]"
      pie={<>
        <button type="button" onClick={onCerrar} disabled={guardando} className={ui.btnSecundario}>Cancelar</button>
        <button type="button" onClick={guardar} disabled={guardando || !libres.length} className={ui.btnPrimario}>
          {guardando ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : cerrado ? 'Reabrir' : 'Devolver al préstamo'}
        </button>
      </>}>
      <p className="text-[13.5px] text-slate-600 mb-3">Elige los equipos que el cliente todavía tiene.</p>
      {!filas.length && <p className="text-[13px] text-slate-400">No hay equipos para devolver a este préstamo.</p>}
      <div className="rounded-[10px] border border-slate-200 divide-y divide-slate-100">
        {filas.map(f => {
          const libre = f.estadoHoy === 'Disponible'
          return (
            <label key={f.id} className={`flex items-center gap-3 px-3 py-3 ${libre ? 'cursor-pointer' : 'opacity-60'}`}>
              <input type="checkbox" disabled={!libre} checked={ids.includes(f.id)} className="w-5 h-5 flex-shrink-0"
                onChange={e => { setError(''); setIds(l => e.target.checked ? [...l, f.id] : l.filter(x => x !== f.id)) }} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-slate-800 truncate">{nombreEquipo(f.equipo)} <span className="font-mono text-[12px] text-slate-500">{f.equipo?.codigo}</span></span>
                <span className="block text-[12px] text-slate-400">{libre ? `Devuelto el ${formatearSoloFecha(f.fecha_devolucion)}` : `No se puede: hoy está “${f.estadoHoy}”`}</span>
              </span>
            </label>
          )
        })}
      </div>
      {error && <p className="mt-2 text-[12.5px] font-medium text-red-600">{error}</p>}
    </Modal>
  )
}
