import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { Button, Field, inputClass } from '../components/ui'

export default function Login() {
  const { t, idioma, setIdioma } = useT()
  const [modo, setModo] = useState('entrar')
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setError(''); setMensaje(''); setEnviando(true)
    const credenciales = { email: correo.trim(), password: clave }
    const { data, error: err } = modo === 'entrar'
      ? await supabase.auth.signInWithPassword(credenciales)
      : await supabase.auth.signUp({ ...credenciales, options: { emailRedirectTo: window.location.origin } })
    setEnviando(false)
    if (err) { setError(err.message); return }
    if (modo === 'crear' && !data.session) setMensaje(t('login_revisa_correo'))
  }

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-brand-700 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center text-white">
          <img src="/icon.svg" alt="" className="h-20 w-20" />
          <h1 className="font-display text-3xl font-extrabold">{t('login_titulo')}</h1>
          <p className="text-brand-100">{t('login_sub')}</p>
        </div>

        <form onSubmit={enviar} className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-xl">
          <Field label={t('login_correo')}>
            <input className={inputClass} type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </Field>
          <Field label={t('login_clave')}>
            <input className={inputClass} type="password" minLength={6} required
              autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
              value={clave} onChange={(e) => setClave(e.target.value)} />
          </Field>
          {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
          {mensaje && <p className="rounded-2xl bg-mint-50 px-4 py-3 text-sm text-mint-700" role="status">{mensaje}</p>}
          <Button type="submit" disabled={enviando}>{modo === 'entrar' ? t('login_entrar') : t('login_crear')}</Button>
          <button type="button" className="min-h-11 text-sm font-bold text-brand-600 underline-offset-4 hover:underline"
            onClick={() => { setModo(modo === 'entrar' ? 'crear' : 'entrar'); setError(''); setMensaje('') }}>
            {modo === 'entrar' ? t('login_cambiar_crear') : t('login_cambiar_entrar')}
          </button>
        </form>

        <div className="mt-5 flex justify-center gap-2" role="group" aria-label="Idioma">
          {['es', 'en', 'qu'].map((l) => (
            <button key={l} type="button" onClick={() => setIdioma(l)}
              className={`min-h-10 rounded-full px-4 text-sm font-bold ${idioma === l ? 'bg-white text-brand-700' : 'bg-brand-600 text-white'}`}>
              {l === 'es' ? 'Español' : l === 'en' ? 'English' : 'Runasimi'}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
