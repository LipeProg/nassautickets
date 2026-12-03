import { useTituloPagina } from '../hooks/useTituloPagina.js';

export function PaginaProvisoria({ titulo }) {
  useTituloPagina(titulo);

  return (
    <section className="pagina-provisoria" aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina">{titulo}</h1>
      <p>Página provisória.</p>
    </section>
  );
}
