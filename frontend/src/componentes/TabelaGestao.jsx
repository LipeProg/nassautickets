export function TabelaGestao({ titulo, colunas, children }) {
  return (
    <div className="gestao-tabela-area" role="region" aria-label={titulo} tabIndex={0}>
      <table className="gestao-tabela" aria-label={titulo}>
        <thead>
          <tr>{colunas.map((coluna) => <th key={coluna} scope="col">{coluna}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
