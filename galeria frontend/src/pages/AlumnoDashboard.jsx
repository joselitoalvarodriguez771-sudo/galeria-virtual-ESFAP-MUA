import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import api from '../services/api';
import { PanelObraCard, PanelObraModal } from '../components/PanelObra';
import '../styles/Panel.css';

const ultimoAnioValido = new Date().getFullYear();
const nuevoFormulario = () => ({
  título: '', descripción: '', técnica: '', dimensiones: '',
  anio_creacion: new Date().getFullYear(), materiales: '', soporte: '',
  instrumento: '', genero_musical: '', duracion: '', compositor: '',
  archivo: null, portada: null
});

export default function AlumnoDashboard() {
  const navigate = useNavigate();
  const { usuario, logout } = useContext(AuthContext);
  const [obras, setObras] = useState([]);
  const [form, setForm] = useState(nuevoFormulario);
  const [seccion, setSeccion] = useState('pendientes');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [obraSeleccionada, setObraSeleccionada] = useState(null);
  const [obraEnEdicion, setObraEnEdicion] = useState(null);
  const esMusica = /m[uú]sica/i.test(usuario?.especialidad?.nombre || '');
  const esPintura = /pintura/i.test(usuario?.especialidad?.nombre || '');
  const esEscultura = /escultura/i.test(usuario?.especialidad?.nombre || '');
  const etiquetaMedia = esMusica ? 'Audio o video de la obra' : 'Imagen de la obra';
  const aceptaMedia = esMusica ? 'audio/*,video/*' : 'image/*';

  const cargar = useCallback(async () => {
    try {
      const obrasResponse = await api.get('/obras');
      setObras(obrasResponse.data);
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudieron cargar tus obras.');
    }
  }, []);

  useEffect(() => { Promise.resolve().then(cargar); }, [cargar]);

  const obrasPendientes = obras.filter((obra) => obra.estado_publicacion === 'Pendiente');
  const obrasRevisadas = obras.filter((obra) => obra.estado_publicacion !== 'Pendiente');
  const obrasVisibles = seccion === 'pendientes' ? obrasPendientes : obrasRevisadas;
  const subir = async (event) => {
    event.preventDefault();
    setError('');
    setMensaje('');
    const archivos = [form.archivo, form.portada].filter(Boolean);
    if (archivos.some((archivo) => archivo.size > 100 * 1024 * 1024)) {
      setError('Cada archivo puede pesar como máximo 100 MB.');
      return;
    }
    if (!form.archivo || (esMusica && !form.portada)) {
      setError(esMusica
        ? 'Selecciona el audio o video y una imagen de portada.'
        : 'Selecciona la imagen de la obra.');
      return;
    }
    const datos = new FormData();
    datos.append('titulo', form.título);
    datos.append('descripcion', form.descripción);
    datos.append('tecnica', form.técnica);
    datos.append('dimensiones', form.dimensiones);
    datos.append('anio_creacion', form.anio_creacion);
    datos.append('detalles_especialidad', JSON.stringify({
      materiales: form.materiales,
      soporte: form.soporte,
      instrumento: form.instrumento,
      genero_musical: form.genero_musical,
      duracion: form.duracion,
      compositor: form.compositor
    }));
    datos.append('archivo', form.archivo);
    if (esMusica) datos.append('portada', form.portada);
    setCargando(true);
    try {
      const { data } = await api.post('/obras', datos);
      setMensaje(data.mensaje);
      setForm(nuevoFormulario());
      await cargar();
      setSeccion('pendientes');
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo subir la obra.');
    } finally {
      setCargando(false);
    }
  };

  const editarObra = (obra) => {
    setError('');
    setMensaje('');
    setObraEnEdicion(obra);
    setForm({
      título: obra.título || obra.titulo || '',
      descripción: obra.descripción || obra.descripcion || '',
      técnica: obra.técnica || '',
      dimensiones: obra.dimensiones || '',
      anio_creacion: obra.anio_creacion || '',
      materiales: obra.detalles_especialidad?.materiales || '',
      soporte: obra.detalles_especialidad?.soporte || '',
      instrumento: obra.detalles_especialidad?.instrumento || '',
      genero_musical: obra.detalles_especialidad?.genero_musical || '',
      duracion: obra.detalles_especialidad?.duracion || '',
      compositor: obra.detalles_especialidad?.compositor || '',
      archivo: null,
      portada: null
    });
    setSeccion('editar');
  };

  const reenviar = async (event) => {
    event.preventDefault();
    if (!obraEnEdicion) return;
    setError('');
    setMensaje('');
    if ([form.archivo, form.portada].filter(Boolean).some((archivo) => archivo.size > 100 * 1024 * 1024)) {
      setError('Cada archivo puede pesar como máximo 100 MB.');
      return;
    }
    const datos = new FormData();
    datos.append('titulo', form.título);
    datos.append('descripcion', form.descripción);
    datos.append('tecnica', form.técnica);
    datos.append('dimensiones', form.dimensiones);
    datos.append('anio_creacion', form.anio_creacion);
    datos.append('detalles_especialidad', JSON.stringify({
      materiales: form.materiales,
      soporte: form.soporte,
      instrumento: form.instrumento,
      genero_musical: form.genero_musical,
      duracion: form.duracion,
      compositor: form.compositor
    }));
    if (form.archivo) datos.append('archivo', form.archivo);
    if (form.portada) datos.append('portada', form.portada);
    setCargando(true);
    try {
      const ruta = obraEnEdicion.estado_publicacion === 'Rechazado'
        ? `/obras/${obraEnEdicion.id_obra}/reenviar`
        : `/obras/${obraEnEdicion.id_obra}/editar`;
      const { data } = await api.put(ruta, datos);
      setMensaje(data.mensaje);
      setObraEnEdicion(null);
      setForm(nuevoFormulario());
      await cargar();
      setSeccion('pendientes');
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo reenviar la obra.');
    } finally {
      setCargando(false);
    }
  };

  const eliminarObra = async (obra) => {
    if (!window.confirm(`¿Eliminar "${obra.título || obra.titulo || 'esta obra'}"? Esta acción no se puede deshacer.`)) return;
    setError('');
    setMensaje('');
    setCargando(true);
    try {
      const { data } = await api.delete(`/obras/${obra.id_obra}`);
      setMensaje(data.mensaje);
      setObraSeleccionada(null);
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo eliminar la obra.');
    } finally {
      setCargando(false);
    }
  };

  const salir = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar">
        <div className="panel-brand">PANEL ESTUDIANTE<small>{usuario?.especialidad?.nombre || 'Sin especialidad'}</small></div>
        <button className={`panel-nav ${seccion === 'pendientes' ? 'active' : ''}`} onClick={() => setSeccion('pendientes')}>Pendientes ({obrasPendientes.length})</button>
        <button className={`panel-nav ${seccion === 'revisadas' ? 'active' : ''}`} onClick={() => setSeccion('revisadas')}>Revisadas ({obrasRevisadas.length})</button>
        <button className={`panel-nav ${seccion === 'subir' ? 'active' : ''}`} onClick={() => setSeccion('subir')}>Subir nueva obra</button>
        <button className={`panel-nav ${seccion === 'perfil' ? 'active' : ''}`} onClick={() => setSeccion('perfil')}>Mi perfil</button>
        <button className="panel-logout" onClick={salir}>Cerrar sesión</button>
      </aside>
      <main className="panel-main">
        <header className="panel-header">
          <h1>{seccion === 'editar' ? obraEnEdicion?.estado_publicacion === 'Rechazado' ? 'Corregir obra observada' : 'Editar obra pendiente' : seccion === 'subir' ? 'Enviar obra para revisión' : seccion === 'perfil' ? 'Mi perfil' : seccion === 'revisadas' ? 'Obras revisadas' : 'Obras pendientes'}</h1>
          <span>{usuario?.nombres} {usuario?.apellidos}</span>
        </header>
        <section className="panel-content">
          {error && <p className="panel-error" role="alert">{error}</p>}
          {mensaje && <p className="panel-message" role="status">{mensaje}</p>}
          {seccion === 'perfil' && (
            <div className="panel-card">
              <p><strong>Nombre:</strong> {usuario?.nombres} {usuario?.apellidos}</p>
              <p><strong>Correo:</strong> {usuario?.correo_electronico}</p>
              <p><strong>Teléfono:</strong> {usuario?.telefono || 'No registrado'}</p>
              <p><strong>Rol:</strong> {usuario?.rol?.nombre_rol}</p>
              <p><strong>Especialidad:</strong> {usuario?.especialidad?.nombre || 'No asignada'}</p>
            </div>
          )}
          {(seccion === 'subir' || seccion === 'editar') && (
            <div className="panel-card">
              <p>{seccion === 'editar'
                ? 'Actualiza los datos señalados por el docente y envía nuevamente la obra para su revisión.'
                : 'Al enviar la obra quedará pendiente de revisión por un docente de tu especialidad.'}</p>
              <p className="panel-form-guidance">
                Completa título, descripción y año de creación. Los campos señalados con * son obligatorios para tu especialidad.
              </p>
              {seccion === 'editar' && obraEnEdicion?.revisiones?.filter((revision) => revision.observaciones).map((revision) => (
                <p className="panel-error" key={revision.id_revision}>
                  <strong>Observación del docente:</strong> {revision.observaciones}
                </p>
              ))}
              <form className="panel-form" onSubmit={seccion === 'editar' ? reenviar : subir}>
                {seccion === 'editar' && obraEnEdicion?.estado_publicacion === 'Pendiente' && (
                  <p>Los cambios se guardarán y la obra seguirá pendiente de revisión.</p>
                )}
                <label>Título<input required maxLength="150" value={form.título} onChange={(event) => setForm({ ...form, título: event.target.value })} /></label>
                <label>Descripción *<textarea required maxLength="5000" value={form.descripción} onChange={(event) => setForm({ ...form, descripción: event.target.value })} /></label>
                {!esMusica && <label>Técnica *<input required maxLength="100" placeholder="Ej.: óleo, acuarela, modelado..." value={form.técnica} onChange={(event) => setForm({ ...form, técnica: event.target.value })} /></label>}
                {(esPintura || esEscultura) && <label>Dimensiones *<input required maxLength="50" placeholder="Ej.: 40 x 60 cm" value={form.dimensiones} onChange={(event) => setForm({ ...form, dimensiones: event.target.value })} /></label>}
                {!esMusica && <label>Materiales *<input required maxLength="150" placeholder="Ej.: óleo, lienzo, arcilla, madera..." value={form.materiales} onChange={(event) => setForm({ ...form, materiales: event.target.value })} /></label>}
                {esPintura && <label>Soporte<input maxLength="100" placeholder="Ej.: lienzo, papel, mural..." value={form.soporte} onChange={(event) => setForm({ ...form, soporte: event.target.value })} /></label>}
                {esMusica && (
                  <>
                    <label>Instrumento o voz *<input required maxLength="120" placeholder="Ej.: guitarra, piano, voz..." value={form.instrumento} onChange={(event) => setForm({ ...form, instrumento: event.target.value })} /></label>
                    <label>Género o formato musical *<input required maxLength="120" placeholder="Ej.: huayno, clásico, composición propia..." value={form.genero_musical} onChange={(event) => setForm({ ...form, genero_musical: event.target.value })} /></label>
                    <label>Duración *<input required maxLength="30" placeholder="Ej.: 3:45" value={form.duracion} onChange={(event) => setForm({ ...form, duracion: event.target.value })} /></label>
                    <label>Compositor o autor de la pieza<input maxLength="150" value={form.compositor} onChange={(event) => setForm({ ...form, compositor: event.target.value })} /></label>
                  </>
                )}
                <label>Año de creación *<input required type="number" min="1" max={ultimoAnioValido} value={form.anio_creacion} onChange={(event) => setForm({ ...form, anio_creacion: event.target.value })} /></label>
                <p><strong>Especialidad:</strong> {usuario?.especialidad?.nombre || 'La especialidad de tu cuenta'}</p>
                <label>{etiquetaMedia} * (máximo 100 MB){seccion === 'editar' && ' · opcional si conservas el archivo actual'}<input
                  type="file" accept={aceptaMedia} required={seccion === 'subir'}
                  onChange={(event) => setForm({ ...form, archivo: event.target.files?.[0] || null })} /></label>
                {esMusica && <label>Portada de la obra * (imagen, máximo 100 MB){seccion === 'editar' && ' · opcional si conservas la portada actual'}<input
                  type="file" accept="image/*" required={seccion === 'subir'}
                  onChange={(event) => setForm({ ...form, portada: event.target.files?.[0] || null })} /></label>}
                <div className="panel-actions">
                  <button className="panel-button" disabled={cargando}>{cargando ? 'Guardando…' : seccion === 'editar'
                    ? obraEnEdicion?.estado_publicacion === 'Rechazado' ? 'Guardar y reenviar' : 'Guardar cambios'
                    : 'Enviar al docente'}</button>
                  {seccion === 'editar' && <button className="panel-button secondary" type="button" onClick={() => { setObraEnEdicion(null); setForm(nuevoFormulario()); setSeccion('revisadas'); }}>Cancelar</button>}
                </div>
              </form>
            </div>
          )}
          {(seccion === 'pendientes' || seccion === 'revisadas') && (obrasVisibles.length ? (
            <div className="panel-grid">
              {obrasVisibles.map((obra) => (
                <PanelObraCard
                  key={obra.id_obra}
                  obra={obra}
                  subtitulo={`${obra.estado_publicacion} · ${obra.estudiante?.especialidad?.nombre || 'Sin especialidad'}`}
                  onOpen={() => setObraSeleccionada(obra)}
                >
                  {seccion === 'revisadas' && obra.estado_publicacion === 'Rechazado' && obra.revisiones?.filter((revision) => revision.observaciones).map((revision) => (
                    <p className="panel-error" key={revision.id_revision}>
                      <strong>Observación del docente:</strong> {revision.observaciones}
                    </p>
                  ))}
                  {seccion === 'revisadas' && obra.estado_publicacion === 'Rechazado' && (
                    <div className="panel-actions">
                      <button className="panel-button" type="button" onClick={() => editarObra(obra)}>Corregir y reenviar</button>
                      <button className="panel-button danger" type="button" disabled={cargando} onClick={() => eliminarObra(obra)}>Eliminar obra</button>
                    </div>
                  )}
                  {seccion === 'pendientes' && (
                    <div className="panel-actions">
                      <button className="panel-button" type="button" onClick={() => editarObra(obra)}>Editar obra</button>
                      <button className="panel-button danger" type="button" disabled={cargando} onClick={() => eliminarObra(obra)}>Eliminar obra</button>
                    </div>
                  )}
                </PanelObraCard>
              ))}
            </div>
          ) : <div className="panel-card">{seccion === 'pendientes' ? 'No tienes obras pendientes de revisión.' : 'Todavía no tienes obras revisadas.'}</div>)}
        </section>
      </main>
      <PanelObraModal obra={obraSeleccionada} onClose={() => setObraSeleccionada(null)} />
    </div>
  );
}
