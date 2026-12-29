'use client'
import { useState } from 'react'
import { Truck, Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { ui } from '@/lib/ui'
import { formatear } from '@/lib/fechas'
import { nombreDe } from '@/lib/gestionPrestamo'

// Antes de desactivar a un repartidor con visitas pendientes: a quién se le pasan.
// pendientes: lib/gestionPrestamo.js → pendientesDeRepartidor.
// onPasar(repartidor) y onSolo() devuelven un error ({ message }) o null
export default function ModalPendientesRepartidor({ usuario, pendientes, repartidores, onPasar, onSolo, onCerrar }) {
  const [rep, setRep] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const n = pendientes.length

  async function correr(fn) {
    setOcupado(true)
    const err = await fn()
    setOcupado(false)
    if (err) setError(err.message || 'No se pudo guardar')
  }

  return (
    <Modal onCerrar={onCerrar} titulo={`${usuario.nombre} tiene ${n} visita${n !== 1 ? 's' : ''} pendiente${n !== 1 ? 's' : ''}`}
      icono={<Truck size={17} />} tamano="sm" bloqueado={ocupado} z="z-[60]"
      pie={<>
        <button type="button" onClick={() => correr(onSolo)} disabled={ocupado} className={`${ui.btnTextoPeligro} mr-auto -ml-2.5`}>Desactivar sin pasarlas</button>
        <button type="button" onClick={() => rep ? correr(() => onPasar(repartidores.find(r => r.id === rep))) : setError('Elige a quién se las pasas')} disabled={ocupado} className={ui.btnPrimario}>
          {ocupado ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : 'Pasar y desactivar'}
        </button>
      </>}>
      <div className="space-y-4">
        <div className="rounded-[10px] border border-slate-200 divide-y divide-slate-100 max-h-[240px] overflow-y-auto">
          {pendientes.map(p => (
            <div key={p.entrega?.id || p.orden.id} className="flex items-center gap-2 px-3 py-2.5 text-[13px]">
              <span className="font-mono text-[12px] font-bold text-slate-700">{p.orden.codigo}</span>
              <span className="text-slate-600 flex-1 truncate">{nombreDe(p.entrega)}</span>
              <span className="text-[12px] text-slate-400">{formatear(p.fecha, { year: undefined, hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ))}
        </div>
        <div>
          <label htmlFor="pasar-a" className={ui.label}>Pasarlas a</label>
          <select id="pasar-a" value={rep} onChange={e => { setRep(e.target.value); setError('') }} aria-invalid={!!error}
            className={`${ui.input} ${error ? '!border-red-400 !ring-2 !ring-red-100' : ''}`}>
            <option value="">Seleccionar…</option>
            {repartidores.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
          {error && <p className="mt-1.5 text-[12.5px] font-medium text-red-600">{error}</p>}
        </div>
      </div>
    </Modal>
  )
}
