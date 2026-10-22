import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import api, { getUsuarios, getUsuariosPendientes, updateEstadoUsuario } from '../services/api';
import { PanelObraCard, PanelObraModal } from '../components/PanelObra';
import '../styles/Panel.css';

const ultimoAnioValido = new Date().getFullYear();
const permisosDisponibles = [
  { id: 'usuarios.consultar', label: 'Consultar usuarios' },
  { id: 'usuarios.activar', label: 'Activar o desactivar usuarios' },
  { id: 'usuarios.crear_ayudantes', label: 'Crear ayudantes' },
  { id: 'obras.consultar', label: 'Consultar obras' },
  { id: 'obras.subir', label: 'Subir obras' },
  { id: 'obras.editar', label: 'Editar obras' },
  { id: 'obras.eliminar', label: 'Eliminar obras' },
  { id: 'obras.publicar', label: 'Publicar o rechazar obras' },
  { id: 'exposiciones.administrar', label: 'Administrar exposiciones' }
];
const nuevoFormulario = () => ({
  título: '', descripción: '', técnica: '', dimensiones: '',
  anio_creacion: new Date().getFullYear(), id_categoria: '', archivo: null, portada: null,
  detalles_especialidad: {}
});
const nuevoAyudante = () => ({
  nombres: '', apellidos: '', correo_electronico: '', password: '', permisos: []
});
const nuevoFormularioExposicion = () => {
  const ahora = new Date();
  const fecha = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  return {
    titulo_exposicion: '',
    descripción: '',
    fecha_inicio: fecha,
    fecha_fin: fecha,
    ids_obras: []
  };
};
const esAdministradorGeneral = (persona) => (
  persona?.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin') &&
  persona.permisos == null
);
const tienePermiso = (persona, permiso) => (
  esAdministradorGeneral(persona) ||
  (Array.isArray(persona?.permisos) && persona.permisos.includes(permiso))
);

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { usuario, logout } = useContext(AuthContext);
  const [seccion, setSeccion] = useState('resumen');
  const [usuarios, setUsuarios] = useState([]);
  const [pendientes, setPendientes] = useState([]);
  const [obras, setObras] = useState([]);
  const [obrasPublicadas, setObrasPublicadas] = useState([]);
  const [filtrosObras, setFiltrosObras] = useState({
    busqueda: '',
    anio: '',
    estudiante: '',
    especialidad: '',
    estado: '',
    orden: 'gestion'
  });
  const [exposiciones, setExposiciones] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(nuevoFormulario);
  const [formExposicion, setFormExposicion] = useState(nuevoFormularioExposicion);
  const [exposicionEnEdicion, setExposicionEnEdicion] = useState(null);
  const [nuevoAdmin, setNuevoAdmin] = useState({ nombres: '', apellidos: '', correo_electronico: '', password: '' });
  const [ayudante, setAyudante] = useState(nuevoAyudante);
  const [cargando, setCargando] = useState(false);
  const [creandoAdmin, setCreandoAdmin] = useState(false);
  const [creandoAyudante, setCreandoAyudante] = useState(false);
  const [ocupada, setOcupada] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [obraSeleccionada, setObraSeleccionada] = useState(null);
  const [obraEnEdicion, setObraEnEdicion] = useState(null);
  const [observacionAdmin, setObservacionAdmin] = useState('');
  const [calificacionAdmin, setCalificacionAdmin] = useState('');
  const [errorCalificacionAdmin, setErrorCalificacionAdmin] = useState('');
  const adminGeneral = esAdministradorGeneral(usuario);
  const puedeConsultarUsuarios = tienePermiso(usuario, 'usuarios.consultar');
  const puedeActivarUsuarios = tienePermiso(usuario, 'usuarios.activar');
  const puedeCrearAyudantes = tienePermiso(usuario, 'usuarios.crear_ayudantes');
  const permisosObras = ['obras.consultar', 'obras.subir', 'obras.editar', 'obras.eliminar', 'obras.publicar'];
  const puedeConsultarObras = permisosObras.some((permiso) => tienePermiso(usuario, permiso));
  const puedeSubirObras = tienePermiso(usuario, 'obras.subir');
  const puedeEditarObras = tienePermiso(usuario, 'obras.editar');
  const puedeEliminarObras = tienePermiso(usuario, 'obras.eliminar');
  const puedePublicarObras = tienePermiso(usuario, 'obras.publicar');
  const puedeAdministrarExposiciones = tienePermiso(usuario, 'exposiciones.administrar');

  const cargar = useCallback(async () => {
    try {
      const [usuariosResponse, pendientesResponse, obrasResponse, categoriasResponse, exposicionesResponse, obrasPublicadasResponse] = await Promise.all([
        puedeConsultarUsuarios || puedeActivarUsuarios ? getUsuarios() : Promise.resolve({ data: [] }),
        puedeActivarUsuarios ? getUsuariosPendientes() : Promise.resolve({ data: [] }),
        puedeConsultarObras ? api.get('/obras') : Promise.resolve({ data: [] }),
        puedeSubirObras ? api.get('/obras/categorias') : Promise.resolve({ data: [] }),
        puedeAdministrarExposiciones ? api.get('/exposiciones') : Promise.resolve({ data: [] }),
        puedeAdministrarExposiciones ? api.get('/obras/publicas') : Promise.resolve({ data: [] })
      ]);
      setUsuarios(usuariosResponse.data);
      setPendientes(pendientesResponse.data);
      setObras(obrasResponse.data);
      setCategorias(categoriasResponse.data);
      setExposiciones(exposicionesResponse.data);
      setObrasPublicadas(obrasPublicadasResponse.data);
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudieron cargar los datos de administración.');
    }
  }, [puedeConsultarUsuarios, puedeActivarUsuarios, puedeConsultarObras, puedeSubirObras, puedeAdministrarExposiciones]);

  useEffect(() => { Promise.resolve().then(cargar); }, [cargar]);

  const opcionesAnioObras = useMemo(() => [...new Set(
    obras.map((obra) => obra.anio_creacion).filter((anio) => Number.isInteger(Number(anio)) && Number(anio) > 0).map(Number)
  )].sort((a, b) => b - a), [obras]);
  const opcionesEstudianteObras = useMemo(() => {
    const estudiantes = new Map();
    obras.forEach((obra) => {
      if (obra.estudiante) {
        estudiantes.set(String(obra.estudiante.id_usuario), {
          id: String(obra.estudiante.id_usuario),
          nombre: `${obra.estudiante.apellidos || ''}, ${obra.estudiante.nombres || ''}`.trim().replace(/^, |, $/g, '')
        });
      }
    });
    return [...estudiantes.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  }, [obras]);
  const opcionesEspecialidadObras = useMemo(() => {
    const especialidades = new Map();
    obras.forEach((obra) => {
      const especialidad = obra.estudiante?.especialidad;
      if (especialidad) {
        especialidades.set(String(especialidad.id_especialidad), {
          id: String(especialidad.id_especialidad),
          nombre: especialidad.nombre
        });
      }
    });
    return [...especialidades.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  }, [obras]);
  const obrasFiltradas = useMemo(() => {
    const prioridadEstado = { Pendiente: 0, Rechazado: 1, Publicado: 2 };
    const normalizarTexto = (valor) => String(valor || '').toLocaleLowerCase('es');
    const resultado = obras.filter((obra) => {
      const nombreEstudiante = `${obra.estudiante?.nombres || ''} ${obra.estudiante?.apellidos || ''}`;
      const coincideBusqueda = !filtrosObras.busqueda ||
        normalizarTexto(`${obra.título || obra.titulo} ${nombreEstudiante}`).includes(normalizarTexto(filtrosObras.busqueda));
      const coincideAnio = !filtrosObras.anio ||
        (filtrosObras.anio === 'sin-anio' ? !obra.anio_creacion : Number(obra.anio_creacion) === Number(filtrosObras.anio));
      const coincideEstudiante = !filtrosObras.estudiante ||
        String(obra.id_estudiante) === filtrosObras.estudiante;
      const coincideEspecialidad = !filtrosObras.especialidad ||
        (filtrosObras.especialidad === 'sin-especialidad'
          ? !obra.estudiante?.id_especialidad
          : String(obra.estudiante?.id_especialidad) === filtrosObras.especialidad);
      const coincideEstado = !filtrosObras.estado || obra.estado_publicacion === filtrosObras.estado;
      return coincideBusqueda && coincideAnio && coincideEstudiante && coincideEspecialidad && coincideEstado;
    });

    return resultado.sort((a, b) => {
      if (filtrosObras.orden === 'gestion') {
        const diferenciaEstado = (prioridadEstado[a.estado_publicacion] ?? 3) - (prioridadEstado[b.estado_publicacion] ?? 3);
        if (diferenciaEstado) return diferenciaEstado;
      }
      if (filtrosObras.orden === 'anio-desc' || filtrosObras.orden === 'anio-asc') {
        const direccion = filtrosObras.orden === 'anio-desc' ? -1 : 1;
        const diferenciaAnio = (Number(a.anio_creacion) || 0) - (Number(b.anio_creacion) || 0);
        if (diferenciaAnio) return diferenciaAnio * direccion;
      }
      if (filtrosObras.orden === 'titulo') {
        return String(a.título || a.titulo || '').localeCompare(
          String(b.título || b.titulo || ''), 'es', { sensitivity: 'base' }
        );
      }
      const fechaA = new Date(a.fecha_subida || 0).getTime();
      const fechaB = new Date(b.fecha_subida || 0).getTime();
      return filtrosObras.orden === 'antiguas' ? fechaA - fechaB : fechaB - fechaA;
    });
  }, [obras, filtrosObras]);

  const cambiarEstado = async (id, estado) => {
    setError('');
    setMensaje('');
    setOcupada(id);
    try {
      const { data } = await updateEstadoUsuario(id, estado);
      setMensaje(data.mensaje);
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo actualizar la cuenta.');
    } finally {
      setOcupada(null);
    }
  };

  const crearAdministrador = async (event) => {
    event.preventDefault();
    setError('');
    setMensaje('');
    setCreandoAdmin(true);
    try {
      const { data } = await api.post('/usuarios/administradores', nuevoAdmin);
      setMensaje(data.mensaje);
      setNuevoAdmin({ nombres: '', apellidos: '', correo_electronico: '', password: '' });
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo crear la cuenta de administrador.');
    } finally {
      setCreandoAdmin(false);
    }
  };

  const crearAyudante = async (event) => {
    event.preventDefault();
    setError('');
    setMensaje('');
    setCreandoAyudante(true);
    try {
      const { data } = await api.post('/usuarios/ayudantes', ayudante);
      setMensaje(data.mensaje);
      setAyudante(nuevoAyudante());
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo crear la cuenta de ayudante.');
    } finally {
      setCreandoAyudante(false);
    }
  };

  const cambiarEstadoObra = async (obra, estado_publicacion) => {
    setError('');
    setMensaje('');
    try {
      const { data } = await api.put(`/obras/${obra.id_obra}/estado`, { estado_publicacion });
      setMensaje(data.mensaje);
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo moderar la obra.');
    }
  };

  const eliminarObraAdmin = async (obra) => {
    if (!window.confirm(`¿Eliminar "${obra.título || obra.titulo || 'esta obra'}"? Esta acción no se puede deshacer.`)) return;
    setError('');
    setMensaje('');
    setOcupada(obra.id_obra);
    try {
      const { data } = await api.delete(`/obras/${obra.id_obra}`);
      setMensaje(data.mensaje);
      if (obraSeleccionada?.id_obra === obra.id_obra) setObraSeleccionada(null);
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo eliminar la obra.');
    } finally {
      setOcupada(null);
    }
  };

  const subirObra = async (event) => {
    event.preventDefault();
    setError('');
    setMensaje('');
    if (!form.archivo) {
      setError('Selecciona la imagen de la obra.');
      return;
    }
    const datos = new FormData();
    datos.append('titulo', form.título);
    datos.append('descripcion', form.descripción);
    datos.append('tecnica', form.técnica);
    datos.append('dimensiones', form.dimensiones);
    datos.append('anio_creacion', form.anio_creacion);
    datos.append('id_categoria', form.id_categoria);
    datos.append('archivo', form.archivo);
    setCargando(true);
    try {
      const { data } = await api.post('/obras', datos);
      setMensaje(data.mensaje);
      setForm(nuevoFormulario());
      await cargar();
      setSeccion('obras');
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
      id_categoria: '',
      archivo: null,
      portada: null,
      detalles_especialidad: obra.detalles_especialidad || {}
    });
    setSeccion('editarObra');
  };

  const guardarEdicionObra = async (event) => {
    event.preventDefault();
    if (!obraEnEdicion) return;
    setError('');
    setMensaje('');
    const datos = new FormData();
    datos.append('titulo', form.título);
    datos.append('descripcion', form.descripción);
    datos.append('tecnica', form.técnica);
    datos.append('dimensiones', form.dimensiones);
    datos.append('anio_creacion', form.anio_creacion);
    datos.append('detalles_especialidad', JSON.stringify(form.detalles_especialidad || {}));
    if (form.archivo) datos.append('archivo', form.archivo);
    if (form.portada) datos.append('portada', form.portada);
    setCargando(true);
    try {
      const reenviarRechazada = adminGeneral && obraEnEdicion.estado_publicacion === 'Rechazado';
      const ruta = reenviarRechazada
        ? `/obras/${obraEnEdicion.id_obra}/reenviar`
        : `/obras/${obraEnEdicion.id_obra}`;
      const { data } = await api.put(ruta, datos);
      setMensaje(data.mensaje);
      setObraEnEdicion(null);
      setForm(nuevoFormulario());
      await cargar();
      setSeccion('obras');
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo actualizar la obra.');
    } finally {
      setCargando(false);
    }
  };

  const guardarExposicion = async (event) => {
    event.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);
    try {
      const url = exposicionEnEdicion
        ? `/exposiciones/${exposicionEnEdicion.id_exposicion}`
        : '/exposiciones';
      const { data } = exposicionEnEdicion
        ? await api.put(url, formExposicion)
        : await api.post(url, formExposicion);
      setMensaje(data.mensaje);
      setExposicionEnEdicion(null);
      setFormExposicion(nuevoFormularioExposicion());
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo guardar la exposición.');
    } finally {
      setCargando(false);
    }
  };

  const editarExposicion = (exposicion) => {
    setExposicionEnEdicion(exposicion);
    setFormExposicion({
      titulo_exposicion: exposicion.titulo_exposicion,
      descripción: exposicion.descripción || '',
      fecha_inicio: exposicion.fecha_inicio,
      fecha_fin: exposicion.fecha_fin,
      ids_obras: exposicion.obras.map((obra) => obra.id_obra)
    });
    setSeccion('exposiciones');
  };

  const eliminarExposicion = async (exposicion) => {
    if (!window.confirm(`¿Eliminar la exposición "${exposicion.titulo_exposicion}"?`)) return;
    setError('');
    setMensaje('');
    try {
      const { data } = await api.delete(`/exposiciones/${exposicion.id_exposicion}`);
      setMensaje(data.mensaje);
      if (exposicionEnEdicion?.id_exposicion === exposicion.id_exposicion) {
        setExposicionEnEdicion(null);
        setFormExposicion(nuevoFormularioExposicion());
      }
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo eliminar la exposición.');
    }
  };

  const revisarObraAdmin = async (estado_evaluacion) => {
    if (!obraSeleccionada) return;
    const calificacion = calificacionAdmin === '' ? null : Number(calificacionAdmin);
    if (calificacion !== null && !Number.isFinite(calificacion)) {
      setErrorCalificacionAdmin('Ingresar una nota válida.');
      return;
    }
    if (calificacion > 20) {
      setErrorCalificacionAdmin('La nota máxima es 20.');
      return;
    }
    if (calificacion < 0) {
      setErrorCalificacionAdmin('La nota no puede ser menor que 0.');
      return;
    }
    setErrorCalificacionAdmin('');
    setError('');
    setMensaje('');
    try {
      const { data } = await api.put(`/obras/${obraSeleccionada.id_obra}/revision`, {
        estado_evaluacion,
        observaciones: observacionAdmin,
        calificacion
      });
      setMensaje(data.mensaje);
      setObservacionAdmin('');
      setCalificacionAdmin('');
      setErrorCalificacionAdmin('');
      setObraSeleccionada(null);
      await cargar();
    } catch (requestError) {
      setErrorCalificacionAdmin(requestError.response?.data?.mensaje || 'No se pudo guardar la revisión.');
    }
  };

  const salir = () => { logout(); navigate('/', { replace: true }); };
  const obraEnEdicionMusical = /m[uú]sica/i.test(obraEnEdicion?.estudiante?.especialidad?.nombre || '');
  const titulos = { resumen: 'Panel de control', usuarios: 'Gestión de usuarios', administradores: 'Gestión de administradores', obras: 'Gestión de obras', subir: 'Publicar obra institucional', editarObra: 'Editar obra', exposiciones: 'Gestión de exposiciones' };
  const secciones = {
    resumen: 'Resumen',
    ...(puedeConsultarUsuarios || puedeActivarUsuarios ? { usuarios: `Usuarios (${usuarios.length})` } : {}),
    ...(puedeCrearAyudantes ? { administradores: 'Administradores y ayudantes' } : {}),
    ...(puedeConsultarObras ? { obras: `Obras (${obras.length})` } : {}),
    ...(puedeSubirObras ? { subir: 'Subir obra institucional' } : {}),
    ...(puedeAdministrarExposiciones ? { exposiciones: `Exposiciones (${exposiciones.length})` } : {}),
    ...(obraEnEdicion ? { editarObra: 'Editar obra' } : {})
  };

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar">
        <div className="panel-brand">ADMINISTRACIÓN<small>Galería ESFAP MUA</small></div>
        {Object.entries(secciones).map(([id, label]) => (
          <button key={id} className={`panel-nav ${seccion === id ? 'active' : ''}`} onClick={() => setSeccion(id)}>{label}</button>
        ))}
        <button className="panel-logout" onClick={salir}>Cerrar sesión</button>
      </aside>
      <main className="panel-main">
        <header className="panel-header">
          <h1>{titulos[seccion]}</h1>
          <span>Administrador: {usuario?.nombres} {usuario?.apellidos}</span>
        </header>
        <section className="panel-content">
          {error && <p className="panel-error" role="alert">{error}</p>}
          {mensaje && <p className="panel-message" role="status">{mensaje}</p>}
          {seccion === 'resumen' && (
            <>
              <div className="panel-grid">
                {(puedeConsultarUsuarios || puedeActivarUsuarios) && <div className="panel-card"><strong>{usuarios.length}</strong><p>Usuarios registrados</p></div>}
                {puedeActivarUsuarios && <div className="panel-card"><strong>{pendientes.length}</strong><p>Cuentas por activar</p></div>}
                {puedeConsultarObras && <div className="panel-card"><strong>{obras.filter((obra) => obra.estado_publicacion === 'Pendiente').length}</strong><p>Obras por revisar</p></div>}
                {puedeConsultarObras && <div className="panel-card"><strong>{obras.filter((obra) => obra.estado_publicacion === 'Publicado').length}</strong><p>Obras publicadas</p></div>}
              </div>
              {puedeActivarUsuarios && <div className="panel-card"><h2>Cuentas que esperan activación</h2>
                {pendientes.length === 0 ? <p>No hay cuentas pendientes de activación.</p> : pendientes.map((persona) => (
                  <p key={persona.id_usuario}>{persona.nombres} {persona.apellidos} — {persona.correo_electronico} ({persona.rol?.nombre_rol})</p>
                ))}
              </div>}
            </>
          )}
          {seccion === 'usuarios' && (
            <>
              {puedeActivarUsuarios && pendientes.length > 0 && <div className="panel-card"><h2>Cuentas listas para activar</h2>
                <div className="panel-table-wrap"><table className="panel-table"><thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Especialidad</th><th>Acción</th></tr></thead>
                  <tbody>{pendientes.map((persona) => <tr key={persona.id_usuario}>
                    <td>{persona.nombres} {persona.apellidos}</td><td>{persona.correo_electronico}</td>
                    <td>{persona.rol?.nombre_rol}</td><td>{persona.especialidad?.nombre || '—'}</td>
                    <td><button className="panel-button" disabled={ocupada === persona.id_usuario}
                      onClick={() => cambiarEstado(persona.id_usuario, 'Activo')}>Activar cuenta</button></td>
                  </tr>)}</tbody>
                </table></div>
              </div>}
              <div className="panel-card"><h2>{puedeActivarUsuarios ? 'Activación de cuentas' : 'Usuarios registrados'}</h2>
                <div className="panel-table-wrap"><table className="panel-table"><thead><tr><th>Usuario</th><th>Correo</th><th>Teléfono</th><th>Rol</th><th>Especialidad</th><th>Estado</th><th>Acción</th></tr></thead>
                  <tbody>{usuarios.map((persona) => <tr key={persona.id_usuario}>
                    <td>{persona.nombres} {persona.apellidos}</td><td>{persona.correo_electronico}</td><td>{persona.telefono || '—'}</td>
                    <td>{persona.rol?.nombre_rol || persona.id_rol}</td><td>{persona.especialidad?.nombre || '—'}</td>
                    <td>{persona.estado}</td><td>
                      {puedeActivarUsuarios && Number(persona.id_usuario) !== Number(usuario?.id_usuario) && (
                        <button className={`panel-button ${persona.estado === 'Activo' ? 'danger' : ''}`}
                          disabled={ocupada === persona.id_usuario || (persona.estado !== 'Activo' && !pendientes.some((pendiente) => pendiente.id_usuario === persona.id_usuario))}
                          onClick={() => cambiarEstado(persona.id_usuario, persona.estado === 'Activo' ? 'Inactivo' : 'Activo')}>
                          {persona.estado === 'Activo' ? 'Desactivar' : pendientes.some((pendiente) => pendiente.id_usuario === persona.id_usuario) ? 'Activar cuenta' : 'Registro pendiente'}
                        </button>
                      )}
                    </td>
                  </tr>)}</tbody>
                </table></div>
              </div>
            </>
          )}
          {seccion === 'administradores' && (
            <>
              {adminGeneral && <div className="panel-card">
                <h2>Agregar administrador general</h2>
                <p>El administrador general tiene acceso completo a la administración, las obras y las revisiones docentes.</p>
                <form className="panel-form" onSubmit={crearAdministrador}>
                  <label>Nombres<input required maxLength="100" value={nuevoAdmin.nombres}
                    onChange={(event) => setNuevoAdmin({ ...nuevoAdmin, nombres: event.target.value })} /></label>
                  <label>Apellidos<input required maxLength="100" value={nuevoAdmin.apellidos}
                    onChange={(event) => setNuevoAdmin({ ...nuevoAdmin, apellidos: event.target.value })} /></label>
                  <label>Correo electrónico<input required type="email" maxLength="150" autoComplete="email" value={nuevoAdmin.correo_electronico}
                    onChange={(event) => setNuevoAdmin({ ...nuevoAdmin, correo_electronico: event.target.value })} /></label>
                  <label>Contraseña inicial (mínimo 12 caracteres)<input required type="password" minLength="12" autoComplete="new-password" value={nuevoAdmin.password}
                    onChange={(event) => setNuevoAdmin({ ...nuevoAdmin, password: event.target.value })} /></label>
                  <button className="panel-button" disabled={creandoAdmin}>{creandoAdmin ? 'Creando…' : 'Crear administrador general'}</button>
                </form>
              </div>}
              <div className="panel-card">
                <h2>Agregar ayudante de administración</h2>
                <p>La cuenta se activa al crearla. El ayudante solo podrá realizar las acciones que selecciones.</p>
                <form className="panel-form" onSubmit={crearAyudante}>
                  <label>Nombres<input required maxLength="100" value={ayudante.nombres}
                    onChange={(event) => setAyudante({ ...ayudante, nombres: event.target.value })} /></label>
                  <label>Apellidos<input required maxLength="100" value={ayudante.apellidos}
                    onChange={(event) => setAyudante({ ...ayudante, apellidos: event.target.value })} /></label>
                  <label>Correo electrónico<input required type="email" maxLength="150" autoComplete="email" value={ayudante.correo_electronico}
                    onChange={(event) => setAyudante({ ...ayudante, correo_electronico: event.target.value })} /></label>
                  <label>Contraseña inicial (mínimo 12 caracteres)<input required type="password" minLength="12" autoComplete="new-password" value={ayudante.password}
                    onChange={(event) => setAyudante({ ...ayudante, password: event.target.value })} /></label>
                  <fieldset className="panel-permission-list">
                    <legend>Permisos</legend>
                    {permisosDisponibles
                      .filter(({ id }) => adminGeneral || usuario?.permisos?.includes(id))
                      .map(({ id, label }) => (
                        <label key={id}>
                          <input type="checkbox" checked={ayudante.permisos.includes(id)}
                            onChange={(event) => setAyudante({
                              ...ayudante,
                              permisos: event.target.checked
                                ? [...ayudante.permisos, id]
                                : ayudante.permisos.filter((permiso) => permiso !== id)
                            })} />
                          {label}
                        </label>
                      ))}
                  </fieldset>
                  <button className="panel-button" disabled={creandoAyudante}>{creandoAyudante ? 'Creando…' : 'Crear ayudante'}</button>
                </form>
              </div>
              {puedeConsultarUsuarios && <div className="panel-card">
                <h2>Administradores y ayudantes actuales</h2>
                {usuarios.filter((persona) => persona.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin')).length === 0
                  ? <p>No hay administradores registrados.</p>
                  : <div className="panel-table-wrap"><table className="panel-table">
                    <thead><tr><th>Usuario</th><th>Correo</th><th>Tipo</th><th>Permisos</th><th>Estado</th></tr></thead>
                    <tbody>{usuarios.filter((persona) => persona.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin')).map((persona) => (
                      <tr key={persona.id_usuario}>
                        <td>{persona.nombres} {persona.apellidos}</td>
                        <td>{persona.correo_electronico}</td>
                        <td>{esAdministradorGeneral(persona) ? 'Administrador general' : 'Ayudante'}</td>
                        <td>{esAdministradorGeneral(persona) ? 'Acceso completo' : (persona.permisos || [])
                          .map((id) => permisosDisponibles.find((permiso) => permiso.id === id)?.label || id).join(', ') || 'Sin permisos'}</td>
                        <td>{persona.estado}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>}
              </div>}
            </>
          )}
          {seccion === 'subir' && (
            <div className="panel-card">
              <p>Las obras institucionales, históricas o grupales se publican directamente y no requieren calificación docente.</p>
              <form className="panel-form" onSubmit={subirObra}>
                <label>Título<input required maxLength="150" value={form.título} onChange={(event) => setForm({ ...form, título: event.target.value })} /></label>
                <label>Descripción<textarea value={form.descripción} onChange={(event) => setForm({ ...form, descripción: event.target.value })} /></label>
                <label>Técnica<input maxLength="100" value={form.técnica} onChange={(event) => setForm({ ...form, técnica: event.target.value })} /></label>
                <label>Dimensiones<input maxLength="50" value={form.dimensiones} onChange={(event) => setForm({ ...form, dimensiones: event.target.value })} /></label>
                <label>Año de creación<input type="number" min="1" max={ultimoAnioValido} value={form.anio_creacion} onChange={(event) => setForm({ ...form, anio_creacion: event.target.value })} /></label>
                <label>Categoría<select required value={form.id_categoria} onChange={(event) => setForm({ ...form, id_categoria: event.target.value })}>
                  <option value="">Selecciona una categoría</option>
                  {categorias.filter((categoria) => !categoria.nombre_categoria.toLocaleLowerCase('es').includes('estudiante'))
                    .map((categoria) => <option key={categoria.id_categoria} value={categoria.id_categoria}>{categoria.nombre_categoria}</option>)}
                </select></label>
                <label>Imagen (máximo 10 MB)<input type="file" accept="image/*" required onChange={(event) => setForm({ ...form, archivo: event.target.files?.[0] || null })} /></label>
                <button className="panel-button" disabled={cargando}>{cargando ? 'Subiendo…' : 'Publicar obra'}</button>
              </form>
            </div>
          )}
          {seccion === 'editarObra' && obraEnEdicion && (
            <div className="panel-card">
              <p>{adminGeneral && obraEnEdicion.estado_publicacion === 'Rechazado'
                ? 'Al guardar, la obra corregida volverá a quedar pendiente de revisión. La imagen actual se conserva si no seleccionas otra.'
                : 'Edita los datos de la obra; la imagen actual se conserva si no seleccionas otra.'}</p>
              <form className="panel-form" onSubmit={guardarEdicionObra}>
                <label>Título<input required maxLength="150" value={form.título} onChange={(event) => setForm({ ...form, título: event.target.value })} /></label>
                <label>Descripción<textarea value={form.descripción} onChange={(event) => setForm({ ...form, descripción: event.target.value })} /></label>
                {!obraEnEdicionMusical && <label>Técnica<input maxLength="100" value={form.técnica} onChange={(event) => setForm({ ...form, técnica: event.target.value })} /></label>}
                {!obraEnEdicionMusical && <label>Dimensiones<input maxLength="50" value={form.dimensiones} onChange={(event) => setForm({ ...form, dimensiones: event.target.value })} /></label>}
                {obraEnEdicionMusical && <>
                  <label>Instrumento o voz<input maxLength="120" value={form.detalles_especialidad?.instrumento || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, instrumento: event.target.value } })} /></label>
                  <label>Género o formato musical<input maxLength="120" value={form.detalles_especialidad?.genero_musical || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, genero_musical: event.target.value } })} /></label>
                  <label>Duración<input maxLength="30" value={form.detalles_especialidad?.duracion || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, duracion: event.target.value } })} /></label>
                  <label>Compositor o autor<input maxLength="150" value={form.detalles_especialidad?.compositor || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, compositor: event.target.value } })} /></label>
                </>}
                {!obraEnEdicionMusical && <label>Materiales<input maxLength="150" value={form.detalles_especialidad?.materiales || ''}
                  onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, materiales: event.target.value } })} /></label>}
                {obraEnEdicionMusical && <label>Cambiar audio o video (opcional)<input type="file" accept="audio/*,video/*"
                  onChange={(event) => setForm({ ...form, archivo: event.target.files?.[0] || null })} /></label>}
                <label>Año de creación<input type="number" min="1" max={ultimoAnioValido} value={form.anio_creacion} onChange={(event) => setForm({ ...form, anio_creacion: event.target.value })} /></label>
                {obraEnEdicionMusical
                  ? <label>Cambiar portada (opcional)<input type="file" accept="image/*" onChange={(event) => setForm({ ...form, portada: event.target.files?.[0] || null })} /></label>
                  : <label>Cambiar imagen (opcional)<input type="file" accept="image/*" onChange={(event) => setForm({ ...form, archivo: event.target.files?.[0] || null })} /></label>}
                <div className="panel-actions">
                  <button className="panel-button" disabled={cargando}>{cargando ? 'Guardando…' : adminGeneral && obraEnEdicion.estado_publicacion === 'Rechazado' ? 'Guardar y reenviar' : 'Guardar cambios'}</button>
                  <button className="panel-button secondary" type="button"
                    onClick={() => { setObraEnEdicion(null); setForm(nuevoFormulario()); setSeccion('obras'); }}>Cancelar</button>
                </div>
              </form>
            </div>
          )}
          {seccion === 'exposiciones' && (
            <>
              <div className="panel-card">
                <h2>{exposicionEnEdicion ? 'Editar exposición' : 'Crear exposición'}</h2>
                <form className="panel-form" onSubmit={guardarExposicion}>
                  <label>Título<input required maxLength="150" value={formExposicion.titulo_exposicion}
                    onChange={(event) => setFormExposicion({ ...formExposicion, titulo_exposicion: event.target.value })} /></label>
                  <label>Descripción<textarea value={formExposicion.descripción}
                    onChange={(event) => setFormExposicion({ ...formExposicion, descripción: event.target.value })} /></label>
                  <label>Fecha de inicio<input required type="date" value={formExposicion.fecha_inicio}
                    onChange={(event) => setFormExposicion({ ...formExposicion, fecha_inicio: event.target.value })} /></label>
                  <label>Fecha de finalización<input required type="date" min={formExposicion.fecha_inicio} value={formExposicion.fecha_fin}
                    onChange={(event) => setFormExposicion({ ...formExposicion, fecha_fin: event.target.value })} /></label>
                  <fieldset className="panel-permission-list">
                    <legend>Obras publicadas</legend>
                    {obrasPublicadas.length === 0 ? <p>No hay obras publicadas disponibles para agregar.</p> : obrasPublicadas.map((obra) => (
                      <label key={obra.id_obra}>
                        <input type="checkbox" checked={formExposicion.ids_obras.includes(obra.id_obra)}
                          onChange={(event) => setFormExposicion({
                            ...formExposicion,
                            ids_obras: event.target.checked
                              ? [...formExposicion.ids_obras, obra.id_obra]
                              : formExposicion.ids_obras.filter((id) => id !== obra.id_obra)
                          })} />
                        {obra.título || obra.titulo || 'Obra sin título'}
                      </label>
                    ))}
                  </fieldset>
                  <div className="panel-actions">
                    <button className="panel-button" disabled={cargando}>{cargando ? 'Guardando…' : exposicionEnEdicion ? 'Guardar exposición' : 'Crear exposición'}</button>
                    {exposicionEnEdicion && <button className="panel-button secondary" type="button"
                      onClick={() => { setExposicionEnEdicion(null); setFormExposicion(nuevoFormularioExposicion()); }}>Cancelar edición</button>}
                  </div>
                </form>
              </div>
              <div className="panel-card">
                <h2>Exposiciones actuales</h2>
                {exposiciones.length === 0 ? <p>No hay exposiciones creadas.</p> : <div className="panel-table-wrap">
                  <table className="panel-table">
                    <thead><tr><th>Exposición</th><th>Fechas</th><th>Obras</th><th>Acciones</th></tr></thead>
                    <tbody>{exposiciones.map((exposicion) => (
                      <tr key={exposicion.id_exposicion}>
                        <td><strong>{exposicion.titulo_exposicion}</strong><br />{exposicion.descripción || 'Sin descripción'}</td>
                        <td>{exposicion.fecha_inicio} – {exposicion.fecha_fin}</td>
                        <td>{exposicion.obras.map((obra) => obra.título || 'Obra sin título').join(', ') || 'Sin obras'}</td>
                        <td><div className="panel-actions">
                          <button className="panel-button" onClick={() => editarExposicion(exposicion)}>Editar</button>
                          <button className="panel-button danger" onClick={() => eliminarExposicion(exposicion)}>Eliminar</button>
                        </div></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>}
              </div>
            </>
          )}
          {seccion === 'obras' && (
            <>
              {obras.length > 0 && <>
                <div className="panel-card panel-work-filter-card">
                  <div className="panel-work-filter-heading">
                    <div>
                      <h2>Buscar y filtrar obras</h2>
                      <p>Ordena la lista para priorizar revisiones o localizar obras por sus datos.</p>
                    </div>
                    <strong>{obrasFiltradas.length} de {obras.length} obras</strong>
                  </div>
                  <div className="panel-work-filters">
                    <label>Buscar por título o estudiante
                      <input type="search" value={filtrosObras.busqueda} placeholder="Escribe un nombre o título"
                        onChange={(event) => setFiltrosObras({ ...filtrosObras, busqueda: event.target.value })} />
                    </label>
                    <label>Año de creación
                      <select value={filtrosObras.anio}
                        onChange={(event) => setFiltrosObras({ ...filtrosObras, anio: event.target.value })}>
                        <option value="">Todos los años</option>
                        {opcionesAnioObras.map((anio) => <option key={anio} value={anio}>{anio}</option>)}
                        {obras.some((obra) => !obra.anio_creacion) && <option value="sin-anio">Sin año registrado</option>}
                      </select>
                    </label>
                    <label>Estudiante
                      <select value={filtrosObras.estudiante}
                        onChange={(event) => setFiltrosObras({ ...filtrosObras, estudiante: event.target.value })}>
                        <option value="">Todos los estudiantes</option>
                        {opcionesEstudianteObras.map((estudiante) => (
                          <option key={estudiante.id} value={estudiante.id}>{estudiante.nombre}</option>
                        ))}
                      </select>
                    </label>
                    <label>Especialidad
                      <select value={filtrosObras.especialidad}
                        onChange={(event) => setFiltrosObras({ ...filtrosObras, especialidad: event.target.value })}>
                        <option value="">Todas las especialidades</option>
                        {opcionesEspecialidadObras.map((especialidad) => (
                          <option key={especialidad.id} value={especialidad.id}>{especialidad.nombre}</option>
                        ))}
                        {obras.some((obra) => !obra.estudiante?.id_especialidad) && (
                          <option value="sin-especialidad">Sin especialidad</option>
                        )}
                      </select>
                    </label>
                    <label>Estado
                      <select value={filtrosObras.estado}
                        onChange={(event) => setFiltrosObras({ ...filtrosObras, estado: event.target.value })}>
                        <option value="">Todos los estados</option>
                        <option value="Pendiente">Pendiente</option>
                        <option value="Rechazado">Rechazado</option>
                        <option value="Publicado">Publicado</option>
                      </select>
                    </label>
                    <label>Ordenar por
                      <select value={filtrosObras.orden}
                        onChange={(event) => setFiltrosObras({ ...filtrosObras, orden: event.target.value })}>
                        <option value="gestion">Gestión: pendientes primero</option>
                        <option value="recientes">Envío más reciente</option>
                        <option value="antiguas">Envío más antiguo</option>
                        <option value="anio-desc">Año de creación: más reciente</option>
                        <option value="anio-asc">Año de creación: más antiguo</option>
                        <option value="titulo">Título: A–Z</option>
                      </select>
                    </label>
                    <button className="panel-button secondary" type="button"
                      onClick={() => setFiltrosObras({
                        busqueda: '', anio: '', estudiante: '', especialidad: '', estado: '', orden: 'gestion'
                      })}>Limpiar filtros</button>
                  </div>
                </div>
                {obrasFiltradas.length > 0 ? <div className="panel-grid">
                  {obrasFiltradas.map((obra) => {
                    const nombreEstudiante = `${obra.estudiante?.apellidos || ''}, ${obra.estudiante?.nombres || ''}`.trim().replace(/^, |, $/g, '');
                    const nombreEspecialidad = obra.estudiante?.especialidad?.nombre || 'Sin especialidad';
                    const fechaEnvio = obra.fecha_subida ? String(obra.fecha_subida).slice(0, 10) : 'Fecha no registrada';
                    const metadatos = [
                      nombreEstudiante || 'Autor no especificado',
                      nombreEspecialidad,
                      `Año ${obra.anio_creacion || 'no registrado'}`,
                      obra.estado_publicacion,
                      `Envío ${fechaEnvio}`
                    ].join(' · ');
                    return (
                      <PanelObraCard
                        key={obra.id_obra}
                        obra={obra}
                        subtitulo={`${metadatos} · ${obra.categoria?.nombre_categoria || 'Sin categoría'}`}
                        onOpen={() => setObraSeleccionada(obra)}
                      >
                        <div className="panel-actions">
                          {puedeEditarObras && <button className="panel-button" onClick={() => editarObra(obra)}>Editar</button>}
                          {puedeEliminarObras && <button className="panel-button danger" disabled={ocupada === obra.id_obra}
                            onClick={() => eliminarObraAdmin(obra)}>{ocupada === obra.id_obra ? 'Eliminando…' : 'Eliminar'}</button>}
                          {puedePublicarObras && obra.estado_publicacion !== 'Publicado' && <>
                            <button className="panel-button" onClick={() => cambiarEstadoObra(obra, 'Publicado')}>Publicar</button>
                            <button className="panel-button danger" onClick={() => cambiarEstadoObra(obra, 'Rechazado')}>Rechazar</button>
                          </>}
                        </div>
                      </PanelObraCard>
                    );
                  })}
                </div> : <div className="panel-card">No hay obras que coincidan con los filtros seleccionados.</div>}
              </>}
              {obras.length === 0 && <div className="panel-card">No hay obras para mostrar.</div>}
            </>
          )}
        </section>
      </main>
      <PanelObraModal obra={obraSeleccionada} onClose={() => {
        setObraSeleccionada(null);
        setErrorCalificacionAdmin('');
      }}>
        {adminGeneral && obraSeleccionada?.estado_publicacion === 'Pendiente' && (
          <>
            <div className="panel-form panel-review-form">
              <label>Calificación (0 a 20, opcional)<input type="number" min="0" max="20" step="0.01"
                value={calificacionAdmin} aria-invalid={Boolean(errorCalificacionAdmin)}
                aria-describedby={errorCalificacionAdmin ? 'admin-calificacion-error' : undefined}
                onChange={(event) => {
                  setCalificacionAdmin(event.target.value);
                  setErrorCalificacionAdmin('');
                }} /></label>
              {errorCalificacionAdmin && <p className="panel-error" id="admin-calificacion-error" role="alert">{errorCalificacionAdmin}</p>}
              <label>Observaciones<textarea value={observacionAdmin}
                onChange={(event) => setObservacionAdmin(event.target.value)} /></label>
            </div>
            <div className="panel-actions">
              <button className="panel-button danger" onClick={() => revisarObraAdmin('Rechazado')}>Rechazar con observación</button>
              <button className="panel-button" onClick={() => revisarObraAdmin('Aprobado')}>Aprobar y publicar</button>
            </div>
          </>
        )}
      </PanelObraModal>
    </div>
  );
}
