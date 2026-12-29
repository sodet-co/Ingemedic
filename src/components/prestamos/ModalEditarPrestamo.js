'use client'
import { useMemo, useState } from 'react'
import { Edit3, Loader2, Search, X } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { ui } from '@/lib/ui'

// Corregir el cliente, el paciente o las observaciones de un préstamo. Guarda
// lib/gestionPrestamo.js → editarPrestamo.
// onGuardar({ clienteId, pacienteId, observaciones }) → devuelve un error ({ message }) o null
export default function ModalEditarPrestamo({ orden, clientes, pacientes, onGuardar, onCerrar }) {
  const [clienteId, setClienteId] = useState(orden.cliente_id || '')
  const [paciente, setPaciente] = useState(orden.paciente || null)
  const [buscar, setBuscar] = useState('')
  const [observaciones, setObservaciones] = useState(orden.observaciones || '')
  const [error, setError] = useState({})
  const [guardando, setGuardando] = useState(false)
  // El cliente del préstamo puede estar inactivo: igual se muestra
  const opciones = useMemo(() => clientes.some(c => c.id === orden.cliente_id) || !orden.cliente ? clientes : [orden.cliente, ...clientes], [clientes, orden])
  const encontrados = useMemo(() => {
    const q = buscar.trim().toLowerCase()
    return q.length < 2 ? [] : pacientes.filter(p => [p.nombre, p.cedula].some(v => v?.toLowerCase().includes(q))).slice(0, 8)
  }, [pacientes, buscar])
  const cambioPersona = clienteId !== orden.cliente_id || (paciente?.id || null) !== (orden.paciente_id || null)

  async function guardar() {
    if (!clienteId) { setError({ cliente: 'Elige el cliente' }); return }
    setGuardando(true)
    const err = await onGuardar({ clienteId, pacienteId: paciente?.id || null, observaciones })
    setGuardando(false)
    if (err) setError({ general: err.message || 'No se pudo guardar' })
  }

  return (
    <Modal onCerrar={onCerrar} titulo="Editar préstamo" subtitulo={orden.codigo} icono={<Edit3 size={17} />} tamano="sm" bloqueado={guardando} z="z-[60]"
      pie={<>
        <button type="button" onClick={onCerrar} disabled={guardando} className={ui.btnSecundario}>Cancelar</button>
        <button type="button" onClick={guardar} disabled={guardando} className={ui.btnPrimario}>
          {guardando ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : 'Guardar'}
        </button>
      </>}>
      <div className="space-y-4">
        <div>
          <label htmlFor="editar-cliente" className={ui.label}>Cliente</label>
          <select id="editar-cliente" value={clienteId} onChange={e => { setClienteId(e.target.value); setError({}) }}
            aria-invalid={!!error.cliente} className={`${ui.input} ${error.cliente ? '!border-red-400 !ring-2 !ring-red-100' : ''}`}>
            <option value="">Seleccionar…</option>
            {opciones.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          {error.cliente && <p className="mt-1.5 text-[12.5px] font-medium text-red-600">{error.cliente}</p>}
        </div>
        <div>
          <label htmlFor="editar-paciente" className={ui.label}>Paciente</label>
          {paciente ? (
            <div className="flex items-center gap-2 pl-3 pr-1.5 py-1.5 border border-slate-200 rounded-[9px]">
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-slate-800">{paciente.nombre}{paciente.cedula && <span className="font-normal text-slate-400"> · {paciente.cedula}</span>}</span>
              <button type="button" onClick={() => setPaciente(null)} aria-label="Quitar paciente" className={ui.btnIcono}><X size={15} /></button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="editar-paciente" value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar por nombre o cédula" className={`${ui.input} !pl-9`} />
              </div>
              {encontrados.length > 0 && (
                <div className="mt-1 rounded-[9px] border border-slate-200 divide-y divide-slate-100">
                  {encontrados.map(p => (
                    <button key={p.id} type="button" onClick={() => { setPaciente(p); setBuscar('') }} className="w-full px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-50">
                      {p.nombre}{p.cedula && <span className="text-slate-400"> · {p.cedula}</span>}
                    </button>
                  ))}
                </div>
              )}
              <p className={ui.ayudaCampo}>{buscar.trim().length >= 2 && !encontrados.length ? 'No está. Créalo primero en Clientes.' : 'Vacío = préstamo sin paciente.'}</p>
            </>
          )}
        </div>
        <div>
          <label htmlFor="editar-obs" className={ui.label}>Observaciones</label>
          <textarea id="editar-obs" rows={3} value={observaciones} onChange={e => setObservaciones(e.target.value)} className={`${ui.input} resize-none`} />
        </div>
        {cambioPersona && orden.estado?.nombre === 'Entregada' && (
          <div className="px-3 py-2.5 rounded-[9px] bg-[#FFFBEB] border border-[#F59E0B]/40 text-[12.5px] text-[#B45309]">Las actas ya firmadas no cambian.</div>
        )}
        {error.general && <p className="text-[12.5px] font-medium text-red-600">{error.general}</p>}
      </div>
    </Modal>
  )
}
