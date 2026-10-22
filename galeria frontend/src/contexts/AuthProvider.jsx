import { useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';

const leerUsuario = () => {
  try {
    return JSON.parse(localStorage.getItem('usuario') || 'null');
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
    logout: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      setUsuario(null);
    }
  }), [usuario]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
