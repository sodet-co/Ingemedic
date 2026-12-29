'use client'
import { useRef, useState } from 'react'
import { Ban, Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { ui } from '@/lib/ui'

// Cancelar ("no se pudo hacer"): cancela una visita a domicilio (entrega, recogida, recarga
// o cambio) con el motivo escrito. Lo usan el repartidor (EntregasRepartidorClient)
// y la oficina (Entregas, Préstamos). La lógica está en lib/accionesPrestamo.js →
// cancelarVisita; aquí solo se pide el motivo.
//
// textos: { titulo, ayuda, boton, haciendo, falta, ejemplo } para pedir el motivo de otra cosa
// (Préstamos: deshacer una entrega).
// onConfirmar(motivo) → devuelve un error ({ message }) o null
export default function ModalCancelarVisita({ nombre = 'visita', destino, desdeRepartidor = false, textos = {}, z = 'z-[60]', onConfirmar, onCerrar }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const campo = useRef(null)
  const nombreMin = nombre.toLowerCase()
  const articulo = /^cambio/.test(nombreMin) ? 'el' : 'la'

  async function confirmar() {
    if (!motivo.trim()) {
      setError(textos.falta || 'Escribe por qué no se hizo')
      campo.current?.focus()
      return
    }
    setGuardando(true)
    const err = await onConfirmar(motivo.trim())
    setGuardando(false)
    if (err) setError(err.message || 'No se pudo cancelar')
  }

  return (
    <Modal onCerrar={guardando ? undefined : onCerrar} titulo={textos.titulo || `Cancelar ${articulo} ${nombreMin}`} subtitulo={destino}
      icono={<Ban size={17} />} bloqueado={guardando} z={z}
      pie={<>
        <button type="button" onClick={onCerrar} disabled={guardando} className={ui.btnSecundario}>Volver</button>
        <button type="button" onClick={confirmar} disabled={guardando} className={ui.btnPrimario}>
          {guardando ? <><Loader2 size={14} className="animate-spin" /> {textos.haciendo || 'Cancelando…'}</> : textos.boton || `Cancelar ${nombreMin}`}
        </button>
      </>}>
      <div className="space-y-3">
        <p className="text-[13.5px] text-slate-600 leading-relaxed">
          {textos.ayuda || (desdeRepartidor
            ? 'Se cancela y se le avisa a la oficina para que la reprograme. Los equipos no cambian.'
            : 'Se cancela con este motivo. Los equipos no cambian.')}
        </p>
        <div>
          <label htmlFor="motivo-cancelacion" className={ui.label}>Motivo</label>
          <textarea id="motivo-cancelacion" ref={campo} rows={4} autoFocus value={motivo}
            onChange={e => { setMotivo(e.target.value); if (error) setError('') }}
            placeholder={textos.ejemplo || 'Ej.: el familiar no quiso entregar el equipo porque el paciente aún lo usa'}
            aria-invalid={!!error} aria-describedby={error ? 'motivo-error' : undefined}
            className={`${ui.input} resize-none ${error ? '!border-red-400 !ring-2 !ring-red-100' : ''}`} />
          {error && <p id="motivo-error" className="mt-1.5 text-[12.5px] font-medium text-red-600">{error}</p>}
        </div>
      </div>
    </Modal>
  )
}
