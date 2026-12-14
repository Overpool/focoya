// Función serverless de Vercel: divide una tarea en pasos con IA.
// La clave ANTHROPIC_API_KEY vive solo en el servidor (Vercel → Settings → Environment Variables).
import { createClient } from '@supabase/supabase-js'

const SISTEMA = `Eres el asistente de estudio de FocoYa para estudiantes universitarios.
Tu única función es dividir una tarea académica en 3 a 7 pasos concretos y breves.
Cada paso debe poder hacerse en una sesión de 15 a 50 minutos.
No resuelvas la tarea ni escribas su contenido; solo organiza el trabajo.
Si el texto no es una tarea académica, devuelve pasos genéricos de organización.
Responde SOLO con JSON válido, sin texto adicional, con esta forma:
{"pasos":[{"titulo":"...","minutos":25}]}`

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' })

  const clave = process.env.ANTHROPIC_API_KEY
  if (!clave) return res.status(501).json({ error: 'IA no configurada' })

  // 1) Solo usuarios con sesión válida de Supabase
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const anon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
  if (!token || !url || !anon) return res.status(401).json({ error: 'No autorizado' })
  const supabase = createClient(url, anon, { auth: { persistSession: false } })
  const { data: usuario, error: errUsuario } = await supabase.auth.getUser(token)
  if (errUsuario || !usuario?.user) return res.status(401).json({ error: 'No autorizado' })

  // 2) Entrada limitada
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const tarea = String(body.tarea || '').slice(0, 500).trim()
  const curso = String(body.curso || '').slice(0, 80).trim()
  const idioma = body.idioma === 'en' ? 'inglés' : 'español'
  if (!tarea) return res.status(400).json({ error: 'Falta la tarea' })

  // 3) Llamada a la API de Claude
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': clave,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
        max_tokens: 600,
        system: SISTEMA,
        messages: [{
          role: 'user',
          content: `Idioma de respuesta: ${idioma}.\nCurso: ${curso || 'no indicado'}.\nTarea: ${tarea}`,
        }],
      }),
    })
    if (!r.ok) return res.status(502).json({ error: 'Error del servicio de IA' })
    const data = await r.json()
    const texto = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('')
    const json = JSON.parse(texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1))
    const pasos = (json.pasos || [])
      .slice(0, 7)
      .map((p) => ({ titulo: String(p.titulo || '').slice(0, 140), minutos: Math.min(Math.max(Number(p.minutos) || 25, 5), 90) }))
      .filter((p) => p.titulo)
    return res.status(200).json({ pasos })
  } catch {
    return res.status(502).json({ error: 'Respuesta no válida' })
  }
}
