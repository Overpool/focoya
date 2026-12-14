import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)

  const cargarPerfil = useCallback(async (userId) => {
    if (!userId) { setPerfil(null); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setPerfil(data ?? null)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await cargarPerfil(data.session?.user?.id)
      setCargando(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, nueva) => {
      setSession(nueva)
      // Diferido: evita llamar a Supabase dentro del propio callback de auth
      setTimeout(() => cargarPerfil(nueva?.user?.id), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [cargarPerfil])

  const actualizarPerfil = async (cambios) => {
    const { data, error } = await supabase.from('profiles').update(cambios).eq('id', session.user.id).select().single()
    if (!error) setPerfil(data)
    return { error }
  }

  const salir = () => supabase.auth.signOut()

  return (
    <AuthCtx.Provider value={{ session, user: session?.user ?? null, perfil, cargando, actualizarPerfil, salir, recargarPerfil: () => cargarPerfil(session?.user?.id) }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
