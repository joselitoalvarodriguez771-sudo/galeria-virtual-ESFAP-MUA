import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';
import models from '../models/index.js';
import { esAdministradorGeneral } from '../middlewares/autenticacion.js';

const { Obra, CategoriaObra, Usuario, Especialidad, Rol, RevisionDocente } = models;
const camposObra = [
  'id_obra', 'id_estudiante', 'id_categoria', 'título', 'descripción', 'técnica',
  'dimensiones', 'anio_creacion', 'imagen_url', 'media_url', 'media_tipo',
  'detalles_especialidad', 'estado_publicacion', 'fecha_subida'
];
const titulo = (obra) => obra.getDataValue('título');
const esAdmin = (usuario) => usuario.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin');
const adminTienePermiso = (usuario, permiso) => (
  esAdmin(usuario) &&
  (esAdministradorGeneral(usuario) || usuario.permisos?.includes(permiso))
);
const esDocente = (usuario) => /docente|profesor/i.test(usuario.rol?.nombre_rol || '');
const esEstudiante = (usuario) => /estudiante|alumno/i.test(usuario.rol?.nombre_rol || '');
const obtenerAnioCreacion = (valor) => valor ? Number(valor) : null;
const anioCreacionValido = (anio) => (
  anio === null || (Number.isInteger(anio) && anio >= 1 && anio <= new Date().getFullYear())
);

const cloudinaryConfigurado = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (cloudinaryConfigurado) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

const tipoDeArchivo = (archivo) => (
  archivo.mimetype.startsWith('audio/') ? 'audio'
    : archivo.mimetype.startsWith('video/') ? 'video'
      : 'imagen'
);

const archivosDeSolicitud = (req) => ({
  medio: req.files?.archivo?.[0] || req.file || null,
  portada: req.files?.portada?.[0] || null
});

const subirACloudinary = (archivo) => {
  if (!cloudinaryConfigurado) {
    throw new Error('Faltan CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY o CLOUDINARY_API_SECRET en el archivo .env.');
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'galeria-esfap/obras', resource_type: 'auto' },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url) return reject(new Error('Cloudinary no devolvió una URL segura para el archivo.'));
        resolve(result);
      }
    );
    stream.end(archivo.buffer);
  });
};

const obtenerDetallesEspecialidad = (body) => {
  if (!body.detalles_especialidad) return {};
  try {
    const detalles = JSON.parse(body.detalles_especialidad);
    if (!detalles || typeof detalles !== 'object' || Array.isArray(detalles)) {
      throw new Error('Los detalles deben ser un objeto.');
    }
    return detalles;
  } catch {
    throw new Error('Los datos específicos de la especialidad no tienen un formato válido.');
  }
};

const validarDatosEspecialidad = ({ especialidad, body, detalles, medio, portada, obraActual }) => {
  const nombre = String(especialidad || '').toLocaleLowerCase('es');
  const esMusica = /m[uú]sica/.test(nombre);
  const anio = obtenerAnioCreacion(body.anio_creacion);
  const descripcion = String(body.descripción || body.descripcion || '').trim();
  const tecnica = String(body.técnica || body.tecnica || '').trim();
  const dimensiones = String(body.dimensiones || '').trim();
  const valores = Object.fromEntries(Object.entries(detalles).map(([clave, valor]) => [
    clave,
    String(valor || '').trim()
  ]));

  if (!descripcion) return { error: 'Completa la descripción de la obra.' };
  if (anio === null || !anioCreacionValido(anio)) {
    return { error: 'Ingresa un año de creación válido, no posterior al año actual.' };
  }

  if (esMusica) {
    if (!valores.instrumento || !valores.genero_musical || !valores.duracion) {
      return { error: 'Para Música, completa instrumento o voz, género o formato musical y duración.' };
    }
    if (medio && !['audio', 'video'].includes(tipoDeArchivo(medio))) {
      return { error: 'En Música, el archivo principal debe ser audio o video.' };
    }
    if (portada && !portada.mimetype.startsWith('image/')) {
      return { error: 'La portada musical debe ser una imagen.' };
    }
    if (!portada && !obraActual?.imagen_url) {
      return { error: 'Selecciona una portada para el audio o video.' };
    }
    if (!medio && !obraActual?.media_url) {
      return { error: 'Selecciona el audio o video de la obra.' };
    }
    return {
      datos: {
        anio,
        descripcion,
        tecnica: tecnica || valores.genero_musical,
        dimensiones: null,
        detalles: valores,
        medioTipo: medio ? tipoDeArchivo(medio) : obraActual.media_tipo,
        esMusica: true
      }
    };
  }

  if (medio && !medio.mimetype.startsWith('image/')) {
    return { error: 'Para esta especialidad, el archivo de la obra debe ser una imagen.' };
  }
  if (portada && !portada.mimetype.startsWith('image/')) {
    return { error: 'La portada debe ser una imagen.' };
  }
  if (!tecnica) return { error: 'Completa la técnica utilizada en la obra.' };
  if (!valores.materiales) return { error: 'Completa los materiales utilizados en la obra.' };
  if (/pintura|escultura/.test(nombre) && !dimensiones) {
    return { error: 'Las obras de Pintura y Escultura requieren sus dimensiones.' };
  }
  if (!(medio || portada) && !obraActual?.imagen_url) {
    return { error: 'Selecciona una imagen para la obra.' };
  }
  return {
    datos: {
      anio,
      descripcion,
      tecnica,
      dimensiones: dimensiones || null,
      detalles: valores,
      medioTipo: 'imagen',
      esMusica: false
    }
  };
};

export const obtenerCategorias = async (_req, res) => {
  try {
    for (const nombre_categoria of ['Obras de estudiantes', 'Institucional', 'Histórica', 'Grupal']) {
      await CategoriaObra.findOrCreate({ where: { nombre_categoria }, defaults: { descripcion: null, id_creador: null } });
    }
    return res.json(await CategoriaObra.findAll({
      attributes: ['id_categoria', 'nombre_categoria', 'descripcion'],
      order: [['nombre_categoria', 'ASC']]
    }));
  } catch (error) {
    console.error('Error al obtener categorías de obras:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar las categorías de obras.' });
  }
};

const incluirObra = [
  { model: Usuario, as: 'estudiante', attributes: ['id_usuario', 'nombres', 'apellidos', 'id_especialidad'], include: [{ model: Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] }] },
  { model: CategoriaObra, as: 'categoria', attributes: ['id_categoria', 'nombre_categoria'] },
  { model: RevisionDocente, as: 'revisiones', attributes: ['id_revision', 'estado_evaluacion', 'observaciones', 'calificacion', 'fecha_revision'], include: [{ model: Usuario, as: 'docente', attributes: ['id_usuario', 'nombres', 'apellidos'] }] }
];

const incluirObraPublica = [
  { model: Usuario, as: 'estudiante', attributes: ['id_usuario', 'nombres', 'apellidos', 'id_especialidad'], include: [{ model: Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] }] },
  { model: CategoriaObra, as: 'categoria', attributes: ['id_categoria', 'nombre_categoria'] },
  { model: RevisionDocente, as: 'revisiones', attributes: ['estado_evaluacion', 'calificacion', 'fecha_revision'] }
];

export const obtenerObrasPublicas = async (_req, res) => {
  try {
    const obras = await Obra.findAll({
      where: { estado_publicacion: 'Publicado' },
      attributes: camposObra,
      include: incluirObraPublica,
      order: [['fecha_subida', 'DESC']]
    });
    const obrasConCalificacion = obras.map((obra) => {
      const datos = obra.toJSON();
      const revisionAprobada = (datos.revisiones || [])
        .filter((revision) => revision.estado_evaluacion === 'Aprobado' && revision.calificacion !== null)
        .sort((a, b) => new Date(b.fecha_revision) - new Date(a.fecha_revision))[0];
      delete datos.revisiones;
      return {
        datos: { ...datos, titulo: titulo(obra) },
        calificacion: revisionAprobada ? Number(revisionAprobada.calificacion) : null
      };
    });
    const idsDestacados = new Set(obrasConCalificacion
      .filter(({ calificacion }) => calificacion !== null)
      .sort((a, b) => b.calificacion - a.calificacion)
      .slice(0, 8)
      .map(({ datos }) => datos.id_obra));
    return res.json(obrasConCalificacion.map(({ datos }) => ({
      ...datos,
      destacada: idsDestacados.has(datos.id_obra)
    })));
  } catch (error) {
    console.error('Error al obtener obras públicas:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar las obras públicas.' });
  }
};

export const obtenerObras = async (req, res) => {
  try {
    if (!esAdmin(req.usuario) && !esDocente(req.usuario) && !esEstudiante(req.usuario)) {
      return res.status(403).json({ mensaje: 'Tu rol no puede consultar estas obras.' });
    }
    if (esAdmin(req.usuario) && req.usuario.permisos != null && ![
      'obras.consultar', 'obras.subir', 'obras.editar', 'obras.publicar'
    ].some((permiso) => adminTienePermiso(req.usuario, permiso))) {
      return res.status(403).json({ mensaje: 'No tienes permisos para consultar las obras.' });
    }
    const where = {};
    if (esEstudiante(req.usuario)) where.id_estudiante = req.usuario.id_usuario;
    const obras = await Obra.findAll({ where, attributes: camposObra, include: incluirObra, order: [['fecha_subida', 'DESC']] });
    const visibles = esDocente(req.usuario)
      ? obras.filter((obra) => Number(obra.estudiante?.id_especialidad) === Number(req.usuario.id_especialidad))
      : obras;
    return res.json(visibles.map((obra) => ({ ...obra.toJSON(), titulo: titulo(obra) })));
  } catch (error) {
    console.error('Error al obtener obras:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar las obras.' });
  }
};

export const crearObra = async (req, res) => {
  try {
    const usuario = req.usuario;
    const admin = esAdmin(usuario);
    if (!admin && !esEstudiante(usuario)) {
      return res.status(403).json({ mensaje: 'Solo estudiantes y administradores pueden subir obras.' });
    }
    if (admin && !adminTienePermiso(usuario, 'obras.subir')) {
      return res.status(403).json({ mensaje: 'No tienes permiso para subir obras.' });
    }
    const { medio, portada } = archivosDeSolicitud(req);
    const tituloObra = String(req.body.título || req.body.titulo || '').trim();
    if (!tituloObra || tituloObra.length > 150) {
      return res.status(400).json({ mensaje: 'El título de la obra es obligatorio y debe tener como máximo 150 caracteres.' });
    }
    let categoria;
    if (admin) {
      const id_categoria = Number(req.body.id_categoria);
      if (!Number.isInteger(id_categoria) || id_categoria < 1) {
        return res.status(400).json({ mensaje: 'Selecciona una categoría válida para la obra institucional.' });
      }
      categoria = await CategoriaObra.findByPk(id_categoria);
      if (!categoria) return res.status(400).json({ mensaje: 'La categoría seleccionada no existe.' });
    } else {
      if (!usuario.id_especialidad) {
        return res.status(400).json({ mensaje: 'Tu cuenta no tiene una especialidad asignada. Contacta con un administrador.' });
      }
      [categoria] = await CategoriaObra.findOrCreate({
        where: { nombre_categoria: 'Obras de estudiantes' },
        defaults: { descripcion: null, id_creador: null }
      });
    }
    if (admin && !/institucional|hist[oó]rica|grupal/i.test(categoria.nombre_categoria)) {
      return res.status(400).json({ mensaje: 'Las obras del administrador deben ser institucionales, históricas o grupales.' });
    }
    let datosEspecialidad = {
      anio: obtenerAnioCreacion(req.body.anio_creacion),
      descripcion: String(req.body.descripción || req.body.descripcion || '').trim() || null,
      tecnica: String(req.body.técnica || req.body.tecnica || '').trim() || null,
      dimensiones: String(req.body.dimensiones || '').trim() || null,
      detalles: {},
      medioTipo: medio ? tipoDeArchivo(medio) : 'imagen',
      esMusica: medio ? tipoDeArchivo(medio) !== 'imagen' : false
    };
    let archivoPortada;
    let archivoMedio;
    if (admin) {
      archivoMedio = medio && tipoDeArchivo(medio) !== 'imagen' ? medio : null;
      archivoPortada = portada || (archivoMedio ? null : medio);
      if (!archivoPortada) return res.status(400).json({ mensaje: 'Selecciona una imagen para la obra.' });
      if (archivoMedio && !portada) {
        return res.status(400).json({ mensaje: 'Selecciona también una portada para el audio o video.' });
      }
      if (portada && !portada.mimetype.startsWith('image/')) {
        return res.status(400).json({ mensaje: 'La portada debe ser una imagen.' });
      }
      if (!anioCreacionValido(datosEspecialidad.anio)) {
        return res.status(400).json({ mensaje: 'El año de creación no puede ser posterior al año actual.' });
      }
      if (req.body.detalles_especialidad) {
        datosEspecialidad.detalles = obtenerDetallesEspecialidad(req.body);
      }
    } else {
      let detalles;
      try {
        detalles = obtenerDetallesEspecialidad(req.body);
      } catch (error) {
        return res.status(400).json({ mensaje: error.message });
      }
      const especialidad = usuario.especialidad?.nombre;
      const validacion = validarDatosEspecialidad({
        especialidad, body: req.body, detalles, medio, portada
      });
      if (validacion.error) return res.status(400).json({ mensaje: validacion.error });
      datosEspecialidad = validacion.datos;
      archivoMedio = datosEspecialidad.esMusica ? medio : null;
      archivoPortada = datosEspecialidad.esMusica ? portada : (portada || medio);
    }
    const [subidaPortada, subidaMedio] = await Promise.all([
      archivoPortada ? subirACloudinary(archivoPortada) : Promise.resolve(null),
      archivoMedio ? subirACloudinary(archivoMedio) : Promise.resolve(null)
    ]);
    const obra = await Obra.create({
      id_estudiante: usuario.id_usuario,
      id_categoria: categoria.id_categoria,
      título: tituloObra,
      descripción: datosEspecialidad.descripcion,
      técnica: datosEspecialidad.tecnica,
      dimensiones: datosEspecialidad.dimensiones,
      anio_creacion: datosEspecialidad.anio,
      imagen_url: subidaPortada.secure_url,
      media_url: subidaMedio?.secure_url || null,
      media_tipo: subidaMedio ? datosEspecialidad.medioTipo : 'imagen',
      detalles_especialidad: datosEspecialidad.detalles,
      estado_publicacion: admin ? 'Publicado' : 'Pendiente'
    });
    const creada = await Obra.findByPk(obra.id_obra, { attributes: camposObra, include: incluirObra });
    return res.status(201).json({
      mensaje: admin ? 'Obra institucional publicada.' : 'Obra enviada al docente de tu especialidad para revisión.',
      obra: { ...creada.toJSON(), titulo: titulo(creada) }
    });
  } catch (error) {
    console.error('Error al guardar la obra:', error);
    return res.status(500).json({ mensaje: 'No se pudo guardar la obra. Verifica la configuración de Cloudinary e inténtalo nuevamente.' });
  }
};

export const reenviarObra = async (req, res) => {
  try {
    const administradorGeneral = esAdministradorGeneral(req.usuario);
    if (!esEstudiante(req.usuario) && !administradorGeneral) {
      return res.status(403).json({ mensaje: 'Solo un estudiante puede corregir y reenviar su obra.' });
    }
    const obra = await Obra.findByPk(req.params.id, {
      include: [{ model: Usuario, as: 'estudiante', include: [{ model: Especialidad, as: 'especialidad' }] }]
    });
    if (!obra) return res.status(404).json({ mensaje: 'Obra no encontrada.' });
    if ((!administradorGeneral && Number(obra.id_estudiante) !== Number(req.usuario.id_usuario)) ||
        obra.estado_publicacion !== 'Rechazado') {
      return res.status(403).json({ mensaje: 'Solo puedes corregir tus propias obras rechazadas.' });
    }

    const tituloObra = String(req.body.título || req.body.titulo || '').trim();
    if (!tituloObra || tituloObra.length > 150) {
      return res.status(400).json({ mensaje: 'El título de la obra es obligatorio y debe tener como máximo 150 caracteres.' });
    }
    const { medio, portada } = archivosDeSolicitud(req);
    let detalles;
    try {
      detalles = obtenerDetallesEspecialidad(req.body);
    } catch (error) {
      return res.status(400).json({ mensaje: error.message });
    }
    const validacion = validarDatosEspecialidad({
      especialidad: obra.estudiante?.especialidad?.nombre,
      body: req.body,
      detalles,
      medio,
      portada,
      obraActual: obra
    });
    if (validacion.error) return res.status(400).json({ mensaje: validacion.error });
    const { datos } = validacion;
    const archivoPortada = datos.esMusica ? portada : (portada || medio);
    const archivoMedio = datos.esMusica ? medio : null;
    const [subidaPortada, subidaMedio] = await Promise.all([
      archivoPortada ? subirACloudinary(archivoPortada) : Promise.resolve(null),
      archivoMedio ? subirACloudinary(archivoMedio) : Promise.resolve(null)
    ]);
    const transaction = await Obra.sequelize.transaction();
    try {
      await obra.update({
        título: tituloObra,
        descripción: datos.descripcion,
        técnica: datos.tecnica,
        dimensiones: datos.dimensiones,
        anio_creacion: datos.anio,
        detalles_especialidad: datos.detalles,
        ...(subidaPortada ? { imagen_url: subidaPortada.secure_url } : {}),
        ...(subidaMedio ? { media_url: subidaMedio.secure_url } : {}),
        media_tipo: datos.esMusica ? datos.medioTipo : 'imagen',
        estado_publicacion: 'Pendiente'
      }, { transaction });
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
    return res.json({ mensaje: 'Obra corregida y enviada nuevamente al docente.' });
  } catch (error) {
    console.error('Error al reenviar la obra:', error);
    return res.status(500).json({ mensaje: 'No se pudo reenviar la obra. Verifica la configuración de Cloudinary e inténtalo nuevamente.' });
  }
};

export const actualizarObraEstudiante = async (req, res) => {
  try {
    if (!esEstudiante(req.usuario)) {
      return res.status(403).json({ mensaje: 'Solo un estudiante puede editar sus obras pendientes.' });
    }
    const obra = await Obra.findByPk(req.params.id, {
      include: [{
        model: Usuario,
        as: 'estudiante',
        include: [{ model: Especialidad, as: 'especialidad' }]
      }]
    });
    if (!obra) return res.status(404).json({ mensaje: 'Obra no encontrada.' });
    if (Number(obra.id_estudiante) !== Number(req.usuario.id_usuario)) {
      return res.status(403).json({ mensaje: 'Solo puedes editar tus propias obras.' });
    }
    if (obra.estado_publicacion !== 'Pendiente') {
      return res.status(409).json({ mensaje: 'Solo puedes editar obras pendientes desde esta opción. Las rechazadas deben corregirse y reenviarse.' });
    }

    const tituloObra = String(req.body.título || req.body.titulo || '').trim();
    if (!tituloObra || tituloObra.length > 150) {
      return res.status(400).json({ mensaje: 'El título de la obra es obligatorio y debe tener como máximo 150 caracteres.' });
    }
    let detalles;
    try {
      detalles = obtenerDetallesEspecialidad(req.body);
    } catch (error) {
      return res.status(400).json({ mensaje: error.message });
    }
    const { medio, portada } = archivosDeSolicitud(req);
    const validacion = validarDatosEspecialidad({
      especialidad: obra.estudiante?.especialidad?.nombre,
      body: req.body,
      detalles,
      medio,
      portada,
      obraActual: obra
    });
    if (validacion.error) return res.status(400).json({ mensaje: validacion.error });
    const { datos } = validacion;
    const archivoPortada = datos.esMusica ? portada : (portada || medio);
    const archivoMedio = datos.esMusica ? medio : null;
    const [subidaPortada, subidaMedio] = await Promise.all([
      archivoPortada ? subirACloudinary(archivoPortada) : Promise.resolve(null),
      archivoMedio ? subirACloudinary(archivoMedio) : Promise.resolve(null)
    ]);

    await obra.update({
      título: tituloObra,
      descripción: datos.descripcion,
      técnica: datos.tecnica,
      dimensiones: datos.dimensiones,
      anio_creacion: datos.anio,
      detalles_especialidad: datos.detalles,
      ...(subidaPortada ? { imagen_url: subidaPortada.secure_url } : {}),
      ...(subidaMedio ? { media_url: subidaMedio.secure_url } : {}),
      media_tipo: datos.esMusica ? datos.medioTipo : 'imagen'
    });
    return res.json({ mensaje: 'Obra actualizada. Sigue pendiente de revisión docente.' });
  } catch (error) {
    console.error('Error al editar obra pendiente:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar la obra pendiente.' });
  }
};

export const eliminarObra = async (req, res) => {
  try {
    const administrador = esAdmin(req.usuario);
    const estudiante = esEstudiante(req.usuario);
    if (!administrador && !estudiante) {
      return res.status(403).json({ mensaje: 'No tienes permiso para eliminar obras.' });
    }
    if (administrador && !adminTienePermiso(req.usuario, 'obras.eliminar')) {
      return res.status(403).json({ mensaje: 'No tienes permiso para eliminar obras.' });
    }

    const obra = await Obra.findByPk(req.params.id);
    if (!obra) return res.status(404).json({ mensaje: 'Obra no encontrada.' });
    if (estudiante && Number(obra.id_estudiante) !== Number(req.usuario.id_usuario)) {
      return res.status(403).json({ mensaje: 'Solo puedes eliminar tus propias obras.' });
    }
    if (estudiante && !['Pendiente', 'Rechazado'].includes(obra.estado_publicacion)) {
      return res.status(409).json({ mensaje: 'Solo puedes eliminar obras pendientes o rechazadas.' });
    }

    await obra.destroy();
    return res.json({ mensaje: 'Obra eliminada.' });
  } catch (error) {
    console.error('Error al eliminar obra:', error);
    return res.status(500).json({ mensaje: 'No se pudo eliminar la obra.' });
  }
};

export const actualizarObra = async (req, res) => {
  try {
    if (!esAdmin(req.usuario)) {
      return res.status(403).json({ mensaje: 'Solo un administrador puede editar obras desde este panel.' });
    }
    const obra = await Obra.findByPk(req.params.id, {
      include: [{
        model: Usuario,
        as: 'estudiante',
        include: [{ model: Especialidad, as: 'especialidad' }]
      }]
    });
    if (!obra) return res.status(404).json({ mensaje: 'Obra no encontrada.' });

    const tituloObra = String(req.body.título || req.body.titulo || '').trim();
    if (!tituloObra || tituloObra.length > 150) {
      return res.status(400).json({ mensaje: 'El título de la obra es obligatorio y debe tener como máximo 150 caracteres.' });
    }
    const anio = obtenerAnioCreacion(req.body.anio_creacion);
    if (!anioCreacionValido(anio)) {
      return res.status(400).json({ mensaje: 'El año de creación no puede ser posterior al año actual.' });
    }
    const { medio, portada } = archivosDeSolicitud(req);
    const especialidad = obra.estudiante?.especialidad;
    const esMusica = /m[uú]sica/i.test(especialidad?.nombre || '');
    const archivoPortada = portada || (!esMusica && medio?.mimetype.startsWith('image/') ? medio : null);
    const archivoMedio = esMusica && medio && tipoDeArchivo(medio) !== 'imagen' ? medio : null;
    if (medio && !esMusica && !medio.mimetype.startsWith('image/')) {
      return res.status(400).json({ mensaje: 'Para esta especialidad, el archivo de la obra debe ser una imagen.' });
    }
    if (archivoPortada && !archivoPortada.mimetype.startsWith('image/')) {
      return res.status(400).json({ mensaje: 'La portada debe ser una imagen.' });
    }
    if (esMusica && medio && !archivoMedio) {
      return res.status(400).json({ mensaje: 'En Música, el archivo principal debe ser audio o video.' });
    }
    let detalles = obra.detalles_especialidad || {};
    if (req.body.detalles_especialidad) {
      try {
        detalles = obtenerDetallesEspecialidad(req.body);
      } catch (error) {
        return res.status(400).json({ mensaje: error.message });
      }
    }
    const [subidaPortada, subidaMedio] = await Promise.all([
      archivoPortada ? subirACloudinary(archivoPortada) : Promise.resolve(null),
      archivoMedio ? subirACloudinary(archivoMedio) : Promise.resolve(null)
    ]);
    await obra.update({
      título: tituloObra,
      descripción: String(req.body.descripción || req.body.descripcion || '').trim() || null,
      técnica: String(req.body.técnica || req.body.tecnica || '').trim() || null,
      dimensiones: String(req.body.dimensiones || '').trim() || null,
      anio_creacion: anio,
      detalles_especialidad: detalles,
      ...(subidaPortada ? { imagen_url: subidaPortada.secure_url } : {}),
      ...(subidaMedio ? { media_url: subidaMedio.secure_url, media_tipo: tipoDeArchivo(archivoMedio) } : {})
    });
    const actualizada = await Obra.findByPk(obra.id_obra, { attributes: camposObra, include: incluirObra });
    return res.json({
      mensaje: 'Obra actualizada.',
      obra: { ...actualizada.toJSON(), titulo: titulo(actualizada) }
    });
  } catch (error) {
    console.error('Error al actualizar la obra:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar la obra.' });
  }
};

export const revisarObra = async (req, res) => {
  try {
    const administradorGeneral = esAdministradorGeneral(req.usuario);
    if (!esDocente(req.usuario) && !administradorGeneral) {
      return res.status(403).json({ mensaje: 'Solo un docente o el administrador general puede revisar esta obra.' });
    }
    const estado = req.body.estado_evaluacion;
    if (!['Aprobado', 'Rechazado'].includes(estado)) {
      return res.status(400).json({ mensaje: 'La revisión debe ser Aprobado o Rechazado.' });
    }
    const obra = await Obra.findByPk(req.params.id, { include: [{ model: Usuario, as: 'estudiante' }] });
    if (!obra) return res.status(404).json({ mensaje: 'Obra no encontrada.' });
    if (obra.estado_publicacion !== 'Pendiente' ||
        (!administradorGeneral && obra.estudiante.id_especialidad !== req.usuario.id_especialidad)) {
      return res.status(403).json({ mensaje: 'La obra no está pendiente o no corresponde a tu especialidad.' });
    }
    const calificacion = req.body.calificacion === null || req.body.calificacion === '' || req.body.calificacion === undefined
      ? null
      : Number(req.body.calificacion);
    if (calificacion !== null && !Number.isFinite(calificacion)) {
      return res.status(400).json({ mensaje: 'Ingresar una nota válida.' });
    }
    if (calificacion > 20) {
      return res.status(400).json({ mensaje: 'La nota máxima es 20.' });
    }
    if (calificacion < 0) {
      return res.status(400).json({ mensaje: 'La nota no puede ser menor que 0.' });
    }
    const transaction = await Obra.sequelize.transaction();
    try {
      await RevisionDocente.create({
        id_obra: obra.id_obra,
        id_docente: req.usuario.id_usuario,
        estado_evaluacion: estado,
        observaciones: String(req.body.observaciones || '').trim() || null,
        calificacion
      }, { transaction });
      await obra.update({
        estado_publicacion: estado === 'Aprobado' ? 'Publicado' : 'Rechazado'
      }, { transaction });
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
    return res.json({ mensaje: estado === 'Aprobado' ? 'Obra aprobada y publicada en la galería.' : 'Obra rechazada.' });
  } catch (error) {
    console.error('Error al revisar la obra:', error);
    return res.status(500).json({ mensaje: 'No se pudo guardar la revisión.' });
  }
};

export const actualizarEstadoObra = async (req, res) => {
  try {
    if (!esAdmin(req.usuario)) return res.status(403).json({ mensaje: 'Solo un administrador puede moderar obras.' });
    const { estado_publicacion } = req.body;
    if (!['Pendiente', 'Publicado', 'Rechazado'].includes(estado_publicacion)) {
      return res.status(400).json({ mensaje: 'Estado de publicación inválido.' });
    }
    const obra = await Obra.findByPk(req.params.id);
    if (!obra) return res.status(404).json({ mensaje: 'Obra no encontrada.' });
    obra.estado_publicacion = estado_publicacion;
    await obra.save();
    return res.json({ mensaje: 'Estado de la obra actualizado.' });
  } catch (error) {
    console.error('Error al moderar la obra:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar el estado de la obra.' });
  }
};
