'use client'
import { useRef, useState } from 'react'
import { ListChecks, ArrowRight } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { ui } from '@/lib/ui'
import { accionDeEntrega } from '@/lib/accionesPrestamo'

const nombreEquipo = eq => eq?.tipo_equipo?.atributos?.nombre || eq?.tipo_equipo?.nombre || 'Equipo'

// Lo que se puede entregar, recoger o cambiar en una visita: [{ id (orden_equipo), equipo, sale? }]
export function equiposDeVisita(entrega) {
  const accion = accionDeEntrega(entrega)
  if (accion === 'cambio') return (entrega.datos?.cambios || []).map(c => ({ id: c.orden_equipo_id, equipo: c.entra, sale: c.sale }))
  if (accion !== 'prestamo') return (entrega.datos?.equipos || []).map(x => ({ id: x.orden_equipo_id, equipo: x.equipo }))
  return (entrega.orden?.equipos || []).filter(oe => !oe.fecha_devolucion).map(oe => ({ id: oe.id, equipo: oe.equipo }))
}

// De la elección a lo que esperan completarAccion y finalizarEntrega
export function parcialDe(entrega, { fuera, motivo }) {
  return { motivo, fuera: equiposDeVisita(entrega).filter(x => fuera.includes(x.id))
    .map(x => ({ orden_equipo_id: x.id, equipo_id: x.equipo?.id, codigo: (x.sale || x.equipo)?.codigo })) }
}
// Los datos de la visita solo con lo que sí se hizo (recogida, recarga o cambio)
export function datosSinFuera(entrega, fuera) {
  const d = entrega.datos || {}
  return {
    equipos: (d.equipos || []).filter(x => !fuera.includes(x.orden_equipo_id)),
    cambios: (d.cambios || []).filter(c => !fuera.includes(c.orden_equipo_id)),
  }
}

const TEXTOS = {
  prestamo: { titulo: 'No reciben todo', pregunta: 'Deja marcados los que sí reciben.', resto: 'Los demás salen del préstamo y vuelven a la bodega.' },
  devolucion: { titulo: 'No entregan todo', pregunta: 'Deja marcados los que sí recoges.', resto: 'Los demás siguen en el préstamo.' },
  cambio: { titulo: 'No se cambian todos', pregunta: 'Deja marcados los que sí cambias.', resto: 'Los demás siguen igual y el equipo nuevo vuelve a la bodega.' },
}

// Entrega, recogida o cambio parcial: qué equipos sí y por qué los demás no.
// onSeguir({ fuera: [orden_equipo_id], motivo }) abre las firmas con lo elegido.
export default function ModalParcial({ entrega, onSeguir, onCerrar }) {
  const equipos = equiposDeVisita(entrega)
  const t = TEXTOS[accionDeEntrega(entrega)] || TEXTOS.devolucion
  const [si, setSi] = useState(() => equipos.map(x => x.id))
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState({})
  const campo = useRef(null)

  function seguir() {
    const fuera = equipos.map(x => x.id).filter(id => !si.includes(id))
    if (!si.length) { setError({ equipos: 'Deja al menos uno. Si no se hizo nada, cancela la visita.' }); return }
    if (!fuera.length) { setError({ equipos: 'Desmarca los que no. Si van todos, registra la visita normal.' }); return }
    if (!motivo.trim()) { setError({ motivo: 'Escribe por qué' }); campo.current?.focus(); return }
    onSeguir({ fuera, motivo: motivo.trim() })
  }

  return (
    <Modal onCerrar={onCerrar} titulo={t.titulo} subtitulo={entrega.orden?.codigo} icono={<ListChecks size={17} />} tamano="sm" z="z-[60]"
      pie={<>
        <button type="button" onClick={onCerrar} className={ui.btnSecundario}>Volver</button>
        <button type="button" onClick={seguir} className={ui.btnPrimario}>Seguir a las firmas</button>
      </>}>
      <div className="space-y-4">
        <p className="text-[13.5px] text-slate-600 leading-relaxed">{t.pregunta} {t.resto}</p>
        <div>
          <div className={`rounded-[10px] border divide-y divide-slate-100 ${error.equipos ? 'border-red-400' : 'border-slate-200'}`}>
            {equipos.map(x => (
              <label key={x.id} className="flex items-center gap-3 px-3 py-3 cursor-pointer">
                <input type="checkbox" checked={si.includes(x.id)} className="w-5 h-5 flex-shrink-0"
                  onChange={e => { setError({}); setSi(l => e.target.checked ? [...l, x.id] : l.filter(id => id !== x.id)) }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-slate-800 truncate">{nombreEquipo(x.equipo)}</span>
                  <span className="flex items-center gap-1 text-[12px] font-mono text-slate-500">{x.sale && <>{x.sale.codigo} <ArrowRight size={11} /></>} {x.equipo?.codigo}</span>
                </span>
              </label>
            ))}
          </div>
          {error.equipos && <p className="mt-1.5 text-[12.5px] font-medium text-red-600">{error.equipos}</p>}
        </div>
        <div>
          <label htmlFor="motivo-parcial" className={ui.label}>¿Por qué los demás no?</label>
          <textarea id="motivo-parcial" ref={campo} rows={3} value={motivo} onChange={e => { setMotivo(e.target.value); setError({}) }}
            aria-invalid={!!error.motivo} className={`${ui.input} resize-none ${error.motivo ? '!border-red-400 !ring-2 !ring-red-100' : ''}`} />
          {error.motivo && <p className="mt-1.5 text-[12.5px] font-medium text-red-600">{error.motivo}</p>}
        </div>
      </div>
    </Modal>
  )
}
