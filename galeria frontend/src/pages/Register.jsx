import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import logoEsfap from '../imgs/pre-logo-mua.png';
import '../styles/Register.css';

const perfilInicial = {
  nombres: '',
  apellidos: '',
  correo_electronico: '',
  telefono: '',
  id_rol: '',
  id_especialidad: ''
};

export default function Register() {
  const [formData, setFormData] = useState(perfilInicial);
  const [roles, setRoles] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [paso, setPaso] = useState(1);
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/usuarios/roles-registro'), api.get('/especialidades')])
      .then(([rolesResponse, especialidadesResponse]) => {
        setRoles(rolesResponse.data.filter((rol) => /estudiante|alumno|docente|profesor/i.test(rol.nombre_rol)));
        setEspecialidades(especialidadesResponse.data);
      })
      .catch((requestError) => {
        const mensaje = requestError.code === 'ERR_NETWORK'
          ? 'No se pudo conectar con el backend. Inícialo con "npm run dev" desde la carpeta galeria backend y vuelve a cargar la página.'
          : requestError.response?.data?.mensaje || 'No se pudieron cargar roles y especialidades. Revisa el servidor.';
        setError(mensaje);
      });
  }, []);

  const rolSeleccionado = roles.find((rol) => String(rol.id_rol) === String(formData.id_rol));
  const requiereEspecialidad = /estudiante|alumno|docente|profesor/i.test(rolSeleccionado?.nombre_rol || '');
  const enviar = async (request) => {
    setError('');
    setMensaje('');
    setCargando(true);
    try {
      const { data } = await request();
      setMensaje(data.mensaje);
      return true;
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo completar la solicitud. Inténtalo nuevamente.');
      return false;
    } finally {
      setCargando(false);
    }
  };

  const iniciarRegistro = async (event) => {
    event.preventDefault();
    const ok = await enviar(() => api.post('/usuarios/registro', {
      ...formData,
      id_especialidad: requiereEspecialidad ? formData.id_especialidad : null
    }));
    if (ok) setPaso(2);
  };

  const verificarCodigo = async (event) => {
    event.preventDefault();
    const ok = await enviar(() => api.post('/usuarios/verificar-codigo', {
      correo_electronico: formData.correo_electronico,
      codigo
    }));
    if (ok) setPaso(3);
  };

  const completarRegistro = async (event) => {
    event.preventDefault();
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    const ok = await enviar(() => api.post('/usuarios/completar-registro', {
      correo_electronico: formData.correo_electronico,
      password
    }));
    if (ok) setPaso(4);
  };

  const reenviarCodigo = () => enviar(() => api.post('/usuarios/reenviar-codigo-verificacion', {
    correo_electronico: formData.correo_electronico
  }));

  return (
    <div className="register-container">
      <div className="register-card">
        <div className="auth-logo-box"><img src={logoEsfap} alt="Logo ESFAP MUA" /></div>
        <h2 className="register-title">Crear cuenta</h2>
        <p className="register-subtitle">Registro de usuario — Galería ESFAP MUA</p>
        <p className="register-audience-note">El registro está disponible únicamente para alumnos y profesores.</p>
        {error && <div className="register-error" role="alert">{error}</div>}
        {mensaje && <p role="status" style={{ color: '#166534' }}>{mensaje}</p>}

        {paso === 1 && (
          <form onSubmit={iniciarRegistro} className="register-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="nombres">Nombres</label>
                <input id="nombres" required maxLength="100" value={formData.nombres}
                  onChange={(event) => setFormData({ ...formData, nombres: event.target.value })} className="form-control" />
              </div>
              <div className="form-group">
                <label htmlFor="apellidos">Apellidos</label>
                <input id="apellidos" required maxLength="100" value={formData.apellidos}
                  onChange={(event) => setFormData({ ...formData, apellidos: event.target.value })} className="form-control" />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="correo">Correo electrónico</label>
              <input id="correo" type="email" required maxLength="150" autoComplete="email"
                value={formData.correo_electronico}
                onChange={(event) => setFormData({ ...formData, correo_electronico: event.target.value })} className="form-control" />
            </div>
            <div className="form-group">
              <label htmlFor="telefono">Teléfono / celular</label>
              <input id="telefono" type="tel" maxLength="20" value={formData.telefono}
                onChange={(event) => setFormData({ ...formData, telefono: event.target.value })} className="form-control" />
            </div>
            <div className="form-group">
              <label htmlFor="rol">Rol</label>
              <select id="rol" required value={formData.id_rol}
                onChange={(event) => setFormData({ ...formData, id_rol: event.target.value, id_especialidad: '' })} className="form-control">
                <option value="">Selecciona tu rol</option>
                {roles.map((rol) => <option key={rol.id_rol} value={rol.id_rol}>{rol.nombre_rol}</option>)}
              </select>
            </div>
            {requiereEspecialidad && (
              <div className="form-group">
                <label htmlFor="especialidad">Especialidad</label>
                <select id="especialidad" required value={formData.id_especialidad}
                  onChange={(event) => setFormData({ ...formData, id_especialidad: event.target.value })} className="form-control">
                  <option value="">Selecciona tu especialidad</option>
                  {especialidades.map((especialidad) => (
                    <option key={especialidad.id_especialidad} value={especialidad.id_especialidad}>{especialidad.nombre}</option>
                  ))}
                </select>
              </div>
            )}
            <button type="submit" disabled={cargando || !roles.length || !especialidades.length} className="register-btn">
              {cargando ? 'Enviando código…' : 'Continuar y verificar correo'}
            </button>
          </form>
        )}

        {paso === 2 && (
          <form onSubmit={verificarCodigo} className="register-form">
            <p>Ingresa el código de 6 dígitos que enviamos a <strong>{formData.correo_electronico}</strong>.</p>
            <div className="form-group">
              <label htmlFor="codigo">Código de verificación</label>
              <input id="codigo" required inputMode="numeric" pattern="[0-9]{6}" maxLength="6"
                autoComplete="one-time-code" value={codigo} onChange={(event) => setCodigo(event.target.value)} className="form-control" />
            </div>
            <button type="submit" disabled={cargando} className="register-btn">{cargando ? 'Verificando…' : 'Verificar correo'}</button>
            <button type="button" disabled={cargando} onClick={reenviarCodigo} className="login-btn">Reenviar código</button>
          </form>
        )}

        {paso === 3 && (
          <form onSubmit={completarRegistro} className="register-form">
            <div className="form-group">
              <label htmlFor="password">Crea una contraseña (mínimo 8 caracteres)</label>
              <input id="password" type="password" required minLength="8" autoComplete="new-password"
                value={password} onChange={(event) => setPassword(event.target.value)} className="form-control" />
            </div>
            <div className="form-group">
              <label htmlFor="confirmar">Confirma tu contraseña</label>
              <input id="confirmar" type="password" required minLength="8" autoComplete="new-password"
                value={confirmarPassword} onChange={(event) => setConfirmarPassword(event.target.value)} className="form-control" />
            </div>
            <button type="submit" disabled={cargando} className="register-btn">{cargando ? 'Guardando…' : 'Completar registro'}</button>
          </form>
        )}

        {paso === 4 && (
          <div>
            <p>Tu correo fue verificado y el registro terminó. Un administrador debe activar tu cuenta antes de que puedas iniciar sesión.</p>
            <Link className="register-btn" to="/login">Ir a iniciar sesión</Link>
          </div>
        )}
        {paso < 4 && <div className="register-footer-link">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></div>}
      </div>
    </div>
  );
}
