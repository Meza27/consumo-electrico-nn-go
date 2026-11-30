import React, { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useEventos } from '../events.jsx'
import { LineChart } from '../charts.jsx'

export default function Train() {
  const { esAdmin } = useAuth()
  const { progreso, curva, terminado, reiniciarEntrenamiento } = useEventos()
  const [p, setP] = useState({ epochs: 5, batch: 4096, lr: 0.003, hidden: '64,32', limit: 0 })
  const [error, setError] = useState('')
  const [lanzado, setLanzado] = useState(null)
  const [historial, setHistorial] = useState([])

  const cargarHistorial = () => api('/api/train?limit=10').then(setHistorial).catch(() => {})
  useEffect(() => {
    cargarHistorial()
  }, [])
  useEffect(() => {
    if (terminado) cargarHistorial()
  }, [terminado])

  const cambiar = (k) => (e) => setP({ ...p, [k]: e.target.value })

  const lanzar = async (e) => {
    e.preventDefault()
    setError('')
    reiniciarEntrenamiento()
    try {
      const hidden = p.hidden
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((x) => x > 0)
      const r = await api('/api/train', {
        method: 'POST',
        body: { epochs: Number(p.epochs), batch: Number(p.batch), lr: Number(p.lr), hidden, limit: Number(p.limit) },
      })
      setLanzado(r)
    } catch (err) {
      setLanzado(null)
      setError(err.message)
    }
  }

  const delTrabajo = lanzado && progreso && progreso.job_id === lanzado.job_id
  const resultado = terminado && lanzado && terminado.job_id === lanzado.job_id ? terminado : null
  const pct = delTrabajo ? Math.min(100, ((progreso.epoch - 1 + progreso.batch / Math.max(progreso.batches, 1)) / progreso.epochs) * 100) : 0
  const curvaJob = lanzado ? curva.filter((c) => c.job_id === lanzado.job_id) : []

  return (
    <>
      <h2>Entrenamiento distribuido</h2>
      <p className="suave">
        La API reparte cada lote entre los nodos ML por TCP y suma sus gradientes. Aquí se ve el avance en tiempo real.
      </p>

      {esAdmin ? (
        <form className="tarjeta formgrid" onSubmit={lanzar}>
          <label>
            Épocas
            <input type="number" min="1" max="100" value={p.epochs} onChange={cambiar('epochs')} />
          </label>
          <label>
            Tamaño de lote
            <input type="number" min="32" step="32" value={p.batch} onChange={cambiar('batch')} />
          </label>
          <label>
            Tasa de aprendizaje
            <input type="number" min="0.0001" max="1" step="0.0001" value={p.lr} onChange={cambiar('lr')} />
          </label>
          <label>
            Capas ocultas
            <input value={p.hidden} onChange={cambiar('hidden')} placeholder="64,32" />
          </label>
          <label>
            Filas (0 = todas)
            <input type="number" min="0" value={p.limit} onChange={cambiar('limit')} />
          </label>
          <button>Iniciar entrenamiento</button>
          {error && <div className="error ancho">{error}</div>}
        </form>
      ) : (
        <div className="aviso">Solo un administrador puede iniciar entrenamientos. Puedes ver el historial de abajo.</div>
      )}

      {lanzado && (
        <div className="tarjeta">
          <div className="fila">
            <b>{lanzado.job_id}</b>
            <span className="suave">{lanzado.nodes?.length} nodos</span>
          </div>
          <div className="barra">
            <div style={{ width: `${resultado ? 100 : pct}%` }} />
          </div>
          <div className="suave">
            {resultado
              ? 'Terminado'
              : delTrabajo
                ? `Época ${progreso.epoch} de ${progreso.epochs} · lote ${progreso.batch}/${progreso.batches} · pérdida ${progreso.loss.toFixed(4)} · ${progreso.alive_nodes} nodos activos · ${progreso.elapsed_sec.toFixed(1)} s`
                : 'Esperando el primer avance…'}
          </div>
          {curvaJob.length > 0 && <LineChart puntos={curvaJob.map((c) => ({ x: c.epoch, y: c.loss }))} titulo="Pérdida (MSE normalizado) por época" />}
          {resultado &&
            (resultado.error ? (
              <div className="error">{resultado.error}</div>
            ) : (
              <div className="metricas">
                <div>
                  <small>Tiempo total</small>
                  <b>{resultado.result.train_seconds.toFixed(1)} s</b>
                </div>
                <div>
                  <small>R² (log)</small>
                  <b>{resultado.result.test.log1p.r2.toFixed(3)}</b>
                </div>
                <div>
                  <small>MAE</small>
                  <b>{resultado.result.test.kwh.mae.toFixed(2)} kWh</b>
                </div>
                <div>
                  <small>Comunicación por paso</small>
                  <b>{resultado.result.avg_comm_ms.toFixed(2)} ms</b>
                </div>
              </div>
            ))}
        </div>
      )}

      <h3>Historial</h3>
      <div className="tarjeta tabla">
        <table>
          <thead>
            <tr>
              <th>Trabajo</th>
              <th>Estado</th>
              <th>Usuario</th>
              <th>Tiempo</th>
              <th>R² (log)</th>
            </tr>
          </thead>
          <tbody>
            {historial.length === 0 && (
              <tr>
                <td colSpan="5" className="suave">
                  Todavía no hay entrenamientos.
                </td>
              </tr>
            )}
            {historial.map((j) => (
              <tr key={j._id}>
                <td>{j._id}</td>
                <td>{j.status}</td>
                <td>{j.created_by}</td>
                <td>{j.result?.train_seconds != null ? `${Number(j.result.train_seconds).toFixed(1)} s` : '—'}</td>
                <td>{j.result?.test?.log1p?.r2 != null ? Number(j.result.test.log1p.r2).toFixed(3) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
