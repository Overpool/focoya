import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { Button, Card, PageTitle } from '../components/ui'

const ITEMS = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6']

export default function Cuestionario() {
  const { t } = useT()
  const { user, perfil } = useAuth()
  const [previas, setPrevias] = useState(null)
  const [momento, setMomento] = useState('pre')
  const [dias, setDias] = useState(null)
  const [resp, setResp] = useState({})
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cargar = async () => {
    const { data } = await supabase.from('questionnaires').select('*').eq('user_id', user.id)
    const mapa = Object.fromEntries((data ?? []).map((q) => [q.momento, q]))
    setPrevias(mapa)
    setMomento(mapa.pre ? 'post' : 'pre')
  }
  useEffect(() => { cargar() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!previas) return <p className="text-slate-500">{t('cargando')}</p>

  const hecho = previas[momento]
  const sinEstudio = dias === 0
  const completo = dias !== null && (sinEstudio || ITEMS.every((k) => resp[k] !== undefined))

  const enviar = async () => {
    if (!completo) { setAviso(t('cuest_falta')); return }
    setEnviando(true); setAviso('')
    const fila = { user_id: user.id, momento, dias_estudio: dias }
    ITEMS.forEach((k) => { fila[k] = sinEstudio ? null : resp[k] })
    const { error } = await supabase.from('questionnaires').insert(fila)
    setEnviando(false)
    if (error) { setAviso(error.code === '23505' ? t('cuest_ya') : t('error')); return }
    setDias(null); setResp({})
    await cargar()
  }

  return (
    <div>
      <PageTitle sub={perfil?.codigo}>{t('cuest_titulo')}</PageTitle>

      <div className="mb-5 grid grid-cols-2 gap-2" role="tablist">
        {['pre', 'post'].map((m) => (
          <button key={m} role="tab" aria-selected={momento === m} onClick={() => setMomento(m)}
            className={`min-h-12 rounded-2xl font-display font-bold ${momento === m ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}>
            {t(`cuest_${m}`)} {previas[m] ? '✓' : ''}
          </button>
        ))}
      </div>

      {hecho ? (
        <Card className="text-center">
          <p className="font-display text-lg font-bold text-mint-700">{t('cuest_listo')}</p>
          <p className="mt-3 text-sm font-bold text-slate-600">{t('cuest_puntaje')} (0–100)</p>
          <p className="font-display text-5xl font-extrabold text-brand-700">{hecho.puntaje ?? '—'}</p>
        </Card>
      ) : momento === 'post' && !previas.pre ? (
        <Card><p className="text-slate-600">{t('cuest_cerrado')}</p></Card>
      ) : (
        <div className="flex flex-col gap-4">
          <Card>
            <p className="font-semibold text-brand-900">{t('cuest_intro')}</p>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button key={n} onClick={() => setDias(n)} aria-pressed={dias === n}
                  className={`min-h-12 rounded-2xl font-display text-lg font-bold ${dias === n ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}>{n}</button>
              ))}
            </div>
          </Card>

          {dias > 0 && (
            <>
              <p className="px-1 font-display font-semibold text-brand-700">{t('cuest_instruccion')}</p>
              {ITEMS.map((k, i) => (
                <fieldset key={k} className="rounded-3xl border border-brand-100 bg-white p-5">
                  <legend className="sr-only">{t(k)}</legend>
                  <p className="font-semibold"><span className="text-brand-500">{i + 1}.</span> {t(k)}</p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
                    {[0, 1, 2, 3, 4].map((v) => (
                      <label key={v} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2 text-sm font-semibold sm:flex-col sm:justify-center sm:gap-1 sm:px-2 sm:text-center ${resp[k] === v ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-900'}`}>
                        <input type="radio" name={k} value={v} className="sr-only" checked={resp[k] === v} onChange={() => setResp({ ...resp, [k]: v })} />
                        <span className="font-display text-lg font-bold">{v}</span>
                        <span>{t(`op_${v}`)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </>
          )}

          {aviso && <p className="rounded-2xl bg-red-50 p-4 text-red-700" role="alert">{aviso}</p>}
          <Button onClick={enviar} disabled={enviando || dias === null} className="min-h-14 text-lg">{t('cuest_enviar')}</Button>
        </div>
      )}
    </div>
  )
}
