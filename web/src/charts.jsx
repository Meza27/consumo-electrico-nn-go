import React from 'react'

// Gráficos hechos con SVG y CSS, sin librerías externas.

// Barras horizontales: una por fila, con su valor al final.
export function Barras({ filas, formato = (v) => v.toFixed(0) }) {
  const max = Math.max(...filas.map((f) => f.valor), 1)
  return (
    <div className="barras">
      {filas.map((f) => (
        <div className="barra-fila" key={f.clave}>
          <div className="barra-nombre" title={f.etiqueta}>
            {f.etiqueta}
          </div>
          <div className="barra-pista">
            <div className="barra-relleno" style={{ width: `${(f.valor / max) * 100}%` }} />
          </div>
          <div className="barra-valor">{formato(f.valor)}</div>
        </div>
      ))}
    </div>
  )
}

// Línea simple (por ejemplo, la pérdida por época).
export function LineChart({ puntos, titulo }) {
  const W = 560
  const H = 180
  const m = { l: 48, r: 12, t: 12, b: 28 }
  const xs = puntos.map((p) => p.x)
  const ys = puntos.map((p) => p.y)
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  const y0 = Math.min(...ys)
  const y1 = Math.max(...ys)
  const sx = (x) => m.l + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (W - m.l - m.r)
  const sy = (y) => H - m.b - (y1 === y0 ? 0.5 : (y - y0) / (y1 - y0)) * (H - m.t - m.b)
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')
  return (
    <figure className="linea">
      {titulo && <figcaption>{titulo}</figcaption>}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={titulo}>
        <line x1={m.l} y1={H - m.b} x2={W - m.r} y2={H - m.b} className="eje" />
        <line x1={m.l} y1={m.t} x2={m.l} y2={H - m.b} className="eje" />
        <text x={m.l - 6} y={m.t + 4} textAnchor="end" className="txt">
          {y1.toFixed(3)}
        </text>
        <text x={m.l - 6} y={H - m.b} textAnchor="end" className="txt">
          {y0.toFixed(3)}
        </text>
        <path d={d} className="trazo" />
        {puntos.map((p) => (
          <g key={p.x}>
            <circle cx={sx(p.x)} cy={sy(p.y)} r="3.5" className="punto" />
            <text x={sx(p.x)} y={H - m.b + 16} textAnchor="middle" className="txt">
              {p.x}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  )
}
