import { useContext, useState } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import api from '../services/api';

const datosIniciales = (usuario) => ({
  nombres: usuario?.nombres || '',
  apellidos: usuario?.apellidos || '',
  correo_electronico: usuario?.correo_electronico || '',
  telefono: usuario?.telefono || '',
  contrasena_actual: '',
  nueva_contrasena: ''
});

export default function PerfilUsuario({ editable = false }) {
  const { usuario, updateUsuario } = useContext(AuthContext);
  const [formulario, setFormulario] = useState(() => datosIniciales(usuario));
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const iniciarEdicion = () => {
    setFormulario(datosIniciales(usuario));
    setError('');
    setMensaje('');
    setEditando(true);
  };

  const cancelarEdicion = () => {
    setFormulario(datosIniciales(usuario));
    setError('');
    setEditando(false);
  };

  const actualizar = async (event) => {
    event.preventDefault();
    setError('');
    setMensaje('');
    setGuardando(true);
    try {
      const { data } = await api.put('/usuarios/perfil', formulario);
      updateUsuario(data.usuario);
      setFormulario(datosIniciales(data.usuario));
      setMensaje(data.mensaje);
      setEditando(false);
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo actualizar tu perfil.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="panel-card">
      <h2>Mis datos</h2>
      {editable && <p>Solo el administrador general puede modificar los datos de su cuenta. Confirma los cambios con tu contraseña actual.</p>}
      {error && <p className="panel-error" role="alert">{error}</p>}
      {mensaje && <p className="panel-message" role="status">{mensaje}</p>}
      <div className="panel-profile-details">
        <p><strong>Nombre:</strong> {usuario?.nombres} {usuario?.apellidos}</p>
        <p><strong>Correo:</strong> {usuario?.correo_electronico}</p>
        <p><strong>Teléfono:</strong> {usuario?.telefono || 'No registrado'}</p>
        <p><strong>Rol:</strong> {usuario?.rol?.nombre_rol || 'No asignado'}</p>
        <p><strong>Especialidad:</strong> {usuario?.especialidad?.nombre || 'No asignada'}</p>
      </div>
      {editable && !editando && <button className="panel-button" type="button" onClick={iniciarEdicion}>Editar datos</button>}
      {editable && editando && <form className="panel-form" onSubmit={actualizar}>
        <label>Nombres<input required maxLength="100" autoComplete="given-name" value={formulario.nombres}
          onChange={(event) => setFormulario({ ...formulario, nombres: event.target.value })} /></label>
        <label>Apellidos<input required maxLength="100" autoComplete="family-name" value={formulario.apellidos}
          onChange={(event) => setFormulario({ ...formulario, apellidos: event.target.value })} /></label>
        <label>Correo electrónico<input required type="email" maxLength="150" autoComplete="email" value={formulario.correo_electronico}
          onChange={(event) => setFormulario({ ...formulario, correo_electronico: event.target.value })} /></label>
        <label>Teléfono<input type="tel" maxLength="20" autoComplete="tel" value={formulario.telefono}
          onChange={(event) => setFormulario({ ...formulario, telefono: event.target.value })} /></label>
        <label>Contraseña actual<input required type="password" autoComplete="current-password" value={formulario.contrasena_actual}
          onChange={(event) => setFormulario({ ...formulario, contrasena_actual: event.target.value })} /></label>
        <label>Nueva contraseña (opcional, mínimo 12 caracteres)<input type="password" minLength="12" autoComplete="new-password" value={formulario.nueva_contrasena}
          onChange={(event) => setFormulario({ ...formulario, nueva_contrasena: event.target.value })} /></label>
        <div className="panel-actions">
          <button className="panel-button" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
          <button className="panel-button secondary" type="button" disabled={guardando} onClick={cancelarEdicion}>Cancelar</button>
        </div>
      </form>}
    </div>
  );
}
