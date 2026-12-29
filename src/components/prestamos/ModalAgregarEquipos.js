'use client'
import { useState } from 'react'
import { PackagePlus, Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import SelectorEquiposPrestamo from '@/components/prestamos/SelectorEquiposPrestamo'
import { ui } from '@/lib/ui'
import { hoyBogota } from '@/lib/fechas'

// Agregar equipos a un préstamo que ya existe, con el mismo selector del préstamo
// nuevo. Guarda lib/gestionPrestamo.js → agregarEquipos.
// onGuardar({ equipos, fecha }) → devuelve un error ({ message }) o null
export default function ModalAgregarEquipos({ codigo, entregada, equipos, categorias, tiposEquipo, onGuardar, onCerrar }) {
  const [ids, setIds] = useState([])
  const [fecha, setFecha] = useState(hoyBogota())
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function guardar() {
    if (!ids.length) { setError('Elige al menos un equipo'); return }
    if (entregada && !fecha) { setError('Elige la fecha de entrega'); return }
    setGuardando(true)
    const err = await onGuardar({ equipos: ids.map(id => equipos.find(e => e.id === id)).filter(Boolean), fecha })
    setGuardando(false)
    if (err) setError(err.message || 'No se pudo guardar')
  }

  return (
    <Modal onCerrar={onCerrar} titulo="Agregar equipos" subtitulo={codigo} icono={<PackagePlus size={17} />} tamano="xl" bloqueado={guardando} z="z-[60]"
      pie={<>
        {error && <p className="mr-auto text-[12.5px] font-medium text-red-600">{error}</p>}
        <button type="button" onClick={onCerrar} disabled={guardando} className={ui.btnSecundario}>Cancelar</button>
        <button type="button" onClick={guardar} disabled={guardando} className={ui.btnPrimario}>
          {guardando ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : `Agregar${ids.length ? ` ${ids.length}` : ''}`}
        </button>
      </>}>
      <div className="space-y-5">
        {entregada ? (
          <div className="max-w-[260px]">
            <label htmlFor="fecha-agregar" className={ui.label}>Se entregó el</label>
            <input id="fecha-agregar" type="date" max={hoyBogota()} value={fecha} onChange={e => { setFecha(e.target.value); setError('') }} className={ui.input} />
          </div>
        ) : <p className="text-[13px] text-slate-500">Salen con la misma entrega.</p>}
        <SelectorEquiposPrestamo equipos={equipos} categorias={categorias} tiposEquipo={tiposEquipo} seleccionados={ids}
          onAgregar={id => { setError(''); setIds(l => l.includes(id) ? l : [...l, id]) }}
          onQuitar={id => setIds(l => l.filter(x => x !== id))} />
      </div>
    </Modal>
  )
}
