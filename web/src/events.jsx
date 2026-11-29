import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { leerSesion } from './api.js'

// Una sola conexión WebSocket para toda la app. Guarda lo último que llegó para
// que cualquier pantalla lo muestre en tiempo real (entrenamiento, nodos, logs).
const Ctx = createContext(null)
export const useEventos = () => useContext(Ctx)

export function EventosProvider({ children }) {
  const [conectado, setConectado] = useState(false)
  const [progreso, setProgreso] = useState(null) // último train_progress
  const [curva, setCurva] = useState([]) // pérdida al final de cada época
  const [terminado, setTerminado] = useState(null) // último train_done
  const [nodos, setNodos] = useState(null)
  const [logs, setLogs] = useState([])
  const [ultimaPrediccion, setUltimaPrediccion] = useState(null)
  const ref = useRef(null)

  useEffect(() => {
    let cerrar = false
    let temporizador
    const abrir = () => {
      const s = leerSesion()
      if (!s?.token) return
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
      const ws = new WebSocket(`${proto}//${location.host}/ws?token=${encodeURIComponent(s.token)}`)
      ref.current = ws
      ws.onopen = () => setConectado(true)
      ws.onclose = () => {
        setConectado(false)
        if (!cerrar) temporizador = setTimeout(abrir, 3000)
      }
      ws.onmessage = (m) => {
        let e
        try {
          e = JSON.parse(m.data)
        } catch {
          return
        }
        const d = e.data
        if (e.type === 'train_progress') {
          setProgreso(d)
          if (d.epoch_done) setCurva((c) => [...c.filter((x) => x.job_id !== d.job_id || x.epoch !== d.epoch), { job_id: d.job_id, epoch: d.epoch, loss: d.loss, seg: d.epoch_seconds }])
        } else if (e.type === 'train_done') setTerminado(d)
        else if (e.type === 'cluster') setNodos(d)
        else if (e.type === 'log') setLogs((l) => [`${String(e.time).slice(0, 19).replace('T', ' ')} ${d}`, ...l].slice(0, 100))
        else if (e.type === 'prediction') setUltimaPrediccion(d)
      }
    }
    abrir()
    return () => {
      cerrar = true
      clearTimeout(temporizador)
      ref.current?.close()
    }
  }, [])

  const reiniciarEntrenamiento = () => {
    setProgreso(null)
    setCurva([])
    setTerminado(null)
  }

  return (
    <Ctx.Provider value={{ conectado, progreso, curva, terminado, nodos, logs, ultimaPrediccion, reiniciarEntrenamiento }}>
      {children}
    </Ctx.Provider>
  )
}
