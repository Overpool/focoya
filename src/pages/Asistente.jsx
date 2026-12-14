import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { useTareas } from '../lib/datos'
import { Button, Card, Field, PageTitle, inputClass } from '../components/ui'
import Icon from '../components/Icon'

// Plan básico sin IA: pasos genéricos de una tarea académica
function pasosBasicos(tarea, idioma) {
  const es = [
    `Leer la consigna de "${tarea}" y anotar lo que piden`,
    'Reunir materiales, apuntes y fuentes',
    'Hacer un esquema o borrador corto',
    'Desarrollar la primera mitad',
    'Desarrollar la segunda mitad',
    'Revisar, corregir y entregar',
  ]
  const en = [
    `Read the instructions for "${tarea}" and note what is required`,
    'Gather materials, notes and sources',
    'Make an outline or short draft',
    'Work on the first half',
    'Work on the second half',
    'Review, fix and submit',
  ]
  return (idioma === 'en' ? en : es).map((titulo, i) => ({ titulo, minutos: i === 0 ? 15 : 25 }))
}

export default function Asistente() {
  const { t, idioma } = useT()
  const [params] = useSearchParams()
  const { crearVarias } = useTareas()
  const [tarea, setTarea] = useState(params.get('tarea') ?? '')
  const [curso, setCurso] = useState(params.get('curso') ?? '')
  const [pasos, setPasos] = useState([])
  const [basico, setBasico] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [aviso, setAviso] = useState('')

  const pedir = async (e) => {
    e.preventDefault()
    if (!tarea.trim()) return
    setCargando(true); setAviso(''); setPasos([])
    try {
      const { data } = await supabase.auth.getSession()
      const r = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
        body: JSON.stringify({ tarea: tarea.slice(0, 500), curso: curso.slice(0, 80), idioma }),
      })
      if (!r.ok) throw new Error(String(r.status))
      const json = await r.json()
      if (!Array.isArray(json.pasos) || !json.pasos.length) throw new Error('vacio')
      setPasos(json.pasos); setBasico(false)
    } catch {
      setPasos(pasosBasicos(tarea.trim(), idioma)); setBasico(true)
    }
    setCargando(false)
  }

  const agregar = async () => {
    const err = await crearVarias(pasos.map((p, i) => ({
      curso: curso.trim() || t('nav_asistente'),
      titulo: `${i + 1}. ${p.titulo}`.slice(0, 160),
      prioridad: 2,
    })))
    setAviso(err ? t('error') : t('asis_agregados'))
    if (!err) setPasos([])
  }

  return (
    <div>
      <PageTitle sub={t('asis_sub')}>{t('asis_titulo')}</PageTitle>
      <form onSubmit={pedir} className="flex flex-col gap-4 rounded-3xl border border-brand-100 bg-white p-5">
        <Field label={t('tareas_tarea')}>
          <textarea className={`${inputClass} min-h-24 py-3`} maxLength={500} required value={tarea}
            onChange={(e) => setTarea(e.target.value)} placeholder={t('asis_placeholder')} />
        </Field>
        <Field label={t('asis_curso')}>
          <input className={inputClass} maxLength={80} value={curso} onChange={(e) => setCurso(e.target.value)} />
        </Field>
        <Button type="submit" disabled={cargando}><Icon name="spark" /> {cargando ? t('cargando') : t('asis_enviar')}</Button>
      </form>

      {pasos.length > 0 && (
        <Card className="mt-5">
          <h2 className="font-display text-lg font-bold text-brand-900">{t('asis_pasos')}</h2>
          {basico && <p className="mt-1 text-xs text-slate-600">{t('asis_basico')}</p>}
          <ol className="mt-3 flex flex-col gap-2">
            {pasos.map((p, i) => (
              <li key={i} className="flex items-start gap-3 rounded-2xl bg-brand-50 p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                <span className="flex-1">{p.titulo}</span>
                {p.minutos ? <span className="shrink-0 text-xs font-bold text-mint-700">{p.minutos} min</span> : null}
              </li>
            ))}
          </ol>
          <Button className="mt-4 w-full" variant="secondary" onClick={agregar}><Icon name="plus" /> {t('asis_agregar')}</Button>
        </Card>
      )}
      {aviso && <p className="mt-4 rounded-2xl bg-mint-50 p-4 font-semibold text-mint-700" role="status">{aviso}</p>}
    </div>
  )
}
