import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { useT } from './lib/i18n'
import { supabase } from './lib/supabase'
import { marcarOculto, marcarVisible, revisarSesionAlAbrir, sincronizarPendientes } from './lib/foco'
import Layout from './components/Layout'
import { Card, Spinner } from './components/ui'
import Login from './pages/Login'
import Consentimiento from './pages/Consentimiento'
import Inicio from './pages/Inicio'
import Tareas from './pages/Tareas'
import Foco from './pages/Foco'
import IniciarFoco from './pages/IniciarFoco'
import Bitacora from './pages/Bitacora'
import Cuestionario from './pages/Cuestionario'
import Asistente from './pages/Asistente'
import Ajustes from './pages/Ajustes'
import Mas from './pages/Mas'
import Investigador from './pages/Investigador'

const CLAVE_DESTINO = 'focoya_destino'
const CLAVE_AVISADAS = 'focoya_avisadas'

// Efectos globales: sesión de foco, sincronización y recordatorios
function useEfectosGlobales(activo, conRecordatorios, t) {
  const [, forzar] = useState(0)

  useEffect(() => {
    if (!activo) return
    sincronizarPendientes()
    revisarSesionAlAbrir().then(() => forzar((n) => n + 1))

    const alCambiar = () => {
      if (document.visibilityState === 'hidden') marcarOculto()
      else {
        marcarVisible()
        sincronizarPendientes()
        revisarSesionAlAbrir().then(() => forzar((n) => n + 1))
      }
    }
    const alConectar = () => sincronizarPendientes()
    document.addEventListener('visibilitychange', alCambiar)
    window.addEventListener('online', alConectar)
    return () => {
      document.removeEventListener('visibilitychange', alCambiar)
      window.removeEventListener('online', alConectar)
    }
  }, [activo])

  // Recordatorio: tareas que vencen en la próxima hora (mientras la app está abierta)
  useEffect(() => {
    if (!activo || !conRecordatorios) return
    const revisar = async () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
      const ahora = new Date()
      const enUnaHora = new Date(ahora.getTime() + 3600000)
      const { data } = await supabase.from('tasks').select('id,titulo,curso,vence')
        .neq('estado', 'hecha').gte('vence', ahora.toISOString()).lte('vence', enUnaHora.toISOString())
      let avisadas = []
      try { avisadas = JSON.parse(localStorage.getItem(CLAVE_AVISADAS) || '[]') } catch { /* vacío */ }
      for (const tarea of data ?? []) {
        if (avisadas.includes(tarea.id)) continue
        try { new Notification(`${t('recordatorio')}: ${tarea.titulo}`, { body: tarea.curso, icon: '/icon.svg' }) } catch { /* algunos móviles solo permiten avisos desde un service worker */ }
        avisadas.push(tarea.id)
      }
      localStorage.setItem(CLAVE_AVISADAS, JSON.stringify(avisadas.slice(-200)))
    }
    revisar()
    const id = setInterval(revisar, 60000)
    return () => clearInterval(id)
  }, [activo, conRecordatorios]) // eslint-disable-line react-hooks/exhaustive-deps
}

function InicioGrupoB() {
  const { t } = useT()
  return (
    <div className="flex flex-col gap-5">
      <Card className="bg-mint-50">
        <h1 className="font-display text-xl font-bold text-mint-700">{t('grupo_b_titulo')}</h1>
        <p className="mt-1 text-slate-700">{t('grupo_b_texto')}</p>
      </Card>
      <Cuestionario />
    </div>
  )
}

export default function App() {
  const { session, perfil, cargando } = useAuth()
  const { t } = useT()
  const ubicacion = useLocation()
  const navegar = useNavigate()
  const grupoB = perfil?.grupo === 'B' && perfil?.rol !== 'investigador'
  const investigador = perfil?.rol === 'investigador'
  const listo = Boolean(session && perfil?.consentimiento_at)

  useEfectosGlobales(listo && !grupoB, !grupoB, t)

  // Si alguien toca la tarjeta NFC sin haber iniciado sesión, recordamos a dónde iba
  useEffect(() => {
    if (!session && ubicacion.pathname === '/foco/iniciar') {
      sessionStorage.setItem(CLAVE_DESTINO, ubicacion.pathname + ubicacion.search)
    }
    if (listo) {
      const destino = sessionStorage.getItem(CLAVE_DESTINO)
      if (destino) {
        sessionStorage.removeItem(CLAVE_DESTINO)
        if (!grupoB) navegar(destino, { replace: true })
      }
    }
  }, [session, listo, grupoB, ubicacion, navegar])

  if (cargando) return <Spinner label={t('cargando')} />
  if (!session) return <Login />
  if (!perfil) return <Spinner label={t('cargando')} />
  if (!perfil.consentimiento_at) return <Consentimiento />

  return (
    <Routes>
      <Route element={<Layout />}>
        {grupoB ? (
          <>
            <Route index element={<InicioGrupoB />} />
            <Route path="cuestionario" element={<InicioGrupoB />} />
            <Route path="ajustes" element={<Ajustes />} />
          </>
        ) : (
          <>
            <Route index element={<Inicio />} />
            <Route path="tareas" element={<Tareas />} />
            <Route path="foco" element={<Foco />} />
            <Route path="foco/iniciar" element={<IniciarFoco />} />
            <Route path="bitacora" element={<Bitacora />} />
            <Route path="asistente" element={<Asistente />} />
            <Route path="cuestionario" element={<Cuestionario />} />
            <Route path="ajustes" element={<Ajustes />} />
            <Route path="mas" element={<Mas />} />
            {investigador && <Route path="investigador" element={<Investigador />} />}
          </>
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
