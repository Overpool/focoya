// Lógica de la sesión de concentración.
// La sesión activa vive en localStorage para sobrevivir a recargas o cierres,
// y se sincroniza con Supabase al iniciar y al terminar. Si no hay internet,
// queda en una cola y se reintenta al volver a abrir la app.
import { supabase, VERSION_APP } from './supabase'

const CLAVE_ACTIVA = 'focoya_sesion_activa'
const CLAVE_COLA = 'focoya_cola_sesiones'
export const UMBRAL_SALIDA_MS = 3000 // salir de la app 3 s o más cuenta como una salida

const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def } catch { return def } }
const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin almacenamiento */ } }

const nuevoId = () => (crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  }))

export const sesionActiva = () => leer(CLAVE_ACTIVA, null)

function aFila(s, extra = {}) {
  return {
    id: s.id,
    origen: s.origen,
    lugar: s.lugar || null,
    inicio: new Date(s.inicio).toISOString(),
    minutos_planeados: s.minutosPlaneados,
    version_app: VERSION_APP,
    ...extra,
  }
}

async function subir(fila) {
  let error = null
  try { ({ error } = await supabase.from('sessions').upsert(fila)) } catch (e) { error = e }
  // En la cola queda solo la versión más reciente de cada sesión
  const cola = leer(CLAVE_COLA, []).filter((f) => f.id !== fila.id)
  if (error) cola.push(fila)
  guardar(CLAVE_COLA, cola)
  return !error
}

export async function sincronizarPendientes() {
  const cola = leer(CLAVE_COLA, [])
  if (!cola.length) return
  const restantes = []
  for (const fila of cola) {
    try {
      const { error } = await supabase.from('sessions').upsert(fila)
      if (error) restantes.push(fila)
    } catch { restantes.push(fila) }
  }
  guardar(CLAVE_COLA, restantes)
}

export async function iniciarSesion({ origen = 'manual', lugar = '', minutos = 25 }) {
  const existente = sesionActiva()
  if (existente) return existente
  const s = {
    id: nuevoId(),
    origen: ['nfc', 'qr', 'manual'].includes(origen) ? origen : 'manual',
    lugar: String(lugar || '').slice(0, 40),
    inicio: Date.now(),
    minutosPlaneados: Math.min(Math.max(Number(minutos) || 25, 5), 180),
    fueraMs: 0,
    interrupciones: 0,
    ocultoDesde: null,
  }
  guardar(CLAVE_ACTIVA, s)
  await subir(aFila(s))
  return s
}

// Se llama cuando la página deja de verse (cambio de app, bloqueo, otra pestaña)
export function marcarOculto() {
  const s = sesionActiva()
  if (!s || s.ocultoDesde) return
  s.ocultoDesde = Date.now()
  guardar(CLAVE_ACTIVA, s)
}

// Se llama al volver a la página
export function marcarVisible() {
  const s = sesionActiva()
  if (!s || !s.ocultoDesde) return s
  const finPlan = s.inicio + s.minutosPlaneados * 60000
  const hasta = Math.min(Date.now(), finPlan)
  const fuera = Math.max(0, hasta - s.ocultoDesde)
  if (s.ocultoDesde < finPlan && Date.now() - s.ocultoDesde >= UMBRAL_SALIDA_MS) {
    s.interrupciones += 1
    s.fueraMs += fuera
  }
  s.ocultoDesde = null
  guardar(CLAVE_ACTIVA, s)
  return s
}

export async function terminarSesion(cierre = 'manual') {
  const s = marcarVisible() || sesionActiva()
  if (!s) return null
  const finPlan = s.inicio + s.minutosPlaneados * 60000
  const fin = cierre === 'tiempo' ? finPlan : Math.min(Date.now(), finPlan)
  const transcurrido = Math.max(0, fin - s.inicio)
  const minutosActivos = Math.max(0, (transcurrido - s.fueraMs) / 60000)
  const resumen = {
    fin: new Date(fin).toISOString(),
    minutos_activos: Math.round(minutosActivos * 10) / 10,
    minutos_fuera: Math.round((s.fueraMs / 60000) * 10) / 10,
    interrupciones: s.interrupciones,
    completada: cierre === 'tiempo',
    cierre,
  }
  guardar(CLAVE_ACTIVA, null)
  await subir(aFila(s, resumen))
  return { ...s, ...resumen }
}

// Revisa la sesión activa al abrir la app: si ya terminó su tiempo, la cierra.
export async function revisarSesionAlAbrir() {
  const s = sesionActiva()
  if (!s) return null
  const finPlan = s.inicio + s.minutosPlaneados * 60000
  if (Date.now() < finPlan) return s
  // Más de 12 h sin volver: cierre anómalo (por ejemplo, el celular se apagó)
  const cierre = Date.now() - finPlan > 12 * 3600000 ? 'anomalo' : 'tiempo'
  return terminarSesion(cierre)
}

export const msRestantes = (s) => Math.max(0, s.inicio + s.minutosPlaneados * 60000 - Date.now())
