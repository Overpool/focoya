import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { useTareas } from '../lib/datos'
import { aInputLocal, etiquetaVencimiento, formatoFecha } from '../lib/util'
import { Button, Card, Field, PageTitle, inputClass } from '../components/ui'
import Icon from '../components/Icon'

const vacia = { curso: '', titulo: '', vence: '', prioridad: 2 }

export default function Tareas() {
  const { t, idioma } = useT()
  const { tareas, cargando, error, crear, actualizar, eliminar } = useTareas()
  const [filtro, setFiltro] = useState('pendientes')
  const [abierto, setAbierto] = useState(false)
  const [form, setForm] = useState(vacia)
  const [editando, setEditando] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const lista = tareas.filter((x) => (filtro === 'todas' ? true : filtro === 'hechas' ? x.estado === 'hecha' : x.estado !== 'hecha'))
  const cursos = [...new Set(tareas.map((x) => x.curso))]

  const abrir = (tarea = null) => {
    setEditando(tarea?.id ?? null)
    setForm(tarea ? { curso: tarea.curso, titulo: tarea.titulo, vence: aInputLocal(tarea.vence), prioridad: tarea.prioridad } : vacia)
    setAbierto(true)
  }

  const guardar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    const datos = {
      curso: form.curso.trim(),
      titulo: form.titulo.trim(),
      vence: form.vence ? new Date(form.vence).toISOString() : null,
      prioridad: Number(form.prioridad),
    }
    const err = editando ? await actualizar(editando, datos) : await crear(datos)
    setGuardando(false)
    if (!err) setAbierto(false)
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <PageTitle>{t('tareas_titulo')}</PageTitle>
        <Button onClick={() => abrir()} className="shrink-0"><Icon name="plus" /> <span className="hidden sm:inline">{t('tareas_nueva')}</span></Button>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto" role="tablist">
        {['pendientes', 'hechas', 'todas'].map((f) => (
          <button key={f} role="tab" aria-selected={filtro === f} onClick={() => setFiltro(f)}
            className={`min-h-11 shrink-0 rounded-full px-5 text-sm font-bold ${filtro === f ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}>
            {t(`tareas_${f}`)}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 rounded-2xl bg-red-50 p-4 text-red-700">{t('error')}</p>}

      {cargando ? <p className="text-slate-500">{t('cargando')}</p>
        : lista.length === 0 ? <Card><p className="text-slate-600">{t('tareas_vacia')}</p></Card>
        : (
          <ul className="flex flex-col gap-3">
            {lista.map((x) => {
              const et = etiquetaVencimiento(x.vence, t)
              const hecha = x.estado === 'hecha'
              return (
                <li key={x.id} className="rounded-3xl border border-brand-100 bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <button aria-label={hecha ? t('estado_pendiente') : t('estado_hecha')}
                      onClick={() => actualizar(x.id, { estado: hecha ? 'pendiente' : 'hecha' })}
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 ${hecha ? 'border-brand-600 bg-brand-600 text-white' : 'border-brand-200 text-transparent hover:border-brand-500'}`}>
                      <Icon name="check" size={18} stroke={3} />
                    </button>
                    <button className="min-w-0 flex-1 text-left" onClick={() => abrir(x)}>
                      <p className={`font-semibold ${hecha ? 'text-slate-400 line-through' : ''}`}>{x.titulo}</p>
                      <p className="mt-0.5 text-sm text-slate-600">{x.curso}{x.vence ? ` · ${formatoFecha(x.vence, idioma)}` : ''}</p>
                    </button>
                    {et && !hecha && <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${et.tono === 'rojo' ? 'bg-red-50 text-red-700' : 'bg-sand-100 text-sand-700'}`}>{et.texto}</span>}
                  </div>
                  {!hecha && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 pl-11">
                      <select aria-label={t('tareas_estado')} value={x.estado} onChange={(e) => actualizar(x.id, { estado: e.target.value })}
                        className="min-h-10 rounded-xl border border-brand-100 bg-brand-50 px-3 text-sm font-semibold text-brand-900">
                        <option value="pendiente">{t('estado_pendiente')}</option>
                        <option value="en_progreso">{t('estado_en_progreso')}</option>
                        <option value="hecha">{t('estado_hecha')}</option>
                      </select>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${x.prioridad === 1 ? 'bg-red-50 text-red-700' : x.prioridad === 2 ? 'bg-sand-100 text-sand-700' : 'bg-mint-50 text-mint-700'}`}>{t(`prio_${x.prioridad}`)}</span>
                      <Link to={`/asistente?tarea=${encodeURIComponent(x.titulo)}&curso=${encodeURIComponent(x.curso)}`}
                        className="min-h-10 content-center rounded-xl px-3 text-sm font-bold text-brand-600 hover:bg-brand-50">{t('tareas_dividir')}</Link>
                      <button onClick={() => eliminar(x.id)} aria-label={t('tareas_eliminar')}
                        className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700">
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

      {abierto && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setAbierto(false)}>
          <form onSubmit={guardar} onClick={(e) => e.stopPropagation()}
            className="bottom-safe w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-brand-900">{editando ? t('tareas_tarea') : t('tareas_nueva')}</h2>
              <button type="button" onClick={() => setAbierto(false)} aria-label={t('tareas_cancelar')} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-brand-50"><Icon name="close" /></button>
            </div>
            <div className="flex flex-col gap-4">
              <Field label={t('tareas_curso')}>
                <input className={inputClass} required list="cursos" value={form.curso} onChange={(e) => setForm({ ...form, curso: e.target.value })} />
                <datalist id="cursos">{cursos.map((c) => <option key={c} value={c} />)}</datalist>
              </Field>
              <Field label={t('tareas_tarea')}>
                <input className={inputClass} required maxLength={160} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={t('tareas_vence')}>
                  <input className={inputClass} type="datetime-local" value={form.vence} onChange={(e) => setForm({ ...form, vence: e.target.value })} />
                </Field>
                <Field label={t('tareas_prioridad')}>
                  <select className={inputClass} value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })}>
                    <option value={1}>{t('prio_1')}</option>
                    <option value={2}>{t('prio_2')}</option>
                    <option value={3}>{t('prio_3')}</option>
                  </select>
                </Field>
              </div>
              <div className="mt-2 flex gap-2">
                <Button type="button" variant="secondary" className="flex-1" onClick={() => setAbierto(false)}>{t('tareas_cancelar')}</Button>
                <Button type="submit" className="flex-1" disabled={guardando}>{t('tareas_guardar')}</Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
