import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';

export default function ProtectedRoute({ children, rolPermitido }) {
  const { usuario } = useContext(AuthContext);
  const nombreRol = usuario?.rol?.nombre_rol?.toLocaleLowerCase('es') || '';

  if (!usuario || !localStorage.getItem('token')) {
    return <Navigate to="/login" replace />;
  }

  const autorizado = rolPermitido === 'admin'
    ? nombreRol.includes('admin')
    : rolPermitido === 'docente'
      ? /docente|profesor/.test(nombreRol)
      : /estudiante|alumno/.test(nombreRol);
  if (rolPermitido && !autorizado) {
    return <Navigate to="/" replace />;
  }

  return children;
}