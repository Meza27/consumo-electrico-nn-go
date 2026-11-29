import React, { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Barras } from '../charts.jsx'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const fmt = (n, d = 0) => Number(n).toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d })

export default function Dashboard() {
  const [mes, setMes] = useState(7)
  const [top, setTop] = useState(10)
  const [datos, setDatos] = useState(null)
  const [modelo, setModelo] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    api('/api/model').then(setModelo).catch(() => {})
  }, [])

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError('')
    api(`/api/demand?mes=${mes}&top=${top}`)
      .then((d) => vigente && setDatos(d))
      .catch((e) => vigente && setError(e.message))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [mes, top])

  const lider = datos?.distritos?.[0]
  const porcentajeLider = lider && datos.total_mwh ? (lider.mwh / datos.total_mwh) * 100 : 0
  const m = modelo?.metrics?.test || modelo?.metrics

  return (
    <>
      <h2>Demanda eléctrica por distrito</h2>
      <p className="pregunta">
        ¿Cuánta energía consumirá cada zona de la región Puno en cada mes, para anticipar los picos de demanda y evitar sobrecargas en la red?
      </p>

      <div className="filtros">
        <label>
          Mes
          <select value={mes} onChange={(e) => setMes(Number(e.target.value))}>
            {MESES.map((n, i) => (
              <option key={n} value={i + 1}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Distritos a mostrar
          <select value={top} onChange={(e) => setTop(Number(e.target.value))}>
            {[5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        {datos && <span className="suave">{datos.cached ? 'desde la caché de Redis' : 'calculado ahora'} · {datos.latency_ms.toFixed(1)} ms</span>}
      </div>

      {error && <div className="error">{error}</div>}
      {cargando && !datos && <p className="suave">Cargando…</p>}

      {datos && (
        <>
          <div className="kpis">
            <div className="tarjeta kpi">
              <small>Demanda estimada de la región</small>
              <b>{fmt(datos.total_mwh)} MWh</b>
              <span className="suave">en {MESES[mes - 1]}</span>
            </div>
            <div className="tarjeta kpi">
              <small>Suministros considerados</small>
              <b>{fmt(datos.suministros)}</b>
              <span className="suave">clientes de Electro Puno</span>
            </div>
            {lider && (
              <div className="tarjeta kpi">
                <small>Distrito con mayor demanda</small>
                <b>{lider.distrito}</b>
                <span className="suave">
                  {fmt(lider.mwh)} MWh · {fmt(porcentajeLider, 0)} % del total
                </span>
              </div>
            )}
          </div>

          <div className="tarjeta">
            <h3>Los {datos.distritos.length} distritos con más demanda</h3>
            <Barras
              filas={datos.distritos.map((d) => ({ clave: d.ubigeo, etiqueta: `${d.distrito} (${d.provincia})`, valor: d.mwh }))}
              formato={(v) => `${fmt(v)} MWh`}
            />
          </div>

          <div className="tarjeta tabla">
            <table>
              <thead>
                <tr>
                  <th>Distrito</th>
                  <th>Provincia</th>
                  <th className="num">Suministros</th>
                  <th className="num">kWh por suministro</th>
                  <th className="num">Demanda (MWh)</th>
                </tr>
              </thead>
              <tbody>
                {datos.distritos.map((d) => (
                  <tr key={d.ubigeo}>
                    <td>{d.distrito}</td>
                    <td>{d.provincia}</td>
                    <td className="num">{fmt(d.suministros)}</td>
                    <td className="num">{fmt(d.kwh_promedio, 1)}</td>
                    <td className="num">{fmt(d.mwh, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {modelo && (
        <div className="tarjeta nota">
          <b>Sobre el modelo.</b> Red neuronal {modelo.sizes?.join(' → ')} con {fmt(modelo.params)} parámetros
          {m?.log1p?.r2 != null && <>; R² en escala logarítmica de {m.log1p.r2.toFixed(2)}</>}. Predice mejor la demanda agregada por
          distrito que el consumo de un cliente en particular, así que no debe usarse para decidir cortes o cobros individuales.
        </div>
      )}
    </>
  )
}
