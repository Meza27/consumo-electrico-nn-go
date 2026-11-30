import React, { useState } from 'react'
import { useAuth } from './auth.jsx'
import { EventosProvider, useEventos } from './events.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Predict from './pages/Predict.jsx'
import Train from './pages/Train.jsx'
import Admin from './pages/Admin.jsx'

const PAGINAS = [
  { id: 'dashboard', texto: 'Demanda por distrito', Comp: Dashboard },
  { id: 'predict', texto: 'Simulador', Comp: Predict },
  { id: 'train', texto: 'Entrenamiento', Comp: Train },
  { id: 'admin', texto: 'Administración', Comp: Admin, soloAdmin: true },
]

function Estructura() {
  const { sesion, salir, esAdmin } = useAuth()
  const { conectado } = useEventos()
  const [pagina, setPagina] = useState('dashboard')
  const visibles = PAGINAS.filter((p) => !p.soloAdmin || esAdmin)
  const Actual = (visibles.find((p) => p.id === pagina) || visibles[0]).Comp

  return (
    <div className="layout">
      <aside className="menu">
        <h1>
          Demanda eléctrica <span>Puno</span>
        </h1>
        <nav>
          {visibles.map((p) => (
            <button key={p.id} className={p.id === pagina ? 'activo' : ''} onClick={() => setPagina(p.id)}>
              {p.texto}
            </button>
          ))}
        </nav>
        <div className="pie">
          <div className={conectado ? 'ws ok' : 'ws'}>{conectado ? 'En vivo (WebSocket)' : 'Sin conexión en vivo'}</div>
          <div className="usuario">
            {sesion.username} · {sesion.role === 'admin' ? 'administrador' : 'usuario'}
          </div>
          <button className="secundario" onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="contenido">
        <Actual />
      </main>
    </div>
  )
}

export default function App() {
  const { sesion } = useAuth()
  if (!sesion) return <Login />
  return (
    <EventosProvider key={sesion.token}>
      <Estructura />
    </EventosProvider>
  )
}
