import { useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';

const leerUsuario = () => {
  try {
    const usuarioGuardado = JSON.parse(localStorage.getItem('usuario') || 'null');
    if (usuarioGuardado && Object.hasOwn(usuarioGuardado, 'foto_perfil')) {
      delete usuarioGuardado.foto_perfil;
      localStorage.setItem('usuario', JSON.stringify(usuarioGuardado));
    }
    return usuarioGuardado;
  } catch (error) {
    console.error('No se pudo leer la sesión guardada:', error);
    localStorage.removeItem('usuario');
    localStorage.removeItem('token');
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(leerUsuario);

  const value = useMemo(() => ({
    usuario,
    login: (token, userData) => {
      localStorage.setItem('token', token);
      localStorage.setItem('usuario', JSON.stringify(userData));
      setUsuario(userData);
    },
    updateUsuario: (userData) => {
      localStorage.setItem('usuario', JSON.stringify(userData));
      setUsuario(userData);
    },
    logout: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      setUsuario(null);
    }
  }), [usuario]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
