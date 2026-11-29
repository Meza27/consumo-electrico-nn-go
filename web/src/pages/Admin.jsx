import React, { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useEventos } from '../events.jsx'

const fmt = (n, d = 1) => Number(n).toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d })

export default function Admin() {
  const { nodos: nodosVivo, logs: logsVivo, conectado } = useEventos()
  const [nodos, setNodos] = useState([])
  const [metricas, setMetricas] = useState(null)
  const [logs, setLogs] = useState([])
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  const cargarNodos = (refrescar) =>
    api(`/api/cluster/nodes${refrescar ? '?refresh=1' : ''}`)
      .then(setNodos)
      .catch((e) => setError(e.message))
  const cargarMetricas = () =>
    api('/api/metrics')
      .then(setMetricas)
      .catch((e) => setError(e.message))

  useEffect(() => {
    cargarNodos(false)
    cargarMetricas()
    api('/api/cluster/logs?limit=50').then(setLogs).catch(() => {})
    api('/api/predictions/stats').then(setStats).catch(() => {})
    const t = setInterval(() => {
      cargarMetricas()
      api('/api/predictions/stats').then(setStats).catch(() => {})
    }, 5000)
    return () => clearInterval(t)
  }, [])

  // El servidor publica el estado de los nodos cada 10 s por WebSocket.
  useEffect(() => {
    if (nodosVivo) setNodos(nodosVivo)
  }, [nodosVivo])

  const vivos = nodos.filter((n) => n.alive).length
  const lat = metricas?.latency_ms
  const registros = [...logsVivo, ...logs.filter((l) => !logsVivo.some((v) => v.endsWith(l.slice(20))))].slice(0, 60)

  return (
    <>
      <h2>Administración del clúster</h2>
      {error && <div className="error">{error}</div>}

      <div className="kpis">
        <div className="tarjeta kpi">
          <small>Nodos ML activos</small>
          <b>
            {vivos} de {nodos.length}
          </b>
          <span className={vivos === nodos.length && nodos.length > 0 ? 'ok-texto' : 'mal-texto'}>
            {vivos === nodos.length && nodos.length > 0 ? 'todos responden' : 'revisar nodos caídos'}
          </span>
        </div>
        <div className="tarjeta kpi">
          <small>Latencia de la API (p50 / p99)</small>
          <b>{lat ? `${fmt(lat.p50, 2)} / ${fmt(lat.p99, 2)} ms` : '—'}</b>
          <span className="suave">{metricas ? `${fmt(metricas.requests, 0)} peticiones` : ''}</span>
        </div>
        <div className="tarjeta kpi">
          <small>Predicciones guardadas</small>
          <b>{stats?.total != null ? fmt(stats.total, 0) : '—'}</b>
          <span className="suave">{stats?.total ? `${fmt((stats.cached / stats.total) * 100, 0)} % salió de la caché` : ''}</span>
        </div>
      </div>

      <div className="fila">
        <h3>Nodos ML</h3>
        <button className="secundario" onClick={() => cargarNodos(true)}>
          Consultar ahora
        </button>
      </div>
      <div className="tarjeta tabla">
        <table>
          <thead>
            <tr>
              <th>Nodo</th>
              <th>Estado</th>
              <th className="num">Núcleos</th>
              <th className="num">Goroutines</th>
              <th className="num">Filas del shard</th>
              <th className="num">Pasos</th>
              <th className="num">Ping (ms)</th>
              <th className="num">Cómputo por paso (ms)</th>
            </tr>
          </thead>
          <tbody>
            {nodos.map((n) => (
              <tr key={n.addr}>
                <td>
                  {n.id || n.addr}
                  <div className="suave">{n.addr}</div>
                </td>
                <td>
                  <span className={n.alive ? 'chip ok' : 'chip mal'}>{n.alive ? 'activo' : 'caído'}</span>
                  {n.last_error && <div className="suave">{n.last_error}</div>}
                </td>
                <td className="num">{n.cores || '—'}</td>
                <td className="num">{n.workers || '—'}</td>
                <td className="num">{n.shard_rows ? fmt(n.shard_rows, 0) : '—'}</td>
                <td className="num">{fmt(n.steps || 0, 0)}</td>
                <td className="num">{n.ping_ms ? fmt(n.ping_ms, 2) : '—'}</td>
                <td className="num">{n.avg_compute_ms ? fmt(n.avg_compute_ms, 2) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {metricas && (
        <>
          <h3>Servidor de la API</h3>
          <div className="tarjeta rejilla">
            <div>
              <small>p50</small>
              <b>{fmt(lat.p50, 2)} ms</b>
            </div>
            <div>
              <small>p95</small>
              <b>{fmt(lat.p95, 2)} ms</b>
            </div>
            <div>
              <small>p99</small>
              <b>{fmt(lat.p99, 2)} ms</b>
            </div>
            <div>
              <small>Máximo</small>
              <b>{fmt(lat.max, 2)} ms</b>
            </div>
            <div>
              <small>Núcleos de CPU</small>
              <b>{metricas.process.cpus}</b>
            </div>
            <div>
              <small>Goroutines</small>
              <b>{metricas.process.goroutines}</b>
            </div>
            <div>
              <small>Memoria en uso</small>
              <b>{fmt(metricas.process.heap_mb, 1)} MB</b>
            </div>
            <div>
              <small>Clientes en vivo</small>
              <b>{metricas.ws_clients}</b>
            </div>
            <div>
              <small>Entrenando</small>
              <b>{metricas.training ? 'sí' : 'no'}</b>
            </div>
            <div>
              <small>En marcha desde hace</small>
              <b>{fmt(metricas.uptime_sec / 60, 0)} min</b>
            </div>
          </div>
        </>
      )}

      <div className="fila">
        <h3>Registro de eventos</h3>
        <span className="suave">{conectado ? 'se actualiza en vivo' : 'sin conexión en vivo'}</span>
      </div>
      <pre className="tarjeta registro">{registros.length ? registros.join('\n') : 'Sin eventos todavía.'}</pre>
    </>
  )
}
