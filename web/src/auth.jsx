import React, { createContext, useContext, useEffect, useState } from 'react'
import { borrarSesion, guardarSesion, leerSesion, login as apiLogin, onSesionExpirada } from './api.js'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesion())

  const salir = () => {
    borrarSesion()
    setSesion(null)
  }
  useEffect(() => onSesionExpirada(salir), [])

  const entrar = async (username, password) => {
    const r = await apiLogin(username, password)
    const s = { token: r.token, role: r.role, username, hasta: Date.now() + r.expires_in * 1000 }
    guardarSesion(s)
    setSesion(s)
  }

  return <Ctx.Provider value={{ sesion, entrar, salir, esAdmin: sesion?.role === 'admin' }}>{children}</Ctx.Provider>
}
