import { useEffect, useRef } from 'react';
import VideoReproductor, { VideoVistaPrevia } from './VideoReproductor';

const tituloObra = (obra) => obra.título || obra.titulo || 'Obra sin título';
const descripcionObra = (obra) => obra.descripción || obra.descripcion || 'Sin descripción';
const etiquetaDetalle = (clave) => ({
  ubicacion: 'Ubicación',
  soporte: 'Soporte',
  instrumento: 'Instrumento o voz',
  genero_musical: 'Género o formato musical',
  duracion: 'Duración',
  compositor: 'Compositor o autor'
}[clave] || clave);
const etiquetaTipoObra = (obra) => (
  obra.tipo_obra === 'Estudiantil'
    ? obra.especialidad?.nombre || obra.estudiante?.especialidad?.nombre || 'Obra estudiantil'
    : 'Obra institucional'
);

export function VistaPreviaArchivo({ archivo, etiqueta = 'Archivo seleccionado' }) {
  const mediaRef = useRef(null);
  const tipo = archivo?.type?.startsWith('video/')
    ? 'video'
    : archivo?.type?.startsWith('audio/') ? 'audio' : 'imagen';

  useEffect(() => {
    const mediaElement = mediaRef.current;
    if (!archivo || !mediaElement) return undefined;
    const objectUrl = URL.createObjectURL(archivo);
    mediaElement.src = objectUrl;
    if (tipo !== 'imagen') mediaElement.load();
    return () => {
      URL.revokeObjectURL(objectUrl);
      mediaElement.removeAttribute('src');
    };
  }, [archivo, tipo]);

  if (!archivo) return null;

  return (
    <figure className="panel-file-preview">
      <figcaption>{etiqueta}: {archivo.name}</figcaption>
      {tipo === 'video'
        ? <video ref={mediaRef} controls preload="metadata">Tu navegador no puede reproducir este video.</video>
        : tipo === 'audio'
          ? <audio ref={mediaRef} controls preload="metadata">Tu navegador no puede reproducir este audio.</audio>
          : <img ref={mediaRef} alt={`Vista previa de ${archivo.name}`} />}
    </figure>
  );
}

export function PanelObraCard({ obra, subtitulo, children, onOpen }) {
  return (
    <article className="panel-card panel-work-card">
      <button
        className="panel-art-trigger"
        type="button"
        aria-label={`Ver detalles de ${tituloObra(obra)}`}
        onClick={onOpen}
      >
        <span className="panel-art-frame">
          {obra.media_tipo === 'video' && obra.media_url
            ? <VideoVistaPrevia className="panel-art-image" src={obra.media_url} />
            : obra.imagen_url
            ? <img className="panel-art-image" src={obra.imagen_url} alt={tituloObra(obra)} loading="lazy" />
            : <span className="panel-media-placeholder">Video disponible</span>}
          {obra.media_tipo && obra.media_tipo !== 'imagen' && (
            <span className="panel-media-badge">{obra.media_tipo === 'audio' ? 'Incluye audio' : 'Incluye video'}</span>
          )}
          <span className="panel-art-trigger-label">Ver detalles</span>
        </span>
      </button>
      <div className="panel-work-summary">
        <div>
          <h2>{tituloObra(obra)}</h2>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        {children}
      </div>
    </article>
  );
}

export function PanelObraModal({ obra, onClose, children }) {
  useEffect(() => {
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [onClose]);

  if (!obra) return null;

  const autor = obra.autor_nombre || (obra.estudiante
    ? `${obra.estudiante.nombres || ''} ${obra.estudiante.apellidos || ''}`.trim()
    : 'No especificado');

  return (
    <div className="panel-modal-overlay" role="dialog" aria-modal="true" aria-label={`Detalles de ${tituloObra(obra)}`} onClick={onClose}>
      <button className="panel-modal-close" type="button" aria-label="Cerrar detalles" onClick={onClose}>×</button>
      <div className="panel-modal-content" onClick={(event) => event.stopPropagation()}>
        <div className="panel-modal-art-frame">
          {obra.media_tipo === 'video' && obra.media_url
            ? <VideoReproductor className="panel-modal-video" poster={obra.imagen_url} src={obra.media_url} />
            : obra.imagen_url
            ? <img src={obra.imagen_url} alt={tituloObra(obra)} />
            : <span className="panel-media-placeholder">Video disponible</span>}
        </div>
        <div className="panel-modal-details">
          <p className="panel-modal-eyebrow">{etiquetaTipoObra(obra)}</p>
          <h2>{tituloObra(obra)}</h2>
          <p className="panel-modal-description">{descripcionObra(obra)}</p>
          <dl className="panel-modal-metadata">
            <div><dt>Autor</dt><dd>{autor}</dd></div>
            <div><dt>Especialidad</dt><dd>{obra.especialidad?.nombre || obra.estudiante?.especialidad?.nombre || 'No especificada'}</dd></div>
            <div><dt>Estado</dt><dd>{obra.estado_publicacion || 'No especificado'}</dd></div>
            {obra.técnica && <div><dt>{obra.media_tipo === 'audio' || obra.media_tipo === 'video' ? 'Género o formato' : 'Técnica'}</dt><dd>{obra.técnica}</dd></div>}
            {obra.dimensiones && <div><dt>Dimensiones</dt><dd>{obra.dimensiones}</dd></div>}
            <div><dt>Año</dt><dd>{obra.anio_creacion || 'No especificado'}</dd></div>
            <div><dt>Enviada</dt><dd>{String(obra.fecha_subida || '').slice(0, 10) || 'No especificada'}</dd></div>
            {Object.entries(obra.detalles_especialidad || {}).filter(([clave, valor]) => (
              clave.toLocaleLowerCase('es') !== 'materiales' && valor
            )).map(([clave, valor]) => (
              <div key={clave}><dt>{etiquetaDetalle(clave)}</dt><dd>{valor}</dd></div>
            ))}
          </dl>
          {obra.media_url && obra.media_tipo === 'audio' && (
            <audio className="panel-media-player" controls preload="metadata" src={obra.media_url}>
              Tu navegador no puede reproducir este audio.
            </audio>
          )}
          {obra.revisiones?.map((revision) => (
            <div className="panel-modal-review" key={revision.id_revision}>
              <strong>Revisión · {revision.estado_evaluacion}</strong>
              {revision.calificacion !== null && <span>Calificación: {revision.calificacion}</span>}
              {revision.observaciones && <p>{revision.observaciones}</p>}
            </div>
          ))}
          {children}
        </div>
      </div>
    </div>
  );
}