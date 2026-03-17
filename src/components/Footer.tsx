import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__inner">
          <div className="footer__logo">
            <span className="icon">🍴</span>
            MisRecetas
          </div>
          <p className="footer__tagline">Descubre, cocina y comparte tus momentos favoritos.</p>
          <nav className="footer__links" aria-label="Navegación pie de página">
            <Link href="/" className="footer__link">Inicio</Link>
            <Link href="/explorar" className="footer__link">Explorar</Link>
          </nav>
          <p className="footer__copy">© 2024 MisRecetas. Cocinado con amor.</p>
        </div>
      </div>
    </footer>
  )
}
