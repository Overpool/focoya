import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

export function useTareas() {
  const [tareas, setTareas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('tasks').select('*')
      .order('estado', { ascending: true })
      .order('vence', { ascending: true, nullsFirst: false })
    if (err) setError(err.message)
    else setTareas(data)
    setCargando(false)
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const crear = async (t) => {
    const { error: err } = await supabase.from('tasks').insert(t)
    if (!err) await cargar()
    return err
  }
  const crearVarias = async (lista) => {
    const { error: err } = await supabase.from('tasks').insert(lista)
    if (!err) await cargar()
    return err
  }
  const actualizar = async (id, cambios) => {
    if (cambios.estado) cambios.completada_at = cambios.estado === 'hecha' ? new Date().toISOString() : null
    setTareas((prev) => prev.map((x) => (x.id === id ? { ...x, ...cambios } : x)))
    const { error: err } = await supabase.from('tasks').update(cambios).eq('id', id)
    if (err) await cargar()
    return err
  }
  const eliminar = async (id) => {
    setTareas((prev) => prev.filter((x) => x.id !== id))
    const { error: err } = await supabase.from('tasks').delete().eq('id', id)
    if (err) await cargar()
    return err
  }

  return { tareas, cargando, error, recargar: cargar, crear, crearVarias, actualizar, eliminar }
}

export function useSesiones(dias = null) {
  const [sesiones, setSesiones] = useState([])
  const [cargando, setCargando] = useState(true)
  const cargar = useCallback(async () => {
    let q = supabase.from('sessions').select('*').order('inicio', { ascending: false })
    if (dias) q = q.gte('inicio', new Date(Date.now() - dias * 86400000).toISOString())
    const { data } = await q
    setSesiones(data ?? [])
    setCargando(false)
  }, [dias])
  useEffect(() => { cargar() }, [cargar])
  return { sesiones, cargando, recargar: cargar }
}

// Resumen: sesiones cerradas, minutos activos y salidas por hora
export function resumirSesiones(sesiones) {
  const cerradas = sesiones.filter((s) => s.fin)
  const minutos = cerradas.reduce((a, s) => a + Number(s.minutos_activos || 0), 0)
  const minutosTotales = cerradas.reduce((a, s) => a + Number(s.minutos_activos || 0) + Number(s.minutos_fuera || 0), 0)
  const salidas = cerradas.reduce((a, s) => a + Number(s.interrupciones || 0), 0)
  return {
    sesiones: cerradas.length,
    minutos: Math.round(minutos),
    salidasHora: minutosTotales > 0 ? Math.round((salidas / (minutosTotales / 60)) * 10) / 10 : null,
  }
}
