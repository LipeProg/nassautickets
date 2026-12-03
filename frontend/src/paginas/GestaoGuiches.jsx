import { GestaoCadastros } from '../componentes/GestaoCadastros.jsx';

const colunas = [{ titulo: 'Código', valor: (guiche) => guiche.codigo }];
const campos = [{ nome: 'codigo', rotulo: 'Código do guichê', maxLength: 20 }];

export function GestaoGuiches() {
  return <GestaoCadastros titulo="Gestão de guichês" recurso="/guiches" entidade="guichê"
    tituloNovo="Novo guichê" colunas={colunas} campos={campos}
    identificar={(guiche) => `guichê ${guiche.codigo}`} />;
}
