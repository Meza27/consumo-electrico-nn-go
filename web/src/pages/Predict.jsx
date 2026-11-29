import React, { useEffect, useState } from 'react'
import { api } from '../api.js'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export default function Predict() {
  const [tarifas, setTarifas] = useState(['BT5B'])
  const [distritos, setDistritos] = useState([])
  const [f, setF] = useState({ tarifa: 'BT5B', ubigeo: '211101', mes: 7, antiguedad: 5 })
  const [res, setRes] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    api('/api/model').then((m) => m.tarifas?.length && setTarifas(m.tarifas)).catch(() => {})
    // La lista de distritos sale del endpoint de demanda (nombre + ubigeo).
    api('/api/demand?mes=1&top=500').then((d) => setDistritos(d.distritos || [])).catch(() => {})
  }, [])

  const cambiar = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      setRes(await api('/api/predict', { method: 'POST', body: { tarifa: f.tarifa, ubigeo: Number(f.ubigeo), mes: Number(f.mes), antiguedad: Number(f.antiguedad) } }))
    } catch (err) {
      setRes(null)
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  const nombre = distritos.find((d) => String(d.ubigeo) === String(f.ubigeo))

  return (
    <>
      <h2>Simulador de consumo</h2>
      <p className="suave">Estima cuántos kWh consumirá un suministro en un mes, según su tarifa, su distrito y su antigüedad.</p>
      <div className="dos">
        <form className="tarjeta" onSubmit={enviar}>
          <label>
            Tarifa
            <select value={f.tarifa} onChange={cambiar('tarifa')}>
              {tarifas.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Distrito
            <select value={f.ubigeo} onChange={cambiar('ubigeo')}>
              {distritos.length === 0 && <option value={f.ubigeo}>{f.ubigeo}</option>}
              {[...distritos]
                .sort((a, b) => a.distrito.localeCompare(b.distrito))
                .map((d) => (
                  <option key={d.ubigeo} value={d.ubigeo}>
                    {d.distrito} ({d.provincia})
                  </option>
                ))}
            </select>
          </label>
          <label>
            Mes
            <select value={f.mes} onChange={cambiar('mes')}>
              {MESES.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label>
            Antigüedad del cliente: {f.antiguedad} años
            <input type="range" min="0" max="50" step="1" value={f.antiguedad} onChange={cambiar('antiguedad')} />
          </label>
          {error && <div className="error">{error}</div>}
          <button disabled={cargando}>{cargando ? 'Calculando…' : 'Predecir consumo'}</button>
        </form>

        <div className="tarjeta resultado">
          {!res && <p className="suave">El resultado aparece aquí.</p>}
          {res && (
            <>
              <div className="suave">
                {nombre ? `${nombre.distrito}, ${nombre.provincia}` : f.ubigeo} · {MESES[res.input.mes - 1]}
              </div>
              <div className="grande">
                {res.kwh.toFixed(2)} <span>kWh al mes</span>
              </div>
              <ul className="datos">
                <li>
                  Origen: <b>{res.cached ? 'caché de Redis' : 'calculado por la red neuronal'}</b>
                </li>
                <li>
                  Tiempo de respuesta: <b>{res.latency_ms.toFixed(2)} ms</b> {res.latency_ms < 100 ? '(dentro del límite de 100 ms)' : '(supera los 100 ms)'}
                </li>
                <li>Modelo: {res.model_id}</li>
              </ul>
              {(!res.known_categories.tarifa || !res.known_categories.ubigeo) && (
                <div className="aviso">
                  {!res.known_categories.tarifa && 'La tarifa no estaba en los datos de entrenamiento. '}
                  {!res.known_categories.ubigeo && 'El distrito no estaba en los datos de entrenamiento. '}
                  La estimación es menos confiable.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}
