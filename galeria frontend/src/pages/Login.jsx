import { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import api from '../services/api';
import logoEsfap from '../imgs/pre-logo-mua.png';
import '../styles/AuthPages.css';
import '../styles/Login.css';

const rutaPorRol = (nombre = '') => {
  const rol = nombre.toLocaleLowerCase('es');
  if (rol.includes('admin')) return '/admin';
  if (/docente|profesor/.test(rol)) return '/profesor';
  return '/alumno';
};

export default function Login() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setCargando(true);
    try {
      const { data } = await api.post('/usuarios/login', {
        correo_electronico: correo,
        password
      });
      login(data.token, data.usuario);
      navigate(rutaPorRol(data.usuario.rol?.nombre_rol), { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo conectar con el servidor. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="auth-logo-box"><img src={logoEsfap} alt="Logo ESFAP MUA" /></div>
        <h2 className="login-title">Iniciar Sesión</h2>
        <p className="login-subtitle">Galería Digital ESFAP MUA</p>
        {error && <div className="login-error" role="alert">{error}</div>}
        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label htmlFor="correo">Correo Electrónico</label>
            <input id="correo" type="email" required autoComplete="email"
              placeholder="tu.correo@esfap.edu.pe" value={correo}
              onChange={(event) => setCorreo(event.target.value)} className="form-control" />
          </div>
          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input id="password" type="password" required autoComplete="current-password"
              value={password} onChange={(event) => setPassword(event.target.value)} className="form-control" />
          </div>
          <button type="submit" disabled={cargando} className="login-btn">
            {cargando ? 'Ingresando…' : 'Ingresar al Sistema'}
          </button>
        </form>
        <div className="login-footer-link">
          ¿No tienes una cuenta? <Link to="/registro">Regístrate aquí</Link>
        </div>
        <div style={{ marginTop: '10px', textAlign: 'center' }}>
          <Link to="/" style={{ color: '#64748b', fontSize: '0.85rem', textDecoration: 'none' }}>← Volver a la Galería Pública</Link>
        </div>
      </div>
    </div>
  );
}
