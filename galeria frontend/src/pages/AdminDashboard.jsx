import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import api, { getUsuarios, getUsuariosPendientes, updateEstadoUsuario } from '../services/api';
import { PanelObraCard, PanelObraModal, VistaPreviaArchivo } from '../components/PanelObra';
import PerfilUsuario from '../components/PerfilUsuario';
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
  anio_creacion: new Date().getFullYear(), id_especialidad: '', autor_nombre: '', archivo: null, portada: null,
  detalles_especialidad: {}
});
const nuevoAyudante = () => ({
  nombres: '', apellidos: '', correo_electronico: '', password: '',
  permisos: permisosDisponibles.map(({ id }) => id)
});
const nuevoFormularioExposicion = () => {
  const ahora = new Date();
  const fecha = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  return {
    titulo_exposicion: '',
    descripción: '',
    pregunta_guia: '',
    fecha_inicio: fecha,
    fecha_fin: fecha,
    obras: []
  };
};
const esAdministradorGeneral = (persona) => (
  persona?.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin') &&
  persona.permisos == null
);
const esAdministrador = (persona) => persona?.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin');
const tienePermiso = (persona, permiso) => (
  esAdministrador(persona) ||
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
  const [especialidades, setEspecialidades] = useState([]);
  const [modoCarga, setModoCarga] = useState('institucional');
  const [filtrosObras, setFiltrosObras] = useState({
    busqueda: '',
    anio: '',
    estudiante: '',
    especialidad: '',
    estado: '',
    orden: 'gestion'
  });
  const [filtrosExposicion, setFiltrosExposicion] = useState({
    busqueda: '',
    anio: '',
    especialidad: ''
  });
  const [exposiciones, setExposiciones] = useState([]);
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
  const modoAlumno = modoCarga === 'estudiante';
  const especialidadCarga = especialidades.find((especialidad) => String(especialidad.id_especialidad) === String(form.id_especialidad));
  const cargaEsMusica = modoAlumno && /m[uú]sica/i.test(especialidadCarga?.nombre || '');
  const cargaEsPintura = /pintura/i.test(especialidadCarga?.nombre || '');
  const cargaEsEscultura = /escultura/i.test(especialidadCarga?.nombre || '');
  const cargaRequiereUbicacion = /pintura|escultura|artes? visuales/i.test(especialidadCarga?.nombre || '');
  const aceptaArchivoObra = modoAlumno
    ? cargaEsMusica ? 'audio/*,video/*' : 'image/*'
    : 'image/*,audio/*,video/*';
  const tipoArchivoObra = form.archivo?.type?.startsWith('audio/')
    ? 'audio'
    : form.archivo?.type?.startsWith('video/') ? 'video' : 'imagen';
  const seleccionarArchivoObra = (archivo) => setForm({
    ...form,
    archivo,
    portada: null
  });
  const especialidadDeObra = (obra) => obra?.especialidad || obra?.estudiante?.especialidad;

  const cargar = useCallback(async () => {
    try {
      const [usuariosResponse, pendientesResponse, obrasResponse, exposicionesResponse, obrasPublicadasResponse, especialidadesResponse] = await Promise.all([
        puedeConsultarUsuarios || puedeActivarUsuarios ? getUsuarios() : Promise.resolve({ data: [] }),
        puedeActivarUsuarios ? getUsuariosPendientes() : Promise.resolve({ data: [] }),
        puedeConsultarObras ? api.get('/obras') : Promise.resolve({ data: [] }),
        puedeAdministrarExposiciones ? api.get('/exposiciones/admin') : Promise.resolve({ data: [] }),
        puedeAdministrarExposiciones ? api.get('/obras/publicas') : Promise.resolve({ data: [] }),
        puedeSubirObras ? api.get('/especialidades') : Promise.resolve({ data: [] })
      ]);
      setUsuarios(usuariosResponse.data);
      setPendientes(pendientesResponse.data);
      setObras(obrasResponse.data);
      setExposiciones(exposicionesResponse.data);
      setObrasPublicadas(obrasPublicadasResponse.data);
      setEspecialidades(especialidadesResponse.data);
    } catch (requestError) {
      const mensaje = requestError.code === 'ERR_NETWORK'
        ? 'No se pudo conectar con el backend. Inícialo con "npm run dev" desde la carpeta galeria backend.'
        : requestError.response?.data?.mensaje || 'No se pudieron cargar los datos de administración.';
      setError(mensaje);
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
          nombre: obra.autor_nombre || `${obra.estudiante.apellidos || ''}, ${obra.estudiante.nombres || ''}`.trim().replace(/^, |, $/g, '')
        });
      }
    });
    return [...estudiantes.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  }, [obras]);
  const aniosExposicion = useMemo(() => [...new Set(
    obrasPublicadas.map((obra) => Number(obra.anio_creacion)).filter((anio) => Number.isInteger(anio) && anio > 0)
  )].sort((a, b) => b - a), [obrasPublicadas]);
  const especialidadesExposicion = useMemo(() => {
    const disponibles = new Map();
    obrasPublicadas.forEach((obra) => {
      const especialidad = especialidadDeObra(obra);
      if (especialidad) {
        disponibles.set(String(obra.id_especialidad || especialidad.id_especialidad), {
          id: String(obra.id_especialidad || especialidad.id_especialidad),
          nombre: especialidad.nombre
        });
      }
    });
    return [...disponibles.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  }, [obrasPublicadas]);
  const obrasPublicadasFiltradas = useMemo(() => {
    const busqueda = filtrosExposicion.busqueda.toLocaleLowerCase('es').trim();
    return obrasPublicadas.filter((obra) => {
      const autor = obra.autor_nombre || `${obra.estudiante?.nombres || ''} ${obra.estudiante?.apellidos || ''}`;
      const tituloObra = obra.título || obra.titulo || '';
      const anioCoincide = !filtrosExposicion.anio || String(obra.anio_creacion || '') === filtrosExposicion.anio;
      const especialidad = especialidadDeObra(obra);
      const especialidadCoincide = !filtrosExposicion.especialidad ||
        String(obra.id_especialidad || especialidad?.id_especialidad || '') === filtrosExposicion.especialidad;
      const nombreCoincide = !busqueda ||
        `${tituloObra} ${autor}`.toLocaleLowerCase('es').includes(busqueda);
      return anioCoincide && especialidadCoincide && nombreCoincide;
    });
  }, [obrasPublicadas, filtrosExposicion]);
  const opcionesEspecialidadObras = useMemo(() => {
    const especialidades = new Map();
    obras.forEach((obra) => {
      const especialidad = especialidadDeObra(obra);
      if (especialidad) {
        const id = obra.id_especialidad || especialidad.id_especialidad;
        especialidades.set(String(id), {
          id: String(id),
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
      const nombreEstudiante = obra.autor_nombre || `${obra.estudiante?.nombres || ''} ${obra.estudiante?.apellidos || ''}`;
      const coincideBusqueda = !filtrosObras.busqueda ||
        normalizarTexto(`${obra.título || obra.titulo} ${nombreEstudiante}`).includes(normalizarTexto(filtrosObras.busqueda));
      const coincideAnio = !filtrosObras.anio ||
        (filtrosObras.anio === 'sin-anio' ? !obra.anio_creacion : Number(obra.anio_creacion) === Number(filtrosObras.anio));
      const coincideEstudiante = !filtrosObras.estudiante ||
        String(obra.id_estudiante) === filtrosObras.estudiante;
      const coincideEspecialidad = !filtrosObras.especialidad ||
        (filtrosObras.especialidad === 'sin-especialidad'
          ? !(obra.id_especialidad || obra.estudiante?.id_especialidad)
          : String(obra.id_especialidad || obra.estudiante?.id_especialidad) === filtrosObras.especialidad);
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

  const eliminarUsuarioInactivo = async (persona) => {
    if (!window.confirm('¿Estás seguro de eliminar este usuario?')) return;
    setError('');
    setMensaje('');
    setOcupada(persona.id_usuario);
    try {
      const { data } = await api.delete(`/usuarios/${persona.id_usuario}`);
      setMensaje(data.mensaje);
      await cargar();
    } catch (requestError) {
      setError(requestError.response?.data?.mensaje || 'No se pudo eliminar el usuario.');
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
    if ([form.archivo, form.portada].filter(Boolean).some((archivo) => archivo.size > 100 * 1024 * 1024)) {
      setError('Cada archivo puede pesar como máximo 100 MB.');
      return;
    }
    if (modoAlumno && !form.id_especialidad) {
      setError('Selecciona la especialidad a la que pertenece la obra.');
      return;
    }
    if (modoAlumno && !form.autor_nombre.trim()) {
      setError('Ingresa el nombre completo del autor.');
      return;
    }
    if (!form.archivo) {
      setError('Selecciona una imagen, audio o video para la obra.');
      return;
    }
    if (tipoArchivoObra === 'audio' && !form.portada) {
      setError('Selecciona también una imagen de portada para el audio.');
      return;
    }
    if (modoAlumno && !cargaEsMusica && tipoArchivoObra !== 'imagen') {
      setError('Para esta especialidad, selecciona una imagen como archivo principal.');
      return;
    }
    if (modoAlumno && cargaEsMusica && !['audio', 'video'].includes(tipoArchivoObra)) {
      setError('Para Música, selecciona un archivo de audio o video.');
      return;
    }
    const datos = new FormData();
    datos.append('titulo', form.título);
    datos.append('descripcion', form.descripción);
    datos.append('tecnica', cargaEsMusica ? form.detalles_especialidad?.genero_musical || '' : form.técnica);
    datos.append('dimensiones', modoAlumno && cargaEsMusica ? '' : form.dimensiones);
    datos.append('anio_creacion', form.anio_creacion);
    if (modoAlumno) {
      datos.append('modo_estudiante', 'true');
      datos.append('id_especialidad', form.id_especialidad);
      datos.append('autor_nombre', form.autor_nombre.trim());
      datos.append('detalles_especialidad', JSON.stringify(form.detalles_especialidad || {}));
    } else {
      if (tipoArchivoObra === 'audio') datos.append('detalles_especialidad', JSON.stringify(form.detalles_especialidad || {}));
    }
    datos.append('archivo', form.archivo);
    if (form.portada) datos.append('portada', form.portada);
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
      const reenviarRechazada = esAdministrador(usuario) && obraEnEdicion.estado_publicacion === 'Rechazado';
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
      pregunta_guia: exposicion.pregunta_guia || '',
      fecha_inicio: exposicion.fecha_inicio,
      fecha_fin: exposicion.fecha_fin,
      obras: [...(exposicion.obras || [])]
        .sort((a, b) => Number(a.ExposicionObra?.orden_presentacion || 0) - Number(b.ExposicionObra?.orden_presentacion || 0))
        .map((obra) => ({
          id_obra: obra.id_obra,
          descripcion_exposicion: obra.ExposicionObra?.descripcion_exposicion || ''
        }))
    });
    setSeccion('exposiciones');
  };

  const obraDeExposicion = (id_obra) => (
    obrasPublicadas.find((obra) => Number(obra.id_obra) === Number(id_obra)) ||
    exposicionEnEdicion?.obras?.find((obra) => Number(obra.id_obra) === Number(id_obra))
  );
  const cambiarSeleccionObra = (obra, seleccionada) => {
    setFormExposicion((actual) => ({
      ...actual,
      obras: seleccionada
        ? [...actual.obras, { id_obra: obra.id_obra, descripcion_exposicion: '' }]
        : actual.obras.filter((seleccion) => Number(seleccion.id_obra) !== Number(obra.id_obra))
    }));
  };
  const cambiarDescripcionObraExposicion = (id_obra, descripcion_exposicion) => {
    setFormExposicion((actual) => ({
      ...actual,
      obras: actual.obras.map((obra) => (
        Number(obra.id_obra) === Number(id_obra) ? { ...obra, descripcion_exposicion } : obra
      ))
    }));
  };
  const moverObraExposicion = (indice, movimiento) => {
    setFormExposicion((actual) => {
      const destino = indice + movimiento;
      if (destino < 0 || destino >= actual.obras.length) return actual;
      const obras = [...actual.obras];
      [obras[indice], obras[destino]] = [obras[destino], obras[indice]];
      return { ...actual, obras };
    });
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
    if (estado_evaluacion === 'Aprobado' && (calificacion === null || calificacion < 11)) {
      setErrorCalificacionAdmin('La calificación mínima para aprobar obra es 11.');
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

  const salir = () => {
    if (!window.confirm('¿Estás seguro de que deseas cerrar sesión?')) return;
    logout();
    navigate('/', { replace: true });
  };
  const obraEnEdicionMusical = /m[uú]sica/i.test(especialidadDeObra(obraEnEdicion)?.nombre || '');
  const obraEnEdicionRequiereUbicacion = /pintura|escultura|artes? visuales/i.test(especialidadDeObra(obraEnEdicion)?.nombre || '');
  const titulos = { resumen: 'Panel de control', perfil: 'Mi perfil', usuarios: 'Gestión de usuarios', administradores: 'Gestión de administradores', obras: 'Gestión de obras', subir: 'Subir obra', editarObra: 'Editar obra', exposiciones: 'Gestión de exposiciones' };
  const secciones = {
    resumen: 'Resumen',
    perfil: 'Mi perfil',
    ...(puedeConsultarUsuarios || puedeActivarUsuarios ? { usuarios: `Usuarios (${usuarios.length})` } : {}),
    ...(puedeCrearAyudantes ? { administradores: 'Administradores y ayudantes' } : {}),
    ...(puedeConsultarObras ? { obras: `Obras (${obras.length})` } : {}),
    ...(puedeSubirObras ? { subir: 'Subir obra' } : {}),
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
      </aside>
      <main className="panel-main">
        <header className="panel-header">
          <h1>{titulos[seccion]}</h1>
          <div className="panel-header-actions">
            <span>Administrador: {usuario?.nombres} {usuario?.apellidos}</span>
            <button className="panel-logout" type="button" onClick={salir}>Cerrar sesión</button>
          </div>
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
          {seccion === 'perfil' && <PerfilUsuario editable={adminGeneral} />}
          {seccion === 'usuarios' && (
            <>
              {puedeActivarUsuarios && pendientes.length > 0 && <div className="panel-card"><h2>Cuentas listas para activar</h2>
                <div className="panel-table-wrap"><table className="panel-table"><thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Especialidad</th><th>Acción</th></tr></thead>
                  <tbody>{pendientes.map((persona) => <tr key={persona.id_usuario}>
                    <td>{persona.nombres} {persona.apellidos}</td><td>{persona.correo_electronico}</td>
                    <td>{persona.rol?.nombre_rol}</td><td>{persona.especialidad?.nombre || '—'}</td>
                    <td><div className="panel-actions">
                      <button className="panel-button" disabled={ocupada === persona.id_usuario}
                        onClick={() => cambiarEstado(persona.id_usuario, 'Activo')}>Activar cuenta</button>
                      <button className="panel-button danger" disabled={ocupada === persona.id_usuario}
                        onClick={() => eliminarUsuarioInactivo(persona)}>Eliminar</button>
                    </div></td>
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
                        <div className="panel-actions">
                          <button className={`panel-button ${persona.estado === 'Activo' ? 'danger' : ''}`}
                            disabled={ocupada === persona.id_usuario || (persona.estado !== 'Activo' && !pendientes.some((pendiente) => pendiente.id_usuario === persona.id_usuario))}
                            onClick={() => cambiarEstado(persona.id_usuario, persona.estado === 'Activo' ? 'Inactivo' : 'Activo')}>
                            {persona.estado === 'Activo' ? 'Desactivar' : pendientes.some((pendiente) => pendiente.id_usuario === persona.id_usuario) ? 'Activar cuenta' : 'Registro pendiente'}
                          </button>
                          {persona.estado === 'Inactivo' && <button className="panel-button danger"
                            disabled={ocupada === persona.id_usuario}
                            onClick={() => eliminarUsuarioInactivo(persona)}>Eliminar usuario</button>}
                        </div>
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
                  <p>Los administradores tienen acceso a todas las funciones del panel, incluidas las revisiones docentes.</p>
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
                        <td>Acceso completo</td>
                        <td>{persona.estado}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>}
              </div>}
            </>
          )}
          {seccion === 'subir' && (
            <div className="panel-card">
              <p>{modoAlumno
                ? 'La obra se asociará a la especialidad elegida y quedará pendiente de revisión docente.'
                : 'Las obras institucionales o grupales se publican directamente y no requieren calificación docente.'}</p>
              <form className="panel-form" onSubmit={subirObra}>
                <label>Tipo de publicación<select value={modoCarga} onChange={(event) => {
                  setModoCarga(event.target.value);
                  setForm(nuevoFormulario());
                }}>
                  <option value="institucional">Obra institucional o grupal</option>
                  <option value="estudiante">Obra como alumno (pendiente de revisión)</option>
                </select></label>
                {modoAlumno && <label>Especialidad<select required value={form.id_especialidad} onChange={(event) => setForm({
                  ...form,
                  id_especialidad: event.target.value,
                  archivo: null,
                  portada: null,
                  técnica: '',
                  dimensiones: '',
                  detalles_especialidad: {}
                })}>
                  <option value="">Selecciona una especialidad</option>
                  {especialidades.map((especialidad) => (
                    <option key={especialidad.id_especialidad} value={especialidad.id_especialidad}>{especialidad.nombre}</option>
                  ))}
                </select></label>}
                {modoAlumno && <label>Nombre completo del autor
                  <input required maxLength="200" value={form.autor_nombre}
                    onChange={(event) => setForm({ ...form, autor_nombre: event.target.value })} />
                </label>}
                <label>Título<input required maxLength="150" value={form.título} onChange={(event) => setForm({ ...form, título: event.target.value })} /></label>
                <label>Descripción<textarea required={modoAlumno} maxLength="5000" value={form.descripción} onChange={(event) => setForm({ ...form, descripción: event.target.value })} /></label>
                {(!modoAlumno || !cargaEsMusica) && tipoArchivoObra === 'imagen' && <>
                  <label>Técnica<input required={modoAlumno} maxLength="100" value={form.técnica} onChange={(event) => setForm({ ...form, técnica: event.target.value })} /></label>
                  {modoAlumno && cargaRequiereUbicacion && <label>Ubicación<input required maxLength="150" placeholder="Ej.: ESFAP MUA, museo..." value={form.detalles_especialidad?.ubicacion || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, ubicacion: event.target.value } })} /></label>}
                  {(cargaEsPintura || cargaEsEscultura) && <label>Dimensiones<input required maxLength="50" value={form.dimensiones} onChange={(event) => setForm({ ...form, dimensiones: event.target.value })} /></label>}
                  {!modoAlumno && <label>Dimensiones<input maxLength="50" value={form.dimensiones} onChange={(event) => setForm({ ...form, dimensiones: event.target.value })} /></label>}
                  {modoAlumno && cargaEsPintura && <label>Soporte<input maxLength="100" value={form.detalles_especialidad?.soporte || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, soporte: event.target.value } })} /></label>}
                </>}
                {(cargaEsMusica || !modoAlumno) && tipoArchivoObra === 'audio' && <>
                  <label>Instrumento o voz<input required maxLength="120" value={form.detalles_especialidad?.instrumento || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, instrumento: event.target.value } })} /></label>
                  <label>Género o formato musical<input required maxLength="120" value={form.detalles_especialidad?.genero_musical || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, genero_musical: event.target.value } })} /></label>
                  <label>Duración<input required maxLength="30" value={form.detalles_especialidad?.duracion || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, duracion: event.target.value } })} /></label>
                  <label>Compositor o autor<input maxLength="150" value={form.detalles_especialidad?.compositor || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, compositor: event.target.value } })} /></label>
                </>}
                {cargaEsMusica && tipoArchivoObra === 'video' && <>
                  <label>Instrumento o voz<input required maxLength="120" value={form.detalles_especialidad?.instrumento || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, instrumento: event.target.value } })} /></label>
                  <label>Género o formato musical<input required maxLength="120" value={form.detalles_especialidad?.genero_musical || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, genero_musical: event.target.value } })} /></label>
                  <label>Duración<input required maxLength="30" value={form.detalles_especialidad?.duracion || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, duracion: event.target.value } })} /></label>
                  <label>Compositor o autor<input maxLength="150" value={form.detalles_especialidad?.compositor || ''}
                    onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, compositor: event.target.value } })} /></label>
                </>}
                <label>Año de creación<input required={modoAlumno} type="number" min="1" max={ultimoAnioValido} value={form.anio_creacion} onChange={(event) => setForm({ ...form, anio_creacion: event.target.value })} /></label>
                {modoAlumno
                  ? <p><strong>Especialidad:</strong> {especialidadCarga?.nombre || 'Selecciona la especialidad'} (revisión docente)</p>
                  : <p><strong>Tipo de obra:</strong> institucional o grupal; se publica directamente.</p>}
                <label>{modoAlumno && cargaEsMusica ? 'Audio o video de la obra' : modoAlumno ? 'Imagen de la obra' : 'Imagen, audio o video'} (máximo 100 MB)<input type="file" accept={aceptaArchivoObra} required
                  onChange={(event) => seleccionarArchivoObra(event.target.files?.[0] || null)} /></label>
                <VistaPreviaArchivo archivo={form.archivo} etiqueta="Vista previa del archivo" />
                {tipoArchivoObra === 'audio' && <>
                  <label>Imagen de portada (máximo 100 MB)<input type="file" accept="image/*" required
                    onChange={(event) => setForm({ ...form, portada: event.target.files?.[0] || null })} /></label>
                  <VistaPreviaArchivo archivo={form.portada} etiqueta="Vista previa de portada" />
                </>}
                <button className="panel-button" disabled={cargando}>{cargando ? 'Subiendo…' : 'Publicar obra'}</button>
              </form>
            </div>
          )}
          {seccion === 'editarObra' && obraEnEdicion && (
            <div className="panel-card">
              <p>{esAdministrador(usuario) && obraEnEdicion.estado_publicacion === 'Rechazado'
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
                {obraEnEdicionRequiereUbicacion && <label>Ubicación<input required maxLength="150" value={form.detalles_especialidad?.ubicacion || ''}
                  onChange={(event) => setForm({ ...form, detalles_especialidad: { ...form.detalles_especialidad, ubicacion: event.target.value } })} /></label>}
                {obraEnEdicionMusical && <>
                  <label>Cambiar audio o video (opcional)<input type="file" accept="audio/*,video/*"
                    onChange={(event) => setForm({ ...form, archivo: event.target.files?.[0] || null })} /></label>
                  <VistaPreviaArchivo archivo={form.archivo} etiqueta="Vista previa del archivo" />
                </>}
                <label>Año de creación<input type="number" min="1" max={ultimoAnioValido} value={form.anio_creacion} onChange={(event) => setForm({ ...form, anio_creacion: event.target.value })} /></label>
                {obraEnEdicionMusical
                  ? <>
                    <label>Cambiar portada (opcional)<input type="file" accept="image/*" onChange={(event) => setForm({ ...form, portada: event.target.files?.[0] || null })} /></label>
                    <VistaPreviaArchivo archivo={form.portada} etiqueta="Vista previa de portada" />
                  </>
                  : <>
                    <label>Cambiar imagen (opcional)<input type="file" accept="image/*" onChange={(event) => setForm({ ...form, archivo: event.target.files?.[0] || null })} /></label>
                    <VistaPreviaArchivo archivo={form.archivo} etiqueta="Vista previa del archivo" />
                  </>}
                <div className="panel-actions">
                  <button className="panel-button" disabled={cargando}>{cargando ? 'Guardando…' : esAdministrador(usuario) && obraEnEdicion.estado_publicacion === 'Rechazado' ? 'Guardar y reenviar' : 'Guardar cambios'}</button>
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
                <form className="panel-form panel-exhibition-form" onSubmit={guardarExposicion}>
                  <label>Título<input required maxLength="150" value={formExposicion.titulo_exposicion}
                    onChange={(event) => setFormExposicion({ ...formExposicion, titulo_exposicion: event.target.value })} /></label>
                  <label>Texto curatorial · ¿qué descubrirá el visitante?
                    <textarea required maxLength="5000" value={formExposicion.descripción}
                      placeholder="Explica el tema, el contexto y qué conexiones o ideas podrá descubrir el visitante al recorrer esta selección. No es solo una lista de obras."
                      onChange={(event) => setFormExposicion({ ...formExposicion, descripción: event.target.value })} />
                  </label>
                  <label>Pregunta para guiar el recorrido (opcional)
                    <input maxLength="300" value={formExposicion.pregunta_guia}
                      placeholder="Ej.: ¿Cómo transforma cada artista los materiales de su entorno?"
                      onChange={(event) => setFormExposicion({ ...formExposicion, pregunta_guia: event.target.value })} />
                  </label>
                  <p className="panel-form-guidance">La descripción presenta la idea de la exposición. La pregunta invita a observar, comparar y descubrir detalles mientras se recorren las obras.</p>
                  <label>Fecha de inicio<input required type="date" value={formExposicion.fecha_inicio}
                    onChange={(event) => setFormExposicion({ ...formExposicion, fecha_inicio: event.target.value })} /></label>
                  <label>Fecha de finalización<input required type="date" min={formExposicion.fecha_inicio} value={formExposicion.fecha_fin}
                    onChange={(event) => setFormExposicion({ ...formExposicion, fecha_fin: event.target.value })} /></label>
                  <fieldset className="panel-exhibition-work-catalog">
                    <legend>Elige obras publicadas</legend>
                    <p className="panel-exhibition-instructions">Selecciona las piezas que formarán parte de la exposición. Al crear un texto de sala, el visitante verá tu lectura curatorial; si lo dejas vacío, se mostrará la descripción original de la obra.</p>
                    <div className="panel-work-filters">
                      <label>Buscar por nombre o título
                        <input type="search" value={filtrosExposicion.busqueda} placeholder="Nombre del autor o título"
                          onChange={(event) => setFiltrosExposicion({ ...filtrosExposicion, busqueda: event.target.value })} />
                      </label>
                      <label>Año de creación
                        <select value={filtrosExposicion.anio}
                          onChange={(event) => setFiltrosExposicion({ ...filtrosExposicion, anio: event.target.value })}>
                          <option value="">Todos los años</option>
                          {aniosExposicion.map((anio) => <option key={anio} value={anio}>{anio}</option>)}
                        </select>
                      </label>
                      <label>Especialidad
                        <select value={filtrosExposicion.especialidad}
                          onChange={(event) => setFiltrosExposicion({ ...filtrosExposicion, especialidad: event.target.value })}>
                          <option value="">Todas las especialidades</option>
                          {especialidadesExposicion.map((especialidad) => (
                            <option key={especialidad.id} value={especialidad.id}>{especialidad.nombre}</option>
                          ))}
                        </select>
                      </label>
                      <button className="panel-button secondary" type="button"
                        onClick={() => setFiltrosExposicion({ busqueda: '', anio: '', especialidad: '' })}>Limpiar filtros</button>
                    </div>
                    {obrasPublicadas.length === 0 ? <p>No hay obras publicadas disponibles para agregar.</p> : (
                      <div className="panel-exhibition-work-grid">
                        {obrasPublicadasFiltradas.map((obra) => {
                          const seleccionada = formExposicion.obras.some((seleccion) => Number(seleccion.id_obra) === Number(obra.id_obra));
                          const nombreEspecialidad = especialidadDeObra(obra)?.nombre || 'Sin especialidad';
                          const autor = obra.autor_nombre || `${obra.estudiante?.nombres || ''} ${obra.estudiante?.apellidos || ''}`.trim() || 'Autor no especificado';
                          return (
                            <label className={`panel-exhibition-work-choice${seleccionada ? ' is-selected' : ''}`} key={obra.id_obra}>
                              <input type="checkbox" checked={seleccionada}
                                onChange={(event) => cambiarSeleccionObra(obra, event.target.checked)} />
                              <span className="panel-exhibition-work-thumb">
                                {obra.imagen_url
                                  ? <img src={obra.imagen_url} alt="" loading="lazy" />
                                  : <span>{obra.media_tipo === 'video' ? 'Video' : obra.media_tipo === 'audio' ? 'Audio' : 'Obra'}</span>}
                              </span>
                              <span className="panel-exhibition-work-info">
                                <strong>{obra.título || obra.titulo || 'Obra sin título'}</strong>
                                <span>{autor}</span>
                                <span>{nombreEspecialidad} · {obra.anio_creacion || 'Año no indicado'}</span>
                                {obra.descripción && <span className="panel-exhibition-source-description">Descripción de la obra: {obra.descripción}</span>}
                                <span>{seleccionada ? 'Incluida en la exposición' : 'Seleccionar obra'}</span>
                              </span>
                            </label>
                          );
                        })}
                        {obrasPublicadasFiltradas.length === 0 && <p>No hay obras que coincidan con los filtros seleccionados.</p>}
                      </div>
                    )}
                  </fieldset>
                  <fieldset className="panel-exhibition-order">
                    <legend>Orden y textos de sala</legend>
                    {formExposicion.obras.length === 0 ? (
                      <p>Selecciona obras para definir su orden y añadir una descripción a cada pieza.</p>
                    ) : (
                      <ol className="panel-exhibition-order-list">
                        {formExposicion.obras.map((seleccion, indice) => {
                          const obra = obraDeExposicion(seleccion.id_obra);
                          const tituloObra = obra?.título || obra?.titulo || 'Obra sin título';
                          const nombreEspecialidad = especialidadDeObra(obra)?.nombre || 'Sin especialidad';
                          const autor = obra?.autor_nombre || `${obra?.estudiante?.nombres || ''} ${obra?.estudiante?.apellidos || ''}`.trim() || 'Autor no especificado';
                          return (
                            <li className="panel-exhibition-order-item" key={seleccion.id_obra}>
                              <div className="panel-exhibition-order-heading">
                                <span className="panel-exhibition-work-thumb">
                                  {obra?.imagen_url
                                    ? <img src={obra.imagen_url} alt="" loading="lazy" />
                                    : <span>{obra?.media_tipo === 'video' ? 'Video' : obra?.media_tipo === 'audio' ? 'Audio' : 'Obra'}</span>}
                                </span>
                                <span className="panel-exhibition-order-info">
                                  <span className="panel-exhibition-position">POSICIÓN {String(indice + 1).padStart(2, '0')}</span>
                                  <strong>{tituloObra}</strong>
                                  <span>{autor}</span>
                                  <span>{nombreEspecialidad} · {obra?.anio_creacion || 'Año no indicado'}</span>
                                  {obra?.descripción && <span className="panel-exhibition-source-description">Descripción de la obra: {obra.descripción}</span>}
                                </span>
                                <span className="panel-exhibition-order-controls" aria-label={`Cambiar posición de ${tituloObra}`}>
                                  <button className="panel-button secondary" type="button" aria-label={`Mover ${tituloObra} arriba`}
                                    disabled={indice === 0} onClick={() => moverObraExposicion(indice, -1)}>↑</button>
                                  <button className="panel-button secondary" type="button" aria-label={`Mover ${tituloObra} abajo`}
                                    disabled={indice === formExposicion.obras.length - 1} onClick={() => moverObraExposicion(indice, 1)}>↓</button>
                                </span>
                              </div>
                              <label className="panel-exhibition-caption">Texto de sala · lectura curatorial (opcional)
                                <textarea maxLength="1000" value={seleccion.descripcion_exposicion}
                                  placeholder="Explica qué aporta esta pieza al tema, qué detalle conviene observar o cómo dialoga con otras obras."
                                  onChange={(event) => cambiarDescripcionObraExposicion(seleccion.id_obra, event.target.value)} />
                              </label>
                            </li>
                          );
                        })}
                      </ol>
                    )}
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
                        {obras.some((obra) => !(obra.id_especialidad || obra.estudiante?.id_especialidad)) && (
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
                    const nombreEstudiante = obra.autor_nombre || `${obra.estudiante?.apellidos || ''}, ${obra.estudiante?.nombres || ''}`.trim().replace(/^, |, $/g, '');
                    const nombreEspecialidad = especialidadDeObra(obra)?.nombre || 'Sin especialidad';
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
                        subtitulo={`${metadatos} · ${obra.tipo_obra === 'Estudiantil' ? 'Estudiantil' : 'Institucional'}`}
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
        {esAdministrador(usuario) && obraSeleccionada?.estado_publicacion === 'Pendiente' && (
          <>
            <div className="panel-form panel-review-form">
              <label>Calificación (0 a 20; mínimo 11 para aprobar)<input type="number" min="0" max="20" step="0.01"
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
