import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import api from '../services/api';
import { PanelObraCard, PanelObraModal } from '../components/PanelObra';
import PerfilUsuario from '../components/PerfilUsuario';
import '../styles/Panel.css';

export default function ProfesorDashboard() {
  const navigate = useNavigate();
  const { usuario, logout } = useContext(AuthContext);
  const [obras, setObras] = useState([]);
  const [observaciones, setObservaciones] = useState({});
  const [calificaciones, setCalificaciones] = useState({});
  const [seccion, setSeccion] = useState('pendientes');
  const [error, setError] = useState('');
  const [errorCalificacion, setErrorCalificacion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [ocupada, setOcupada] = useState(null);
  const [obraSeleccionada, setObraSeleccionada] = useState(null);

  const cargarObras = useCallback(async () => {
    try {
      const { data } = await api.get('/obras');
      setObras(data);
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudieron cargar las obras pendientes.');
    }
  }, []);

  useEffect(() => { Promise.resolve().then(cargarObras); }, [cargarObras]);

  const revisar = async (obra, estado_evaluacion) => {
    const nota = calificaciones[obra.id_obra];
    const calificacion = nota === undefined || nota === '' ? null : Number(nota);
    if (calificacion !== null && !Number.isFinite(calificacion)) {
      setErrorCalificacion('Ingresar una nota válida.');
      return;
    }
    if (calificacion > 20) {
      setErrorCalificacion('La nota máxima es 20.');
      return;
    }
    if (calificacion < 0) {
      setErrorCalificacion('La nota no puede ser menor que 0.');
      return;
    }
    if (estado_evaluacion === 'Aprobado' && (calificacion === null || calificacion < 11)) {
      setErrorCalificacion('La calificación mínima para aprobar obra es 11.');
      return;
    }
    setErrorCalificacion('');
    setError('');
    setMensaje('');
    setOcupada(obra.id_obra);
    try {
      const { data } = await api.put(`/obras/${obra.id_obra}/revision`, {
        estado_evaluacion,
        observaciones: observaciones[obra.id_obra] || '',
        calificacion
      });
      setMensaje(data.mensaje);
      await cargarObras();
      setSeccion('revisadas');
      setObraSeleccionada(null);
    } catch (requestError) {
      setErrorCalificacion(requestError.response?.data?.mensaje || 'No se pudo guardar la revisión.');
    } finally {
      setOcupada(null);
    }
  };

  const obrasPendientes = obras.filter((obra) => obra.estado_publicacion === 'Pendiente');
  const obrasRevisadas = obras.filter((obra) => obra.estado_publicacion !== 'Pendiente');
  const obrasVisibles = seccion === 'pendientes' ? obrasPendientes : obrasRevisadas;
  const salir = () => {
    if (!window.confirm('¿Estás seguro de que deseas cerrar sesión?')) return;
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar">
        <div className="panel-brand">PANEL DOCENTE<small>{usuario?.especialidad?.nombre || 'Sin especialidad'}</small></div>
        <button className={`panel-nav ${seccion === 'pendientes' ? 'active' : ''}`} onClick={() => setSeccion('pendientes')}>Por revisar ({obrasPendientes.length})</button>
        <button className={`panel-nav ${seccion === 'revisadas' ? 'active' : ''}`} onClick={() => setSeccion('revisadas')}>Revisadas ({obrasRevisadas.length})</button>
        <button className={`panel-nav ${seccion === 'perfil' ? 'active' : ''}`} onClick={() => setSeccion('perfil')}>Mi perfil</button>
      </aside>
      <main className="panel-main">
        <header className="panel-header">
          <h1>{seccion === 'pendientes' ? 'Obras por revisar' : seccion === 'revisadas' ? 'Obras revisadas' : 'Mi perfil'}</h1>
          <div className="panel-header-actions">
            <span>{usuario?.nombres} {usuario?.apellidos} · {usuario?.rol?.nombre_rol} · {usuario?.especialidad?.nombre || 'Sin especialidad'}</span>
            <button className="panel-logout" type="button" onClick={salir}>Cerrar sesión</button>
          </div>
        </header>
        <section className="panel-content">
          {error && <p className="panel-error" role="alert">{error}</p>}
          {mensaje && <p className="panel-message" role="status">{mensaje}</p>}
          {seccion === 'perfil' ? <PerfilUsuario /> : obrasVisibles.length === 0 ? <div className="panel-card">{seccion === 'pendientes' ? 'No hay obras pendientes de tu especialidad.' : 'Todavía no has revisado obras de tu especialidad.'}</div> : (
            <div className="panel-grid">
              {obrasVisibles.map((obra) => (
                <PanelObraCard
                  key={obra.id_obra}
                  obra={obra}
                  subtitulo={obra.estudiante?.especialidad?.nombre || 'Sin especialidad'}
                  onOpen={() => setObraSeleccionada(obra)}
                />
              ))}
            </div>
          )}
        </section>
      </main>
      <PanelObraModal obra={obraSeleccionada} onClose={() => {
        setObraSeleccionada(null);
        setErrorCalificacion('');
      }}>
        {obraSeleccionada && seccion === 'pendientes' && (
          <>
            <div className="panel-form panel-review-form">
              <label>Calificación (0 a 20; mínimo 11 para aprobar)<input type="number" min="0" max="20" step="0.01"
                value={calificaciones[obraSeleccionada.id_obra] ?? ''}
                aria-invalid={Boolean(errorCalificacion)}
                aria-describedby={errorCalificacion ? 'profesor-calificacion-error' : undefined}
                onChange={(event) => {
                  setCalificaciones({ ...calificaciones, [obraSeleccionada.id_obra]: event.target.value });
                  setErrorCalificacion('');
                }} /></label>
              {errorCalificacion && <p className="panel-error" id="profesor-calificacion-error" role="alert">{errorCalificacion}</p>}
              <label>Observaciones<textarea value={observaciones[obraSeleccionada.id_obra] || ''}
                onChange={(event) => setObservaciones({ ...observaciones, [obraSeleccionada.id_obra]: event.target.value })} /></label>
            </div>
            <div className="panel-actions">
              <button className="panel-button danger" disabled={ocupada === obraSeleccionada.id_obra} onClick={() => revisar(obraSeleccionada, 'Rechazado')}>Rechazar</button>
              <button className="panel-button" disabled={ocupada === obraSeleccionada.id_obra} onClick={() => revisar(obraSeleccionada, 'Aprobado')}>Aprobar y publicar</button>
            </div>
          </>
        )}
      </PanelObraModal>
    </div>
  );
}
