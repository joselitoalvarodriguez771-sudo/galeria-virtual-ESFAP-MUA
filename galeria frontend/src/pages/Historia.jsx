import { Link } from 'react-router-dom';
import Header from '../components/Header';
import SiteFooter from '../components/SiteFooter';
import marioUrteaga from '../imgs/mario urteaga inicio.png';
import pergaminoEsfap from '../imgs/percamino esfap mua.png';
import '../styles/HomePublic.css';

export default function Historia() {
  return (
    <div className="home-container">
      <Header />
      <main className="home-main-content institutional-page">
        <img className="institutional-watermark" src={marioUrteaga} alt="" aria-hidden="true" />
        <section className="institutional-hero">
          <div className="institutional-hero-copy">
            <p className="home-welcome-eyebrow">ESFAP MUA · Cajamarca</p>
            <h1>Historia artística y privacidad</h1>
            <p>Un espacio para conocer la vocación artística de la escuela y el uso responsable de esta plataforma.</p>
          </div>
          <img className="institutional-pergamino" src={pergaminoEsfap} alt="Pergamino ESFAP MUA" />
        </section>

        <section className="institutional-card" id="historia">
          <p className="home-welcome-eyebrow">Nuestra identidad</p>
          <h2>Forjando el arte y la cultura en Cajamarca desde 1986</h2>
          <p>
            La Escuela Superior de Formación Artística Pública “Mario Urteaga Alvarado” (ESFAP MUA)
            es la principal casa superior de estudios artísticos de Cajamarca. Creada mediante
            Decreto Supremo N.° 64-84-ED —iniciando sus funciones el 19 de diciembre de 1986, tras
            su etapa inicial como Instituto Superior de Arte “José Sabogal”—, nuestra institución
            lleva con orgullo el nombre del ilustre pintor cajamarquino Mario Urteaga Alvarado
            (1875–1957), maestro indigenista que retrató con profunda sensibilidad la vida cotidiana,
            el paisaje y el espíritu del hombre andino.
          </p>
          <p>
            A lo largo de casi cuatro décadas, la ESFAP MUA ha formado generaciones de licenciados
            en Educación Artística y Artistas Profesionales en las especialidades de Artes Visuales
            (Pintura y Escultura) y Música. Esta galería digital pone en valor ese legado: reúne obras
            seleccionadas y aprobadas por la institución, visibilizando el dominio técnico, la
            investigación creativa y el enfoque intercultural que caracterizan a nuestros estudiantes
            y docentes.
          </p>
          <p>
            El catálogo constituye una memoria viva del quehacer artístico mariourteaguino, donde la
            tradición pictórica y escultórica de Cajamarca dialoga con los lenguajes visuales
            contemporáneos, reafirmando el compromiso de nuestra comunidad con el desarrollo cultural
            de la región y del país.
          </p>
          <Link to="/galeria" className="home-welcome-link">Descubrir las obras</Link>
        </section>

        <section className="institutional-card" id="privacidad">
          <p className="home-welcome-eyebrow">Información del sitio</p>
          <h2>Política de Privacidad, Propiedad Intelectual y Uso de Obras</h2>
          <p>
            La <strong>Escuela Superior de Formación Artística Pública “Mario Urteaga Alvarado”
            (ESFAP MUA)</strong> pone a disposición de su comunidad educativa y del público en
            general esta galería digital con fines académicos, culturales y de difusión artística.
            El acceso y uso de la plataforma implica la aceptación de las siguientes disposiciones
            sobre protección de datos y derechos de autor.
          </p>
          <h3>1. Gestión y Protección de Datos Personales</h3>
          <p>
            Esta plataforma recopila y utiliza únicamente los datos de cuenta indispensables para
            autenticar y gestionar el acceso de estudiantes, docentes y administradores (nombres,
            correo institucional, rol académico y especialidad). En concordancia con la normativa
            vigente de protección de datos personales (Ley N.° 29733), la información se emplea
            exclusivamente para fines académicos, curatoriales y de administración del repositorio,
            sin cederse ni comercializarse con terceros.
          </p>
          <h3>2. Obras Publicadas y Datos Visibles</h3>
          <p>
            Solo las obras previamente revisadas, aprobadas y validadas por el comité académico o
            administrativo se exhiben en el catálogo público. Al publicarse una obra, la plataforma
            muestra de manera visible su reproducción digital junto con su ficha técnica: título,
            descripción conceptual, técnica, dimensiones, año de creación, especialidad y el nombre
            del autor o autora.
          </p>
          <h3>3. Derechos de Autor (Copyright) y Propiedad Intelectual</h3>
          <ul>
            <li>
              <strong>Titularidad moral y patrimonial:</strong> Todas las obras exhibidas en esta
              galería digital están protegidas por la legislación nacional e internacional sobre
              derechos de autor (Decreto Legislativo N.° 822). La titularidad y los derechos morales
              de cada creación pertenecen íntegramente a sus respectivos autores (estudiantes,
              egresados o docentes de la ESFAP MUA).
            </li>
            <li>
              <strong>Licencia de exhibición académica:</strong> Al registrar y aprobar una obra
              para su publicación, el autor autoriza a la ESFAP MUA a exhibirla, archivarla y
              difundirla de forma no exclusiva y sin fines de lucro dentro de este catálogo digital
              y en actividades culturales o educativas propias de la institución, reconociendo
              siempre su autoría.
            </li>
          </ul>
          <h3>4. Condiciones de Uso y Prohibiciones para Visitantes</h3>
          <p>
            El material visual y documental publicado en esta plataforma se ofrece únicamente para
            consulta, estudio, investigación y apreciación artística. <strong>Queda estrictamente
            prohibido:</strong>
          </p>
          <ul>
            <li>Descargar, reproducir, distribuir, modificar o comercializar las imágenes de las obras sin la autorización expresa y por escrito de su autor.</li>
            <li>Utilizar las obras para entrenamiento de modelos de inteligencia artificial, bancos de imágenes comerciales o fines publicitarios externos.</li>
            <li>Omitir o alterar los créditos de autoría, marcas institucionales o fichas técnicas al citar una obra con fines académicos.</li>
          </ul>
          <h3>5. Responsabilidad de Contenidos y Solicitudes</h3>
          <p>
            Los usuarios que suben obras garantizan que son creadores originales de las piezas y
            se comprometen a no incluir datos personales sensibles de terceros en títulos o
            descripciones. Si un autor requiere actualizar su ficha técnica, corregir datos o
            solicitar el retiro de una obra por motivos justificados, deberá comunicarse directamente
            con la administración académica o soporte de la ESFAP MUA.
          </p>
          <h3>6. Actualizaciones de la Política</h3>
          <p>
            La ESFAP MUA se reserva el derecho de actualizar este documento cuando se incorporen
            nuevas funcionalidades técnicas, mejoras de seguridad o disposiciones normativas. La
            versión vigente estará siempre publicada en esta sección.
          </p>
          <p>
            <strong>© 2026 Escuela Superior de Formación Artística Pública “Mario Urteaga Alvarado”
            (ESFAP MUA) – Cajamarca, Perú.</strong> <em>Todos los derechos reservados sobre la
            plataforma institucional; los derechos de autor de cada obra pertenecen a sus respectivos
            creadores.</em>
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
