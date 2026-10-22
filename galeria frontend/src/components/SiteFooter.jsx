import { Link } from 'react-router-dom';
import './SiteFooter.css';

const currentYear = new Date().getFullYear();

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>© {currentYear} Galería Digital · Todos los derechos reservados.</span>
      <Link to="/historia#privacidad">Política de privacidad</Link>
    </footer>
  );
}
