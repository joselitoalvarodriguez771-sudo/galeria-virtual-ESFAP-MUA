import { Link } from 'react-router-dom';
import Header from '../components/Header';
import SiteFooter from '../components/SiteFooter';
import '../styles/HomePublic.css';

export default function Historia() {
  return (
    <div className="home-container">
      <Header />
      <main className="home-main-content institutional-page">
        <section className="institutional-hero">
          <p className="home-welcome-eyebrow">ESFAP MUA · Cajamarca</p>
          <h1>Historia artística y privacidad</h1>
          <p>Un espacio para conocer la vocación artística de la escuela y el uso responsable de esta plataforma.</p>
        </section>

        <section className="institutional-card" id="historia">
          <p className="home-welcome-eyebrow">Nuestra identidad</p>
          <h2>Una comunidad que crea y comparte</h2>
          <p>
            La Escuela Superior de Formación Artística Pública Mario Urteaga Alvarado (ESFAP MUA)
            forma parte de la vida cultural de Cajamarca. Su comunidad reúne estudiantes, docentes
            y artistas que exploran distintas disciplinas, técnicas y lenguajes visuales.
          </p>
          <p>
            Esta galería digital pone en valor ese trabajo: reúne obras aprobadas por la institución,
            permite reconocer la diversidad de especialidades y conserva una muestra del proceso
            creativo de cada generación. La historia de la escuela también se construye con las
            personas, obras y experiencias que forman parte de su comunidad.
          </p>
          <p>
            El catálogo es una memoria viva de esa labor artística: cada obra publicada aporta una
            mirada singular y da cuenta de la relación entre formación, creación y cultura local.
          </p>
          <Link to="/galeria" className="home-welcome-link">Descubrir las obras</Link>
        </section>

        <section className="institutional-card" id="privacidad">
          <p className="home-welcome-eyebrow">Información del sitio</p>
          <h2>Política de privacidad</h2>
          <p>
            Esta plataforma utiliza los datos de cuenta necesarios para gestionar el acceso de
            estudiantes, docentes y administradores. Los datos se emplean para las funciones
            académicas y de publicación de la galería.
          </p>
          <h3>Obras y datos visibles</h3>
          <p>
            Solo las obras aprobadas y publicadas se muestran en el catálogo público. Cuando una
            obra se publica, la galería puede mostrar su título, imagen, descripción, técnica,
            año, especialidad y nombre del autor asociado.
          </p>
          <h3>Uso y cuidado de la información</h3>
          <p>
            La información se utiliza para operar este servicio y presentar el trabajo artístico
            de la comunidad. No publiques datos personales de terceros en los títulos o descripciones
            de las obras. Si necesitas corregir información o solicitar orientación sobre una obra,
            comunícate con la administración de la escuela.
          </p>
          <h3>Actualizaciones</h3>
          <p>
            La escuela puede actualizar esta política cuando cambien las funciones de la plataforma
            o sus prácticas de tratamiento de información. La versión vigente estará disponible en
            esta página.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
