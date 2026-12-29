'use client'
import { useEffect, useMemo, useState } from 'react'
import { X, Loader2, FileText, ChevronLeft, RotateCw } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { cargarParaFirma, guardarActas } from '@/lib/actas/firmar'
import { construirContexto, paraPlantilla, edadDe } from '@/lib/actas/contexto'
import VistaActa from '@/components/actas/VistaActa'
import { EditorInsumos } from '@/components/actas/LlenarFormatos'
import { leerDatosActa, camposPedidos } from '@/lib/actas/campos'
import { firmasOtrasDe } from '@/lib/actas/render'
import FirmaPad from '@/components/entregas/FirmaPad'
import FirmaHorizontal from '@/components/entregas/FirmaHorizontal'
import { ui } from '@/lib/ui'

const inputCls = 'w-full px-3 py-2.5 border border-slate-200 rounded-[9px] text-[16px] md:text-[13.5px] text-slate-800 outline-none focus:border-[#D81B43] bg-white placeholder:text-slate-400'
const labelCls = 'block text-[11px] font-bold uppercase tracking-[0.07em] text-slate-500 mb-1.5'
const TIPOS_DOC = ['CC', 'TI', 'RC', 'CE', 'PA']

// Paso único de firma de un préstamo, igual para entrega a domicilio
// (Entregas y vista del repartidor) y préstamo en oficina (al crearlo):
//   0       datos: quién recibe, datos del paciente que piden los formatos,
//           insumos y quién entrega. Llega lleno con lo que se escribió al crear
//           el préstamo (ordenes_servicio.datos_acta); aquí solo se corrige.
//   1..N    revisión de cada formato ya lleno
//   N+1     firma de quien recibe (el paciente o su familiar, primero y sola)
//   N+2..   firmas de otras personas que piden los formatos (p. ej. "Funcionario
//           Dusakawi IPSI"; render.js → firmasOtrasDe). Se pueden saltar: quedan
//           en blanco para firmar en papel
//   último  firma de quien entrega (el repartidor o técnico, después)
// Al confirmar corre `alFirmar` (p. ej. completar la entrega; si devuelve un
// error no se guarda nada) y luego guarda una fila de `actas` por formato.
// alFirmar puede devolver { entregaId } (la fila de entregas que creó) para
// relacionar las actas.
//
// Otras acciones (recogida, recarga, cambio; lib/accionesPrestamo.js): accion,
// plantillaIds, los equipos del acta (equipos / retirados) y datosIniciales (lo
// que se llenó al programarla). Ahí lo escrito no se guarda en el préstamo:
// alFirmar recibe datosActa y lo guarda con la acción.
const ROLES_ACCION = {
  prestamo: { paciente: 'Quién recibe', firmaPaciente: 'Firma de quien recibe', firmaIngemedic: 'Firma de quien entrega', ingemedic: 'Quién entrega', obs: 'Observaciones (estado del equipo al entregar)' },
  devolucion: { paciente: 'Quién entrega los equipos (paciente o familiar)', firmaPaciente: 'Firma de quien entrega los equipos', firmaIngemedic: 'Firma de quien recibe por Ingemedic', ingemedic: 'Quién recibe por Ingemedic', obs: 'Observaciones (estado del equipo al recogerlo)' },
  recarga: { paciente: 'Quién recibe la recarga', firmaPaciente: 'Firma de quien recibe', firmaIngemedic: 'Firma de quien recarga', ingemedic: 'Quién recarga', obs: 'Observaciones de la recarga' },
  cambio: { paciente: 'Quién recibe (paciente o familiar)', firmaPaciente: 'Firma de quien recibe', firmaIngemedic: 'Firma de quien hace el cambio', ingemedic: 'Quién hace el cambio', obs: 'Observaciones del cambio' },
}

export default function FirmaActas({ ordenId, entregaId = null, titulo = 'Firmar acta de entrega', alFirmar, onCancelar, onHecho,
  accion = 'prestamo', plantillaIds, equipos: equiposActa, soloEquipoIds = null, retirados = [], datosIniciales }) {
  const roles = ROLES_ACCION[accion] || ROLES_ACCION.prestamo
  const supabase = useMemo(() => createClient(), [])
  const [base, setBase] = useState(null)
  const [error, setError] = useState(null)
  const [paso, setPaso] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [recibe, setRecibe] = useState({ esPaciente: false, nombre: '', documento: '', parentesco: '', telefono: '', correo: '' })
  const [pac, setPac] = useState({})
  const [diagnostico, setDiagnostico] = useState('')
  const [edad, setEdad] = useState('') // en años (datos_acta.edad), no la fecha de nacimiento
  const [ciudad, setCiudad] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [insumos, setInsumos] = useState([])
  const [extra, setExtra] = useState({}) // campos propios de la plantilla (lib/actas/campos.js)
  // "Más campos del formato" llenados al crear el préstamo: se conservan tal cual
  const [opcionales, setOpcionales] = useState({ valores: {}, estados: {}, manuales: {} })
  const [entrega, setEntrega] = useState({ nombre: '', cargo: '', tipo_documento: 'CC', documento: '' })
  // Quien entrega es quien tiene la sesión: con el perfil completo solo firma.
  // Si le faltan datos se le piden aquí y quedan guardados en su perfil.
  const [editarEntrega, setEditarEntrega] = useState(false)
  const [firmas, setFirmas] = useState({ recibe: null, entrega: null })
  // Firma que se está trazando ahora: el pad sigue abierto aunque ya haya trazos.
  // Al volver a un paso ya firmado se muestra la firma con "Volver a firmar".
  const [trazando, setTrazando] = useState(null)
  const [horizontal, setHorizontal] = useState(null) // { rol, quien }: firma de lado a pantalla completa

  useEffect(() => {
    let cancelado = false
    cargarParaFirma(supabase, ordenId, { plantillaIds })
      .then(b => {
        if (cancelado) return
        const p = b.orden.paciente || {}
        setBase(b)
        setPac({ tipo_documento: p.tipo_documento || 'CC', cedula: p.cedula || '', barrio: p.barrio || '', eps: p.eps || '' })
        setDiagnostico(b.orden.diagnostico || '')
        // Lo que se llenó al crear el préstamo (o al programar la acción)
        const d = leerDatosActa(datosIniciales || b.orden.datos_acta)
        setCiudad(d.ciudad || p.ciudad || '')
        setEdad(d.edad || edadDe(p.fecha_nacimiento) || '')
        setObservaciones(d.observaciones || '')
        setInsumos(d.insumos)
        setExtra(d.extra)
        setOpcionales({ valores: d.valores, estados: d.estados, manuales: d.manuales })
        // Quien recibe arranca vacío salvo que ya se haya marcado que es el mismo paciente
        setRecibe({ ...d.recibe, esPaciente: !!p.nombre && d.recibe.esPaciente === true })
        setEntrega({ nombre: b.usuario.nombre || '', cargo: b.usuario.cargo || '', tipo_documento: b.usuario.tipo_documento || 'CC', documento: b.usuario.cedula || '' })
        setEditarEntrega(!(b.usuario.nombre && b.usuario.cargo && b.usuario.cedula))
      })
      .catch(e => { if (!cancelado) setError(e.message || 'No se pudo cargar el préstamo') })
    return () => { cancelado = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, ordenId])

  const paciente = base?.orden.paciente
  const datosRecibe = useMemo(() => recibe.esPaciente && paciente
    ? { ...recibe, nombre: paciente.nombre, documento: pac.cedula, parentesco: '', telefono: recibe.telefono || paciente.telefono || '', correo: recibe.correo || paciente.correo || '' }
    : recibe, [recibe, paciente, pac.cedula])
  // Nombre, documento o parentesco de otra persona: deja de ser el paciente
  const cambiarRecibe = (k, v) => setRecibe(r => r.esPaciente && paciente
    ? { ...r, esPaciente: false, nombre: paciente.nombre || '', documento: pac.cedula || '', parentesco: '', [k]: v }
    : { ...r, [k]: v })

  // Contexto con lo que se lleva escrito: la revisión muestra el acta tal cual quedará
  const ctx = useMemo(() => base && construirContexto({
    empresa: base.empresa,
    orden: { ...base.orden, diagnostico, paciente: paciente ? { ...paciente, ...pac, ciudad } : null },
    // soloEquipoIds: entrega parcial, el acta sale solo con lo que sí se recibe
    equipos: equiposActa || (soloEquipoIds ? base.equipos.filter(e => soloEquipoIds.includes(e.id)) : base.equipos), retirados,
    datos: { ciudad, edad, observaciones, recibe: datosRecibe, entrega, insumos, extra, ...opcionales, motivo: datosIniciales?.motivo },
    firmas,
  }), [base, paciente, pac, diagnostico, ciudad, edad, observaciones, datosRecibe, entrega, insumos, extra, opcionales, firmas, equiposActa, soloEquipoIds, retirados, datosIniciales])

  const plantillas = useMemo(() => base?.plantillas || [], [base])
  const pedidos = useMemo(() => camposPedidos(plantillas), [plantillas])
  const camposExtra = pedidos.campos.filter(c => c.grupo === 'Otros datos')
  const otras = useMemo(() => firmasOtrasDe(plantillas), [plantillas])
  const pasoFirma = plantillas.length + 1       // firma de quien recibe
  const pasoFirmaEntrega = plantillas.length + 2 + otras.length // firma de quien entrega (último)
  const otraDelPaso = paso > pasoFirma && paso < pasoFirmaEntrega ? otras[paso - pasoFirma - 1] : null
  const docActual = paso >= 1 && paso <= plantillas.length ? plantillas[paso - 1] : null

  function validarDatos() {
    if (!datosRecibe.nombre?.trim()) return 'Escribe el nombre de quien recibe'
    if (!datosRecibe.documento?.trim()) return 'Escribe el documento de quien recibe'
    if (!entrega.nombre.trim()) return 'Escribe el nombre de quien entrega'
    if (!entrega.documento.trim()) return 'Escribe el documento de quien entrega'
    if (!plantillas.length) return 'Este préstamo no tiene formatos asignados'
    return null
  }

  function siguiente() {
    if (paso === 0) {
      const msg = validarDatos()
      if (msg) { setError(msg); return }
    }
    if (paso === pasoFirma && !firmas.recibe) { setError('Falta la firma de quien recibe'); return }
    setError(null); setTrazando(null)
    setPaso(p => p + 1)
  }

  async function confirmar() {
    if (!firmas.recibe) { setError('Falta la firma de quien recibe'); return }
    if (!firmas.entrega) { setError('Falta la firma de quien entrega'); return }
    setGuardando(true); setError(null)

    // Lo que se completó del paciente y el diagnóstico queda guardado para la próxima vez
    if (paciente?.id) {
      const cambios = Object.fromEntries(Object.entries({ ...pac, ciudad }).filter(([k, v]) => (v || null) !== (paciente[k] || null)).map(([k, v]) => [k, v || null]))
      if (Object.keys(cambios).length) {
        const { error: errPac } = await supabase.from('pacientes').update(cambios).eq('id', paciente.id)
        if (errPac) {
          setError(errPac.code === '23505' ? 'Esa cédula ya está registrada en otro paciente' : 'No se guardaron los datos del paciente: ' + errPac.message)
          setGuardando(false); return
        }
      }
    }
    // Diagnóstico y datos de los formatos quedan en el préstamo, como se firmaron
    // (en otra acción, los datos se guardan con la acción: alFirmar → datosActa)
    const datosActa = { recibe, ciudad, edad, observaciones, insumos: insumos.filter(i => i.descripcion?.trim()), extra, ...opcionales, motivo: datosIniciales?.motivo }
    await supabase.from('ordenes_servicio').update(accion === 'prestamo'
      ? { diagnostico: diagnostico || null, datos_acta: datosActa }
      : { diagnostico: diagnostico || null }).eq('id', ordenId)

    // Lo que faltaba en el perfil de quien entrega queda guardado (no se pisa lo que ya tenía)
    const u = base.usuario
    if (u.id) {
      const faltaba = {}
      if (entrega.cargo.trim() && !u.cargo) faltaba.cargo = entrega.cargo.trim()
      if (entrega.documento.trim() && !u.cedula) Object.assign(faltaba, { cedula: entrega.documento.trim(), tipo_documento: entrega.tipo_documento })
      if (Object.keys(faltaba).length) await supabase.from('usuarios').update(faltaba).eq('id', u.id)
    }

    const resumen = { recibidoPor: datosRecibe.nombre.trim(), firma: firmas.recibe, observaciones, datosActa }
    let idEntrega = entregaId
    if (alFirmar) {
      const r = await alFirmar(resumen)
      if (r && !r.entregaId) { setError(r.message || String(r)); setGuardando(false); return }
      if (r?.entregaId) idEntrega = r.entregaId
    }
    const { data, error: errActas } = await guardarActas(supabase, { ordenId, entregaId: idEntrega, accion, plantillas, ctx, firmas })
    if (errActas) { setError('No se guardaron las actas: ' + errActas.message); setGuardando(false); return }
    onHecho({ ...resumen, actas: data })
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[60]" onClick={guardando ? undefined : onCancelar} />
      <div className="fixed inset-0 h-[100dvh] md:inset-y-6 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:h-auto md:w-[min(1120px,calc(100vw-3rem))] md:rounded-2xl bg-white z-[60] flex flex-col shadow-2xl overflow-hidden"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="px-4 md:px-5 py-3 md:py-3.5 border-b border-slate-200 flex items-center gap-2 md:gap-3 flex-shrink-0">
          {paso > 0 && (
            <button onClick={() => { setError(null); setTrazando(null); setPaso(p => p - 1) }} disabled={guardando}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><ChevronLeft size={18} /></button>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-bold text-slate-800 truncate">{titulo}</div>
            <div className="text-[12px] text-slate-400 truncate">
              {base ? `${base.orden.codigo} · ${base.orden.cliente?.nombre || ''}` : 'Cargando…'}
            </div>
            {base && (
              <div className="flex items-center gap-1 mt-1.5" aria-label={`Paso ${paso + 1} de ${pasoFirmaEntrega + 1}`}>
                {Array.from({ length: pasoFirmaEntrega + 1 }, (_, i) => (
                  <span key={i} className={`h-1 rounded-full transition-all ${i === paso ? 'w-5 bg-[#D81B43]' : i < paso ? 'w-2.5 bg-[#D81B43]/50' : 'w-2.5 bg-slate-200'}`} />
                ))}
                <span className="ml-1.5 text-[11px] text-slate-400">Paso {paso + 1} de {pasoFirmaEntrega + 1}</span>
              </div>
            )}
          </div>
          <button onClick={onCancelar} disabled={guardando} className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"><X size={16} /></button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          {!base && !error && <div className="flex items-center gap-2 p-6 text-[13px] text-slate-400"><Loader2 size={14} className="animate-spin" /> Cargando préstamo y formatos…</div>}

          {base && paso === 0 && (
            <div className="p-5 md:p-6 space-y-6">
              <section>
                <div className="text-[13px] font-bold text-slate-700 mb-3">{roles.paciente}</div>
                {paciente && (
                  <label className="flex items-center gap-2 mb-3 cursor-pointer text-[13.5px] text-slate-700">
                    <input type="checkbox" checked={recibe.esPaciente} onChange={e => setRecibe(r => ({ ...r, esPaciente: e.target.checked }))} />
                    {accion === 'devolucion' ? 'Entrega' : 'Recibe'} el mismo paciente ({paciente.nombre})
                  </label>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Siempre a la vista: con "el mismo paciente" salen sus datos, y escribir otra persona desmarca la casilla */}
                  <div><label className={labelCls}>Nombre <span className="text-[#D81B43]">*</span></label>
                    <input value={datosRecibe.nombre || ''} onChange={e => cambiarRecibe('nombre', e.target.value)} className={inputCls} /></div>
                  <div><label className={labelCls}>Documento <span className="text-[#D81B43]">*</span></label>
                    <input value={datosRecibe.documento || ''} inputMode="numeric" onChange={e => cambiarRecibe('documento', e.target.value)} className={inputCls} /></div>
                  <div><label className={labelCls}>Parentesco con el paciente</label>
                    <input value={datosRecibe.parentesco || ''} placeholder="Hijo, esposa, cuidador…" onChange={e => cambiarRecibe('parentesco', e.target.value)} className={inputCls} /></div>
                  <div><label className={labelCls}>Teléfono</label>
                    <input value={datosRecibe.telefono || ''} inputMode="tel" onChange={e => setRecibe(r => ({ ...r, telefono: e.target.value }))} className={inputCls} /></div>
                  <div><label className={labelCls}>Correo</label>
                    <input value={datosRecibe.correo || ''} type="email" onChange={e => setRecibe(r => ({ ...r, correo: e.target.value }))} className={inputCls} /></div>
                </div>
              </section>

              {paciente && (
                <section>
                  <div className="text-[13px] font-bold text-slate-700 mb-1">Datos del paciente para los formatos</div>
                  <div className="text-[12px] text-slate-400 mb-3">Lo que completes aquí queda guardado en el paciente.</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div><label className={labelCls}>Tipo de documento</label>
                      <select value={pac.tipo_documento} onChange={e => setPac(p => ({ ...p, tipo_documento: e.target.value }))} className={inputCls}>
                        {TIPOS_DOC.map(t => <option key={t} value={t}>{t}</option>)}
                      </select></div>
                    <div><label className={labelCls}>Número</label>
                      <input value={pac.cedula} inputMode="numeric" onChange={e => setPac(p => ({ ...p, cedula: e.target.value.replace(/[^0-9]/g, '') }))} className={inputCls} /></div>
                    <div><label className={labelCls}>Edad (años)</label>
                      <input value={edad} inputMode="numeric" onChange={e => setEdad(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))} className={inputCls} /></div>
                    <div><label className={labelCls}>EPS</label>
                      <input value={pac.eps} onChange={e => setPac(p => ({ ...p, eps: e.target.value }))} className={inputCls} /></div>
                    <div><label className={labelCls}>Barrio</label>
                      <input value={pac.barrio} onChange={e => setPac(p => ({ ...p, barrio: e.target.value }))} className={inputCls} /></div>
                    <div><label className={labelCls}>Ciudad de la entrega</label>
                      <input value={ciudad} onChange={e => setCiudad(e.target.value)} className={inputCls} /></div>
                    <div className="sm:col-span-3"><label className={labelCls}>Diagnóstico (Dx)</label>
                      <input value={diagnostico} onChange={e => setDiagnostico(e.target.value)} className={inputCls} /></div>
                  </div>
                </section>
              )}

              <section>
                <div className="flex items-center justify-between mb-3">
                  <div className="text-[13px] font-bold text-slate-700">{roles.ingemedic}</div>
                  {!editarEntrega && (
                    <button type="button" onClick={() => setEditarEntrega(true)} className="text-[12.5px] font-semibold text-[#1B3A6B] hover:underline">Cambiar</button>
                  )}
                </div>
                {!editarEntrega ? (
                  <div className="flex items-center gap-3 px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-[10px]">
                    <div className="w-9 h-9 rounded-full bg-[#1B3A6B] text-white flex items-center justify-center text-[13px] font-bold flex-shrink-0">{entrega.nombre.charAt(0)}</div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-slate-800 truncate">{entrega.nombre}</div>
                      <div className="text-[12px] text-slate-500 truncate">{entrega.cargo} · {entrega.tipo_documento} {entrega.documento}</div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_88px_1fr] gap-3">
                      <div><label className={labelCls}>Nombre <span className="text-[#D81B43]">*</span></label>
                        <input value={entrega.nombre} onChange={e => setEntrega(x => ({ ...x, nombre: e.target.value }))} className={inputCls} /></div>
                      <div><label className={labelCls}>Cargo</label>
                        <input value={entrega.cargo} placeholder="Biomédico, auxiliar…" onChange={e => setEntrega(x => ({ ...x, cargo: e.target.value }))} className={inputCls} /></div>
                      <div><label className={labelCls}>Tipo</label>
                        <select value={entrega.tipo_documento} onChange={e => setEntrega(x => ({ ...x, tipo_documento: e.target.value }))} className={inputCls}>
                          {['CC', 'CE', 'PA', 'TI'].map(t => <option key={t} value={t}>{t}</option>)}
                        </select></div>
                      <div><label className={labelCls}>Documento <span className="text-[#D81B43]">*</span></label>
                        <input value={entrega.documento} inputMode="numeric" onChange={e => setEntrega(x => ({ ...x, documento: e.target.value.replace(/[^0-9]/g, '') }))} className={inputCls} /></div>
                    </div>
                    {base.usuario.id && !(base.usuario.cargo && base.usuario.cedula) && (
                      <div className="text-[11.5px] text-slate-400 mt-2">Lo que falte en tu perfil queda guardado para las próximas entregas.</div>
                    )}
                  </>
                )}
              </section>

              <section>
                <label className={labelCls}>{roles.obs}</label>
                <textarea value={observaciones} onChange={e => setObservaciones(e.target.value)} rows={2}
                  className={`${inputCls} resize-none`} placeholder="Ej.: equipo en óptimas condiciones, se capacita en su manejo." />
              </section>

              {pedidos.insumos && <EditorInsumos insumos={insumos} onChange={setInsumos} />}

              {camposExtra.length > 0 && (
                <section>
                  <div className="text-[13px] font-bold text-slate-700 mb-3">Otros datos</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {camposExtra.map(c => {
                      const k = c.vars[0]
                      return (
                        <div key={c.id}><label className={labelCls}>{c.label}</label>
                          <input value={extra[k] || ''} onChange={e => setExtra(x => ({ ...x, [k]: e.target.value }))} className={inputCls} /></div>
                      )
                    })}
                  </div>
                </section>
              )}

              <section className="flex flex-wrap gap-2">
                {plantillas.map(p => (
                  <span key={p.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-slate-100 text-slate-600">
                    <FileText size={12} /> {p.nombre}
                  </span>
                ))}
              </section>
            </div>
          )}

          {base && docActual && (
            <div className="bg-slate-100 p-3 md:p-6">
              <div className="text-[12.5px] text-slate-500 mb-3">Documento {paso} de {plantillas.length}: <b className="text-slate-700">{docActual.nombre}</b> · revisa los datos; la firma se recoge al final, una sola vez.</div>
              <VistaActa bloques={docActual.bloques} ctx={paraPlantilla(ctx, docActual)} />
            </div>
          )}

          {base && (paso === pasoFirma || paso === pasoFirmaEntrega || otraDelPaso) && (() => {
            const rol = paso === pasoFirma ? 'recibe' : otraDelPaso ? otraDelPaso.clave : 'entrega'
            const quien = rol === 'recibe' ? datosRecibe.nombre : otraDelPaso ? otraDelPaso.quien : entrega.nombre
            return (
              <div className="p-5 md:p-6 flex flex-col flex-1 min-h-[340px]">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#D81B43] mb-1">
                  {rol === 'recibe' ? roles.firmaPaciente : otraDelPaso ? 'Otra firma' : roles.firmaIngemedic}
                </div>
                <div className="text-[18px] font-bold text-slate-800 leading-tight">{quien}</div>
                <div className="text-[12.5px] text-slate-500 mt-1 mb-4">
                  {rol === 'recibe'
                    ? 'Pásale el dispositivo para que firme con el dedo.'
                    : otraDelPaso ? 'Pídele que firme aquí. Si no está, sigue sin su firma y queda en blanco para firmar en papel.'
                    : `Ahora firma tú para cerrar ${accion === 'prestamo' ? 'la entrega' : 'el acta'}.`}
                  {' '}Aplica a {plantillas.length === 1 ? 'el documento' : `los ${plantillas.length} documentos`}.
                </div>
                {firmas[rol] && trazando !== rol ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-3 border border-slate-200 rounded-[12px] bg-slate-50 p-4">
                    <img src={firmas[rol]} alt={`Firma de ${quien}`} className="max-h-[160px] max-w-full object-contain" />
                    <button type="button" onClick={() => setFirmas(x => ({ ...x, [rol]: null }))}
                      className="text-[12.5px] font-semibold text-[#1B3A6B] hover:underline">Volver a firmar</button>
                  </div>
                ) : (
                  <div key={rol} className="flex-1 min-h-[220px] flex flex-col">
                    <FirmaPad fullscreen onFirma={f => { setTrazando(rol); setFirmas(x => ({ ...x, [rol]: f })) }}
                      onLimpiar={() => setFirmas(x => ({ ...x, [rol]: null }))} />
                  </div>
                )}
                {/* En el celular: firmar de lado, más espacio */}
                <button type="button" onClick={() => setHorizontal({ rol, quien })}
                  className="md:hidden mt-3 self-center inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B3A6B]">
                  <RotateCw size={14} /> Firmar en horizontal
                </button>
              </div>
            )
          })()}

          {horizontal && (
            <FirmaHorizontal titulo={`Firma · ${horizontal.quien || ''}`} onCerrar={() => setHorizontal(null)}
              onListo={f => { setFirmas(x => ({ ...x, [horizontal.rol]: f })); setTrazando(null); setHorizontal(null) }} />
          )}

          {error && <div className="mx-5 my-3 px-3 py-2.5 bg-red-50 border border-red-200 rounded-[8px] text-[12.5px] text-red-700">{error}</div>}
        </div>

        {base && (
          <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2 flex-shrink-0"
            style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))' }}>
            <button onClick={onCancelar} disabled={guardando} className={ui.btnSecundario}>Cancelar</button>
            {paso < pasoFirmaEntrega
              ? <button onClick={siguiente} disabled={paso === pasoFirma && !firmas.recibe}
                  className={ui.btnAzul}>
                  {otraDelPaso ? (firmas[otraDelPaso.clave] ? 'Siguiente →' : 'Seguir sin esta firma →')
                    : paso === pasoFirma ? (otras.length ? 'Listo, siguiente firma →' : `Listo, sigue ${accion === 'prestamo' ? 'quien entrega' : 'Ingemedic'} →`) : 'Siguiente →'}
                </button>
              : <button onClick={confirmar} disabled={guardando || !firmas.recibe || !firmas.entrega}
                  className={ui.btnPrimario}>
                  {guardando ? 'Guardando…' : '✓ Confirmar y firmar'}
                </button>}
          </div>
        )}
      </div>
    </>
  )
}
