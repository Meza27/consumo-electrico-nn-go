import React, { useState } from 'react'
import { useAuth } from '../auth.jsx'

export default function Login() {
  const { entrar } = useAuth()
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      await entrar(usuario.trim(), clave)
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="login">
      <form className="tarjeta login-caja" onSubmit={enviar}>
        <h1>Demanda eléctrica en Puno</h1>
        <p className="suave">
          Predicción del consumo mensual por distrito con una red neuronal entrenada en un clúster de nodos. Inicia sesión para continuar.
        </p>
        <label>
          Usuario
          <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoFocus autoComplete="username" required />
        </label>
        <label>
          Contraseña
          <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <div className="error">{error}</div>}
        <button disabled={cargando}>{cargando ? 'Entrando…' : 'Iniciar sesión'}</button>
      </form>
    </div>
  )
}
