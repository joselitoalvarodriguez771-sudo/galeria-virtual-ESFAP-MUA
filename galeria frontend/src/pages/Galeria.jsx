import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Header from '../components/Header';
import VideoReproductor, { VideoVistaPrevia } from '../components/VideoReproductor';
import SiteFooter from '../components/SiteFooter';
import { getEspecialidadesApi, getObrasPublicasApi } from '../services/api';
import artesVisualesCover from '../imgs/imagen artes visuales.png';
import artesVisualesFondo from '../imgs/artes vis  fondo.jpg';
import esculturaCover from '../imgs/imagen escultura.png';
import esculturaFondo from '../imgs/escultura fondo.jpg';
import musicaCover from '../imgs/imagen musica.jpg';
import musicaFondo from '../imgs/fondo musica.png';
import identidadCover from '../imgs/otra identidad.jpg';
import pinturaCover from '../imgs/imagen pintura.jpg';
import pinturaFondo from '../imgs/fondo pintura.jpg';
import texturaArte from '../imgs/textura 2.png';
import '../styles/HomePublic.css';
import '../styles/GalleryPages.css';

const imagenesEspecialidad = [
  { patron: /m[uú]sica/i, imagen: musicaCover, fondo: musicaFondo },
  { patron: /escultura/i, imagen: esculturaCover, fondo: esculturaFondo },
  { patron: /pintura/i, imagen: pinturaCover, fondo: pinturaFondo },
  { patron: /artes? visuales/i, imagen: artesVisualesCover, fondo: artesVisualesFondo }
];

const especialidadesIniciales = [
  { id_especialidad: 1, nombre: 'Música' },
  { id_especialidad: 2, nombre: 'Artes Visuales' },
  { id_especialidad: 3, nombre: 'Pintura' },
  { id_especialidad: 4, nombre: 'Escultura' }
];

const imagenesEspecialidadRespaldo = imagenesEspecialidad;
const etiquetaTipoObra = (obra) => (
  obra.tipo_obra === 'Estudiantil'
    ? obra.especialidad?.nombre || obra.estudiante?.especialidad?.nombre || 'Obra de estudiante'
    : 'Obra institucional'
);

const obtenerRecursosEspecialidad = (nombre, indice) => (
  imagenesEspecialidad.find(({ patron }) => patron.test(nombre)) ||
  imagenesEspecialidadRespaldo[indice % imagenesEspecialidadRespaldo.length]
);

function CarruselDestacadas({ obras, onSeleccionarObra }) {
  const [indiceActual, setIndiceActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const inicioArrastre = useRef(null);

  useEffect(() => {
    if (obras.length < 2 || pausado || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame;
    const girar = () => {
      setIndiceActual((indice) => (indice + 0.0025) % obras.length);
      frame = window.requestAnimationFrame(girar);
    };
    frame = window.requestAnimationFrame(girar);
    return () => window.cancelAnimationFrame(frame);
  }, [obras.length, pausado]);

  const mover = (direccion) => {
    setIndiceActual((indice) => (indice + direccion + obras.length) % obras.length);
  };

  const obtenerDesplazamiento = (indice) => {
    let desplazamiento = indice - indiceActual;
    if (desplazamiento > obras.length / 2) desplazamiento -= obras.length;
    if (desplazamiento < -obras.length / 2) desplazamiento += obras.length;
    return desplazamiento;
  };

  const iniciarArrastre = (event) => {
    if (event.target.closest('button')) return;
    inicioArrastre.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
    setPausado(true);
  };

  const finalizarArrastre = (event) => {
    if (inicioArrastre.current === null) return;
    const diferencia = event.clientX - inicioArrastre.current;
    if (Math.abs(diferencia) > 45) mover(diferencia < 0 ? 1 : -1);
    inicioArrastre.current = null;
    setPausado(false);
  };

  if (!obras.length) return null;

  return (
    <div
      className="featured-carousel"
      aria-label="Carrusel de obras destacadas"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          mover(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      onPointerDown={iniciarArrastre}
      onPointerUp={finalizarArrastre}
      onPointerCancel={() => {
        inicioArrastre.current = null;
        setPausado(false);
      }}
    >
      <div className="featured-carousel-stage">
        {obras.map((obra, indice) => {
          const desplazamiento = obtenerDesplazamiento(indice);
          const distancia = Math.abs(desplazamiento);
          const esActiva = distancia < 0.5;
          const escala = esActiva ? 1 : Math.max(0.58, 1 - distancia * 0.14);
          const posicionX = desplazamiento * 235;
          const posicionY = Math.pow(distancia, 1.4) * 30;
          const posicionZ = 80 - distancia * 90;
          const rotacion = desplazamiento * 8;

          return (
            <button
              className={`featured-artwork${esActiva ? ' is-active' : ''}`}
              key={obra.id_obra}
              type="button"
              aria-label={esActiva ? `Ver detalles de ${obra.titulo}` : `Mostrar ${obra.titulo}`}
              aria-current={esActiva ? 'true' : undefined}
              onClick={() => {
                if (esActiva) onSeleccionarObra(obra);
                else setIndiceActual(indice);
              }}
              style={{
                zIndex: 20 - Math.round(distancia),
                opacity: Math.max(0, 1 - distancia / 3.5),
                pointerEvents: distancia > 3 ? 'none' : 'auto',
                transform: `translate3d(${posicionX.toFixed(1)}px, ${posicionY.toFixed(1)}px, ${posicionZ.toFixed(1)}px) rotateZ(${rotacion.toFixed(2)}deg) scale(${escala.toFixed(3)})`
              }}
            >
              {obra.media_tipo === 'video' && obra.media_url
                ? <VideoVistaPrevia src={obra.media_url} className="featured-artwork-image" />
                : obra.imagen_url
                ? <img src={obra.imagen_url} alt="" className="featured-artwork-image" />
                : <span className="featured-artwork-placeholder">Video</span>}
              <span className="featured-artwork-details">
                <strong>{obra.titulo}</strong>
                <span>{obra.especialidad?.nombre || obra.estudiante?.especialidad?.nombre || 'Colección ESFAP MUA'}</span>
              </span>
            </button>
          );
        })}
      </div>
      {obras.length > 1 && (
        <div className="featured-carousel-controls" aria-label="Controles del carrusel">
          <button type="button" aria-label="Obra destacada anterior" onClick={() => mover(-1)}>←</button>
          <span>{String(Math.round(indiceActual) % obras.length + 1).padStart(2, '0')} / {String(obras.length).padStart(2, '0')}</span>
          <button type="button" aria-label="Siguiente obra destacada" onClick={() => mover(1)}>→</button>
        </div>
      )}
      <p className="featured-carousel-hint">Selecciona una obra para ver sus detalles</p>
    </div>
  );
}

export default function Galeria() {
  const { pathname } = useLocation();
  const { idEspecialidad } = useParams();
  const ruta = pathname.split('/').filter(Boolean)[1] || 'inicio';
  const [obras, setObras] = useState([]);
  const [especialidades, setEspecialidades] = useState(especialidadesIniciales);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [filtroAnio, setFiltroAnio] = useState('');
  const [filtroEspecialidad, setFiltroEspecialidad] = useState('');
  const [filtroTipoObra, setFiltroTipoObra] = useState('');
  const [filtroTecnica, setFiltroTecnica] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [ordenObras, setOrdenObras] = useState('recientes');
  const [vistaObras, setVistaObras] = useState('mosaico');
  const [obraAmpliada, setObraAmpliada] = useState(null);
  const [visorCompleto, setVisorCompleto] = useState(false);

  useEffect(() => {
    let activa = true;
    getObrasPublicasApi()
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error('La respuesta de obras no tiene el formato esperado.');
        if (activa) setObras(data);
      })
      .catch((error) => {
        console.error('Error al cargar obras públicas:', error);
        if (activa) setErrorCarga('No se pudo cargar la galería. Intenta nuevamente más tarde.');
      })
      .finally(() => {
        if (activa) setCargando(false);
      });

    getEspecialidadesApi()
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error('La respuesta de especialidades no tiene el formato esperado.');
        if (activa && data.length) setEspecialidades(data);
      })
      .catch((error) => {
        console.error('Error al cargar especialidades; se mantienen las iniciales:', error);
      });

    return () => { activa = false; };
  }, []);

  useEffect(() => {
    if (!obraAmpliada) return undefined;
    const cerrarConEscape = (event) => {
      if (event.key !== 'Escape') return;
      if (visorCompleto) setVisorCompleto(false);
      else setObraAmpliada(null);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [obraAmpliada, visorCompleto]);

  const aniosDisponibles = useMemo(() => [...new Set(
    obras.map((obra) => obra.anio_creacion).filter(Boolean)
  )].sort((a, b) => Number(b) - Number(a)), [obras]);
  const especialidadesDisponibles = useMemo(() => [...especialidades]
    .map((especialidad) => ({ ...especialidad, id: String(especialidad.id_especialidad) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), [especialidades]);
  const tiposObraDisponibles = useMemo(() => [...new Set(
    obras.map((obra) => obra.tipo_obra).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, 'es')), [obras]);
  const obrasFiltradas = obras.filter((obra) => (
    (!filtroAnio || String(obra.anio_creacion) === filtroAnio) &&
    (!filtroEspecialidad || String(obra.id_especialidad || obra.estudiante?.id_especialidad) === filtroEspecialidad) &&
    (!filtroTipoObra || obra.tipo_obra === filtroTipoObra) &&
    (!filtroTecnica || (obra.técnica || '').toLocaleLowerCase('es').includes(filtroTecnica.toLocaleLowerCase('es')))
  ));
  const obrasDestacadas = obrasFiltradas.filter((obra) => obra.destacada);
  const obrasInstitucionales = obrasFiltradas.filter((obra) => obra.tipo_obra === 'Institucional');
  const especialidadActual = especialidades.find((especialidad) => String(especialidad.id_especialidad) === idEspecialidad);
  const obrasDeVista = ruta === 'especialidad'
    ? obrasFiltradas.filter((obra) => String(obra.id_especialidad || obra.estudiante?.id_especialidad) === idEspecialidad)
    : ruta === 'escuela'
      ? obrasInstitucionales
      : obrasFiltradas;
  const obrasVisibles = useMemo(() => {
    const consulta = busqueda.trim().toLocaleLowerCase('es');
    const coincidencias = obrasDeVista.filter((obra) => {
      if (!consulta) return true;
      const texto = [
        obra.titulo,
        obra.título,
        obra.descripción,
        obra.descripcion,
        obra.técnica,
        obra.autor_nombre,
        obra.estudiante?.nombres,
        obra.estudiante?.apellidos,
        obra.especialidad?.nombre,
        obra.estudiante?.especialidad?.nombre,
        obra.tipo_obra
      ].filter(Boolean).join(' ').toLocaleLowerCase('es');
      return texto.includes(consulta);
    });

    return coincidencias.sort((a, b) => {
      if (ordenObras === 'titulo') {
        return String(a.titulo || a.título || '').localeCompare(
          String(b.titulo || b.título || ''), 'es', { sensitivity: 'base' }
        );
      }
      if (ordenObras === 'antiguas') {
        return Number(a.anio_creacion || 0) - Number(b.anio_creacion || 0);
      }
      return Number(b.anio_creacion || 0) - Number(a.anio_creacion || 0);
    });
  }, [busqueda, obrasDeVista, ordenObras]);
  const esPortadaGaleria = ruta === 'inicio';
  const datosVista = ruta === 'especialidad'
    ? {
      titulo: especialidadActual?.nombre || 'Especialidad',
      descripcion: especialidadActual?.descripcion || 'Obras creadas por estudiantes de esta especialidad.',
    fondo: obtenerRecursosEspecialidad(especialidadActual?.nombre || '', Number(idEspecialidad) || 0).fondo
    }
    : ruta === 'escuela'
      ? { titulo: 'Obras institucionales', descripcion: 'Creaciones que representan la identidad de ESFAP MUA.', fondo: artesVisualesFondo }
      : { titulo: 'Todas las obras', descripcion: 'Explora las obras publicadas por nuestra comunidad artística.', fondo: identidadCover };
  const renderObras = (obrasDeSeccion, seccionId) => (
    <div className={`home-obras-grid gallery-masonry${vistaObras === 'lista' ? ' is-list' : ''}`} key={`${seccionId}-${vistaObras}`}>
      {obrasDeSeccion.map((obra, index) => (
        <article
          key={obra.id_obra}
          className="home-obra-card gallery-artwork-card"
          style={{
            '--card-index': index % 12,
            '--card-texture': `url("${texturaArte}")`
          }}
        >
          <div className="home-obra-img-box">
            <button
              className="home-obra-image-button"
              type="button"
              aria-label={`Ampliar obra: ${obra.titulo}`}
              onClick={() => {
                setObraAmpliada(obra);
                setVisorCompleto(false);
              }}
            >
              {obra.media_tipo === 'video' && obra.media_url
                ? <VideoVistaPrevia src={obra.media_url} className="home-obra-image" />
                : obra.imagen_url
                ? <img src={obra.imagen_url} alt={obra.titulo || obra.título || 'Obra de la galería'} className="home-obra-image" loading="lazy" />
                : <span className="gallery-no-cover">Video disponible al abrir la obra</span>}
              {obra.media_tipo === 'audio' && <span className="gallery-media-badge">Audio disponible</span>}
              {obra.media_tipo === 'video' && <span className="gallery-media-badge">Video disponible</span>}
              <span className="gallery-artwork-open">Ver obra <span aria-hidden="true">↗</span></span>
            </button>
          </div>
          <div className="home-obra-detalles">
              <div className="gallery-card-primary">
                <p className="gallery-card-kicker">{etiquetaTipoObra(obra)}</p>
                <h2 className="gallery-card-title">{obra.titulo || obra.título || 'Obra sin título'}</h2>
              </div>
              {vistaObras === 'lista' && (
                <div className="gallery-card-secondary">
                  <p className="gallery-card-description-list">
                    {obra.descripcion || obra.descripción || 'Una obra de nuestra comunidad artística.'}
                  </p>
                  <div className="gallery-card-meta">
                    <span>{obra.autor_nombre || [obra.estudiante?.nombres, obra.estudiante?.apellidos].filter(Boolean).join(' ') || 'Autor institucional'}</span>
                    <span>{obra.anio_creacion || 'Año no registrado'}</span>
                  </div>
                </div>
              )}
              {vistaObras !== 'lista' && <span className="gallery-card-year">{obra.anio_creacion || 'Año no registrado'}</span>}
            </div>
        </article>
      ))}
    </div>
  );

  const limpiarFiltros = () => {
    setFiltroAnio('');
    setFiltroEspecialidad('');
    setFiltroTipoObra('');
    setFiltroTecnica('');
    setBusqueda('');
    setOrdenObras('recientes');
  };

  return (
    <div className={`home-container gallery-route-${esPortadaGaleria ? 'index' : 'collection'}`}>
      <Header />
      <main className="home-main-content gallery-page">
        {esPortadaGaleria ? (
          <>
            <section className="gallery-home-featured" id="obras-destacadas" style={{ '--featured-cover': `url("${texturaArte}")` }}>
              <header className="gallery-section-heading">
                <h2>Obras destacadas</h2>
              </header>
              {cargando ? (
                <div className="gallery-message">Preparando la exposición...</div>
              ) : errorCarga ? (
                <div className="gallery-message gallery-error" role="alert">{errorCarga}</div>
              ) : obrasDestacadas.length ? (
                <>
                  <CarruselDestacadas
                    obras={obrasDestacadas}
                    onSeleccionarObra={(obra) => {
                      setObraAmpliada(obra);
                      setVisorCompleto(false);
                    }}
                  />
                  <div className="featured-all-works">
                    <Link to="/galeria/todas" className="gallery-hero-link">
                      Mostrar todas las obras <span aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div className="gallery-message">
                    {obras.length
                      ? 'Todavía no hay obras con calificación docente para destacar.'
                      : 'No hay obras por mostrar todavía.'}
                  </div>
                  <div className="featured-all-works">
                    <Link to="/galeria/todas" className="gallery-hero-link">
                      Mostrar todas las obras <span aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </>
              )}
            </section>

            <section className="gallery-home-section specialty-directory" style={{ '--section-cover': `url("${artesVisualesFondo}")` }}>
              <header className="gallery-section-heading">
                <p className="home-welcome-eyebrow">Explora por disciplina</p>
                <h2>El arte tiene muchas voces</h2>
                <p>Elige una especialidad y descubre sus obras.</p>
              </header>
              <div className="specialty-card-grid">
                {especialidadesDisponibles.map((especialidad, index) => {
                  const recursos = obtenerRecursosEspecialidad(especialidad.nombre, index);
                  return (
                    <Link
                      className="specialty-card"
                      key={especialidad.id}
                      to={`/galeria/especialidad/${especialidad.id}`}
                    >
                      <span className="specialty-card-number">{String(index + 1).padStart(2, '0')}</span>
                      <span className="specialty-card-image-frame">
                        <img src={recursos.imagen} alt="" loading="lazy" />
                      </span>
                      <span className="specialty-card-name">{especialidad.nombre}</span>
                      <span className="specialty-card-action">Explorar <span aria-hidden="true">↗</span></span>
                    </Link>
                  );
                })}
              </div>
            </section>

            <section className="gallery-home-section collection-directory" style={{ '--section-cover': `url("${pinturaFondo}")` }}>
              <header className="gallery-section-heading">
                <p className="home-welcome-eyebrow">Otras colecciones</p>
                <h2>Arte y comunidad</h2>
              </header>
              <div className="collection-link-grid">
                <Link className="collection-link-card" to="/galeria/escuela" style={{ '--collection-cover': `url("${artesVisualesFondo}")` }}>
                  <span>01 · ESFAP MUA</span>
                  <strong>Obras institucionales</strong>
                  <span>Explorar colección ↗</span>
                </Link>
                <Link className="collection-link-card" to="/galeria/todas" style={{ '--collection-cover': `url("${identidadCover}")` }}>
                  <span>02 · ARCHIVO</span>
                  <strong>Todas las obras</strong>
                  <span>Ver colección completa ↗</span>
                </Link>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="gallery-collection-hero" style={{ '--section-cover': `url("${datosVista.fondo}")` }}>
              <Link className="gallery-back-link" to="/galeria">← Volver a la galería</Link>
              <p className="home-welcome-eyebrow">COLECCIÓN ESFAP MUA</p>
              <h1>{datosVista.titulo}</h1>
              <p>{datosVista.descripcion}</p>
            </section>

            {ruta === 'especialidad' && !especialidadActual ? (
              <div className="gallery-message">No encontramos esa especialidad.</div>
            ) : (
              <>
                <nav className="gallery-collection-nav" aria-label="Explorar otras colecciones">
                  <Link className={ruta === 'todas' ? 'is-active' : ''} to="/galeria/todas">Todas las obras</Link>
                  <Link className={ruta === 'escuela' ? 'is-active' : ''} to="/galeria/escuela">Institucionales</Link>
                  {especialidadesDisponibles.map((especialidad) => (
                    <Link
                      className={ruta === 'especialidad' && idEspecialidad === especialidad.id ? 'is-active' : ''}
                      key={especialidad.id}
                      to={`/galeria/especialidad/${especialidad.id}`}
                    >
                      {especialidad.nombre}
                    </Link>
                  ))}
                </nav>
                <section className="gallery-filter-panel gallery-filter-panel-enhanced" aria-label="Filtros de obras">
                  <div className="gallery-filter-heading">
                    <span className="gallery-filter-icon" aria-hidden="true">⌕</span>
                    <span>Afina tu recorrido</span>
                  </div>
                  <label className="home-filtro-label">Buscar
                    <input className="home-filtro-select" type="search" placeholder="Título, autor o especialidad" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} />
                  </label>
                  <label className="home-filtro-label">Año
                    <select className="home-filtro-select" value={filtroAnio} onChange={(event) => setFiltroAnio(event.target.value)}>
                      <option value="">Todos los años</option>
                      {aniosDisponibles.map((anio) => <option key={anio} value={anio}>{anio}</option>)}
                    </select>
                  </label>
                  <label className="home-filtro-label">Tipo de obra
                    <select className="home-filtro-select" value={filtroTipoObra} onChange={(event) => setFiltroTipoObra(event.target.value)}>
                      <option value="">Todos los tipos</option>
                      {tiposObraDisponibles.map((tipo) => (
                        <option key={tipo} value={tipo}>{tipo === 'Estudiantil' ? 'Estudiantil' : 'Institucional'}</option>
                      ))}
                    </select>
                  </label>
                  <label className="home-filtro-label">Técnica
                    <input className="home-filtro-select" type="search" placeholder="Buscar técnica" value={filtroTecnica} onChange={(event) => setFiltroTecnica(event.target.value)} />
                  </label>
                  <label className="home-filtro-label">Ordenar
                    <select className="home-filtro-select" value={ordenObras} onChange={(event) => setOrdenObras(event.target.value)}>
                      <option value="recientes">Año: más reciente</option>
                      <option value="antiguas">Año: más antiguo</option>
                      <option value="titulo">Título: A–Z</option>
                    </select>
                  </label>
                  <button className="gallery-clear-button" type="button" onClick={limpiarFiltros}>Limpiar filtros</button>
                </section>
                {!cargando && !errorCarga && (
                  <div className="gallery-results-toolbar">
                    <p aria-live="polite">
                      <strong>{obrasVisibles.length}</strong> {obrasVisibles.length === 1 ? 'obra' : 'obras'}
                      <span> en esta colección</span>
                    </p>
                    <div className="gallery-view-toggle" role="group" aria-label="Diseño de las obras">
                      <button type="button" className={vistaObras === 'mosaico' ? 'is-active' : ''} aria-pressed={vistaObras === 'mosaico'} onClick={() => setVistaObras('mosaico')}>
                        <span aria-hidden="true">▦</span> Mosaico
                      </button>
                      <button type="button" className={vistaObras === 'lista' ? 'is-active' : ''} aria-pressed={vistaObras === 'lista'} onClick={() => setVistaObras('lista')}>
                        <span aria-hidden="true">☷</span> Lista
                      </button>
                    </div>
                  </div>
                )}
                <section className="gallery-home-section gallery-collection-results">
                  {cargando ? (
                    <div className="gallery-message">Preparando la exposición...</div>
                  ) : errorCarga ? (
                    <div className="gallery-message gallery-error" role="alert">{errorCarga}</div>
                  ) : obrasVisibles.length ? (
                    renderObras(obrasVisibles, ruta)
                  ) : (
                    <div className="gallery-message">
                      {busqueda || filtroAnio || filtroTipoObra || filtroTecnica
                        ? 'No encontramos obras con esos filtros. Prueba otra búsqueda o limpia los filtros.'
                        : ruta === 'especialidad'
                        ? 'Todavía no hay obras publicadas en esta especialidad.'
                        : ruta === 'escuela'
                          ? 'No hay obras institucionales por mostrar todavía.'
                          : 'No hay obras por mostrar todavía.'}
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      {obraAmpliada && (
        <div
          className="home-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Obra: ${obraAmpliada.titulo}`}
          onClick={() => setObraAmpliada(null)}
        >
          <button className="home-lightbox-close" type="button" aria-label="Cerrar imagen ampliada" onClick={() => setObraAmpliada(null)}>×</button>
          <div className="gallery-lightbox-content" onClick={(event) => event.stopPropagation()}>
            {obraAmpliada.media_tipo === 'video' && obraAmpliada.media_url
              ? <div className="gallery-lightbox-media">
                <VideoReproductor className="gallery-media-player" poster={obraAmpliada.imagen_url} src={obraAmpliada.media_url} />
              </div>
              : obraAmpliada.imagen_url
              ? <button
                type="button"
                className="gallery-detail-image-button"
                aria-label={`Ver ${obraAmpliada.titulo} a pantalla completa`}
                onClick={() => setVisorCompleto(true)}
              >
                <img src={obraAmpliada.imagen_url} alt={obraAmpliada.titulo} className="home-lightbox-image" />
                <span>Ampliar imagen ↗</span>
              </button>
              : <div className="gallery-no-cover gallery-detail-no-cover">Video disponible en el reproductor</div>}
            <div className="gallery-lightbox-details">
              <p className="gallery-lightbox-category">{etiquetaTipoObra(obraAmpliada)}</p>
              <h2 className="home-lightbox-title">{obraAmpliada.titulo}</h2>
              <p className="gallery-lightbox-description">{obraAmpliada.descripción || obraAmpliada.descripcion || 'Sin descripción disponible.'}</p>
              <dl>
                <div><dt>Autor</dt><dd>{obraAmpliada.autor_nombre || (obraAmpliada.estudiante ? `${obraAmpliada.estudiante.nombres} ${obraAmpliada.estudiante.apellidos}` : 'Autor anónimo')}</dd></div>
                <div><dt>Especialidad</dt><dd>{obraAmpliada.especialidad?.nombre || obraAmpliada.estudiante?.especialidad?.nombre || 'Comunidad artística'}</dd></div>
                {obraAmpliada.técnica && <div><dt>{obraAmpliada.media_tipo === 'audio' || obraAmpliada.media_tipo === 'video' ? 'Género o formato' : 'Técnica'}</dt><dd>{obraAmpliada.técnica}</dd></div>}
                {obraAmpliada.dimensiones && <div><dt>Dimensiones</dt><dd>{obraAmpliada.dimensiones}</dd></div>}
                <div><dt>Año</dt><dd>{obraAmpliada.anio_creacion || 'No especificado'}</dd></div>
                {Object.entries(obraAmpliada.detalles_especialidad || {}).filter(([clave, valor]) => (
                  clave.toLocaleLowerCase('es') !== 'materiales' && valor
                )).map(([clave, valor]) => (
                  <div key={clave}><dt>{({
                    ubicacion: 'Ubicación',
                    soporte: 'Soporte',
                    instrumento: 'Instrumento o voz',
                    genero_musical: 'Género o formato musical',
                    duracion: 'Duración',
                    compositor: 'Compositor o autor'
                  })[clave] || clave}</dt><dd>{valor}</dd></div>
                ))}
              </dl>
              {obraAmpliada.media_url && obraAmpliada.media_tipo === 'audio' && (
                <audio className="gallery-media-player" controls preload="metadata" src={obraAmpliada.media_url}>
                  Tu navegador no puede reproducir este audio.
                </audio>
              )}
            </div>
          </div>
        </div>
      )}
      {obraAmpliada && visorCompleto && (
        <div
          className="gallery-image-viewer"
          role="dialog"
          aria-modal="true"
          aria-label="Obra a pantalla completa"
          onClick={() => setVisorCompleto(false)}
        >
          <div className="gallery-particle-field" aria-hidden="true">
            {Array.from({ length: 22 }, (_, index) => (
              <span
                key={index}
                style={{
                  '--particle-x': `${(index * 37 + 9) % 100}%`,
                  '--particle-y': `${(index * 53 + 13) % 100}%`,
                  '--particle-size': `${2 + (index % 4)}px`,
                  '--particle-delay': `${-(index % 9) * 0.7}s`
                }}
              />
            ))}
          </div>
          <button
            className="gallery-image-viewer-close"
            type="button"
            aria-label="Volver a los detalles de la obra"
            onClick={() => setVisorCompleto(false)}
          >×</button>
          <img
            src={obraAmpliada.imagen_url}
            alt={obraAmpliada.titulo}
            className="gallery-image-viewer-artwork"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
      <SiteFooter />
    </div>
  );
}
