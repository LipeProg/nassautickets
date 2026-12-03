import { Link, NavLink, Outlet } from 'react-router-dom';

export function Layout({ links, aoSair }) {
  return (
    <>
      <header className="cabecalho">
        <div className="largura cabecalho-conteudo">
          <Link to="/" className="marca">
            <span className="marca-icone" aria-hidden="true">+</span>
            nassauTickets
          </Link>
          <nav className="navegacao" aria-label="Navegação principal">
            {links.map(({ caminho, rotulo }) => (
              <NavLink key={caminho} to={caminho} end>{rotulo}</NavLink>
            ))}
            {aoSair && <button className="cabecalho-sair" type="button" onClick={aoSair}>Sair</button>}
          </nav>
        </div>
      </header>
      <main className="largura conteudo">
        <Outlet />
      </main>
    </>
  );
}
