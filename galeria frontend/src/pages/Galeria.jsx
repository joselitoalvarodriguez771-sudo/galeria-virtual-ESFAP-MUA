import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Header from '../components/Header';
import SiteFooter from '../components/SiteFooter';
import { getEspecialidadesApi, getObrasPublicasApi } from '../services/api';
import artesVisualesCover from '../imgs/artes visuales.jpg';
import esculturaCover from '../imgs/fondo escultura.jpg';
import floresCover from '../imgs/fondo flores.jpg';
import musicaCover from '../imgs/fondomusica.jpg';
import inicioCover from '../imgs/inicio.jpg';
import pinturaMarCover from '../imgs/pintura mar.jpg';
import pinturaColoridaCover from '../imgs/pinturacolorida.jpg';
import '../styles/HomePublic.css';
import '../styles/GalleryPages.css';

const imagenesEspecialidad = [
  { patron: /m[uú]sica/i, imagen: musicaCover },
  { patron: /escultura/i, imagen: esculturaCover },
  { patron: /pintura/i, imagen: pinturaColoridaCover },
  { patron: /artes? visuales/i, imagen: artesVisualesCover }
];

const imagenesEspecialidadRespaldo = [artesVisualesCover, pinturaMarCover, floresCover, esculturaCover];

const obtenerImagenEspecialidad = (nombre, indice) => (
  imagenesEspecialidad.find(({ patron }) => patron.test(nombre))?.imagen ||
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
              <img src={obra.imagen_url} alt="" className="featured-artwork-image" />
              <span className="featured-artwork-details">
                <strong>{obra.titulo}</strong>
                <span>{obra.estudiante?.especialidad?.nombre || 'Colección ESFAP MUA'}</span>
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
  const [especialidades, setEspecialidades] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [filtroAnio, setFiltroAnio] = useState('');
  const [filtroEspecialidad, setFiltroEspecialidad] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroTecnica, setFiltroTecnica] = useState('');
  const [obraAmpliada, setObraAmpliada] = useState(null);
  const [visorCompleto, setVisorCompleto] = useState(false);

  useEffect(() => {
    let activa = true;
    Promise.all([getObrasPublicasApi(), getEspecialidadesApi()])
      .then(([obrasResponse, especialidadesResponse]) => {
        if (!activa) return;
        setObras(obrasResponse.data);
        setEspecialidades(especialidadesResponse.data);
      })
      .catch((error) => {
        console.error('Error al cargar obras públicas:', error);
        if (activa) setErrorCarga('No se pudo cargar la galería. Intenta nuevamente más tarde.');
      })
      .finally(() => {
        if (activa) setCargando(false);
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
  const obrasFiltradas = obras.filter((obra) => (
    (!filtroAnio || String(obra.anio_creacion) === filtroAnio) &&
    (!filtroEspecialidad || String(obra.estudiante?.id_especialidad) === filtroEspecialidad) &&
    (!filtroCategoria || obra.categoria?.nombre_categoria === filtroCategoria) &&
    (!filtroTecnica || (obra.técnica || '').toLocaleLowerCase('es').includes(filtroTecnica.toLocaleLowerCase('es')))
  ));
  const obrasDestacadas = obrasFiltradas.filter((obra) => obra.destacada);
  const obrasDeEscuela = obrasFiltradas.filter((obra) => /institucional|escuela/i.test(obra.categoria?.nombre_categoria || ''));
  const obrasHistoricas = obrasFiltradas.filter((obra) => /hist[oó]rica/i.test(obra.categoria?.nombre_categoria || ''));
  const especialidadActual = especialidades.find((especialidad) => String(especialidad.id_especialidad) === idEspecialidad);
  const obrasDeVista = ruta === 'especialidad'
    ? obrasFiltradas.filter((obra) => String(obra.estudiante?.id_especialidad) === idEspecialidad)
    : ruta === 'escuela'
      ? obrasDeEscuela
      : ruta === 'historicas'
        ? obrasHistoricas
        : obrasFiltradas;
  const esPortadaGaleria = ruta === 'inicio';
  const datosVista = ruta === 'especialidad'
    ? {
      titulo: especialidadActual?.nombre || 'Especialidad',
      descripcion: especialidadActual?.descripcion || 'Obras creadas por estudiantes de esta especialidad.',
      fondo: obtenerImagenEspecialidad(especialidadActual?.nombre || '', Number(idEspecialidad) || 0)
    }
    : ruta === 'escuela'
      ? { titulo: 'Obras de la escuela', descripcion: 'Creaciones institucionales que representan la identidad de ESFAP MUA.', fondo: floresCover }
      : ruta === 'historicas'
        ? { titulo: 'Obras históricas', descripcion: 'Piezas que conservan la memoria artística de nuestra escuela.', fondo: pinturaMarCover }
        : { titulo: 'Todas las obras', descripcion: 'Explora las obras publicadas por nuestra comunidad artística.', fondo: pinturaColoridaCover };
  const renderObras = (obrasDeSeccion, seccionId) => (
    <div className="home-obras-grid gallery-masonry" key={seccionId}>
      {obrasDeSeccion.map((obra, index) => (
        <article
          key={obra.id_obra}
          className="home-obra-card gallery-artwork-card"
          style={{ '--card-index': index % 12 }}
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
              <img src={obra.imagen_url} alt={obra.titulo} className="home-obra-image" loading="lazy" />
              {obra.media_tipo === 'audio' && <span className="gallery-media-badge">Audio disponible</span>}
              {obra.media_tipo === 'video' && <span className="gallery-media-badge">Video disponible</span>}
              <span className="gallery-artwork-open">Ver obra <span aria-hidden="true">↗</span></span>
            </button>
          </div>
          <div className="home-obra-detalles">
            <h2 className="gallery-card-title">{obra.titulo}</h2>
            <p className="gallery-card-specialty">{obra.estudiante?.especialidad?.nombre || 'Colección ESFAP MUA'}</p>
          </div>
        </article>
      ))}
    </div>
  );

  const limpiarFiltros = () => {
    setFiltroAnio('');
    setFiltroEspecialidad('');
    setFiltroCategoria('');
    setFiltroTecnica('');
  };

  return (
    <div className={`home-container gallery-route-${esPortadaGaleria ? 'index' : 'collection'}`}>
      <Header />
      <main className="home-main-content gallery-page">
        {esPortadaGaleria ? (
          <>
            <section className="gallery-home-hero" style={{ '--section-cover': `url("${inicioCover}")` }}>
              <p className="home-welcome-eyebrow">ESFAP MUA · CAJAMARCA</p>
              <h1>Una colección viva<br /><em>de nuestra tierra.</em></h1>
              <p>Recorre las obras y las voces de quienes crean desde Cajamarca.</p>
              <a href="#obras-destacadas" className="gallery-hero-link">Descubrir la colección <span aria-hidden="true">↓</span></a>
            </section>

            <section className="gallery-home-section" id="obras-destacadas">
              <header className="gallery-section-heading">
                <p className="home-welcome-eyebrow">Selección de la comunidad</p>
                <h2>Obras destacadas</h2>
                <p>Las obras con las mejores calificaciones docentes.</p>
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
                  <div className="gallery-message">Todavía no hay obras con calificación docente para destacar.</div>
                  <div className="featured-all-works">
                    <Link to="/galeria/todas" className="gallery-hero-link">
                      Mostrar todas las obras <span aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </>
              )}
            </section>

            <section className="gallery-home-section specialty-directory" style={{ '--section-cover': `url("${artesVisualesCover}")` }}>
              <header className="gallery-section-heading">
                <p className="home-welcome-eyebrow">Explora por disciplina</p>
                <h2>El arte tiene muchas voces</h2>
                <p>Elige una especialidad y descubre sus obras.</p>
              </header>
              {cargando ? (
                <div className="gallery-message">Cargando especialidades...</div>
              ) : (
                <div className="specialty-card-grid">
                  {especialidadesDisponibles.map((especialidad, index) => (
                    <Link
                      className="specialty-card"
                      key={especialidad.id}
                      to={`/galeria/especialidad/${especialidad.id}`}
                      style={{ '--specialty-cover': `url("${obtenerImagenEspecialidad(especialidad.nombre, index)}")` }}
                    >
                      <span className="specialty-card-number">{String(index + 1).padStart(2, '0')}</span>
                      <span className="specialty-card-name">{especialidad.nombre}</span>
                      <span className="specialty-card-action">Explorar <span aria-hidden="true">↗</span></span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="gallery-home-section collection-directory" style={{ '--section-cover': `url("${pinturaMarCover}")` }}>
              <header className="gallery-section-heading">
                <p className="home-welcome-eyebrow">Otras colecciones</p>
                <h2>Arte, escuela y memoria</h2>
              </header>
              <div className="collection-link-grid">
                <Link className="collection-link-card" to="/galeria/escuela" style={{ '--collection-cover': `url("${floresCover}")` }}>
                  <span>01 · ESFAP MUA</span>
                  <strong>Obras de la escuela</strong>
                  <span>Explorar colección ↗</span>
                </Link>
                <Link className="collection-link-card" to="/galeria/historicas" style={{ '--collection-cover': `url("${pinturaMarCover}")` }}>
                  <span>02 · PATRIMONIO</span>
                  <strong>Obras históricas</strong>
                  <span>Explorar colección ↗</span>
                </Link>
                <Link className="collection-link-card" to="/galeria/todas" style={{ '--collection-cover': `url("${pinturaColoridaCover}")` }}>
                  <span>03 · ARCHIVO</span>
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
                <section className="gallery-filter-panel" aria-label="Filtros de obras">
                  <div className="gallery-filter-heading">
                    <span className="gallery-filter-icon" aria-hidden="true">⌕</span>
                    <span>Afina tu recorrido</span>
                  </div>
                  <label className="home-filtro-label">Año
                    <select className="home-filtro-select" value={filtroAnio} onChange={(event) => setFiltroAnio(event.target.value)}>
                      <option value="">Todos los años</option>
                      {aniosDisponibles.map((anio) => <option key={anio} value={anio}>{anio}</option>)}
                    </select>
                  </label>
                  <label className="home-filtro-label">Técnica
                    <input className="home-filtro-select" type="search" placeholder="Buscar técnica" value={filtroTecnica} onChange={(event) => setFiltroTecnica(event.target.value)} />
                  </label>
                  <button className="gallery-clear-button" type="button" onClick={limpiarFiltros}>Limpiar filtros</button>
                </section>
                <section className="gallery-home-section gallery-collection-results">
                  {cargando ? (
                    <div className="gallery-message">Preparando la exposición...</div>
                  ) : errorCarga ? (
                    <div className="gallery-message gallery-error" role="alert">{errorCarga}</div>
                  ) : obrasDeVista.length ? (
                    renderObras(obrasDeVista, ruta)
                  ) : (
                    <div className="gallery-message">
                      {ruta === 'especialidad'
                        ? 'Todavía no hay obras publicadas en esta especialidad.'
                        : 'Todavía no hay obras publicadas en esta colección.'}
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
            <button
              type="button"
              className="gallery-detail-image-button"
              aria-label={`Ver ${obraAmpliada.titulo} a pantalla completa`}
              onClick={() => setVisorCompleto(true)}
            >
              <img src={obraAmpliada.imagen_url} alt={obraAmpliada.titulo} className="home-lightbox-image" />
              <span>Ampliar imagen ↗</span>
            </button>
            <div className="gallery-lightbox-details">
              <p className="gallery-lightbox-category">{obraAmpliada.categoria?.nombre_categoria || 'Obra artística'}</p>
              <h2 className="home-lightbox-title">{obraAmpliada.titulo}</h2>
              <p className="gallery-lightbox-description">{obraAmpliada.descripción || obraAmpliada.descripcion || 'Sin descripción disponible.'}</p>
              <dl>
                <div><dt>Autor</dt><dd>{obraAmpliada.estudiante ? `${obraAmpliada.estudiante.nombres} ${obraAmpliada.estudiante.apellidos}` : 'Autor anónimo'}</dd></div>
                <div><dt>Especialidad</dt><dd>{obraAmpliada.estudiante?.especialidad?.nombre || 'Comunidad artística'}</dd></div>
                {obraAmpliada.técnica && <div><dt>{obraAmpliada.media_tipo === 'audio' || obraAmpliada.media_tipo === 'video' ? 'Género o formato' : 'Técnica'}</dt><dd>{obraAmpliada.técnica}</dd></div>}
                {obraAmpliada.dimensiones && <div><dt>Dimensiones</dt><dd>{obraAmpliada.dimensiones}</dd></div>}
                <div><dt>Año</dt><dd>{obraAmpliada.anio_creacion || 'No especificado'}</dd></div>
                {Object.entries(obraAmpliada.detalles_especialidad || {}).filter(([, valor]) => valor).map(([clave, valor]) => (
                  <div key={clave}><dt>{({
                    materiales: 'Materiales',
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
              {obraAmpliada.media_url && obraAmpliada.media_tipo === 'video' && (
                <video className="gallery-media-player" controls preload="metadata" poster={obraAmpliada.imagen_url} src={obraAmpliada.media_url}>
                  Tu navegador no puede reproducir este video.
                </video>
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
