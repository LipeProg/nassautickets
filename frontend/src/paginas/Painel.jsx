import { useAvisosSonoros } from '../hooks/useAvisosSonoros.js';
import { useChamadasPainel } from '../hooks/useChamadasPainel.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { tiposSenha } from '../servicos/senhas.js';
import '../estilos/painel.css';

const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Recife',
  hour: '2-digit',
  minute: '2-digit',
});

function HorarioChamada({ instante }) {
  return <time dateTime={instante}>{formatoHora.format(new Date(instante))}</time>;
}

function tipoDeChamada(tentativa) {
  return tentativa === 2 ? 'Última chamada' : '1ª chamada';
}

export function Painel() {
  useTituloPagina('Painel de chamadas');
  const { chamadas, eventos, indisponivel } = useChamadasPainel();
  const { audio, suportado, alternarAudio } = useAvisosSonoros(eventos);
  const [maisRecente, ...anteriores] = chamadas ?? [];

  return (
    <section className="painel" aria-labelledby="titulo-painel">
      <div className="painel-cabecalho">
        <h1 id="titulo-painel">Painel de chamadas</h1>
        {suportado && (
          <button type="button" className="painel-audio" onClick={alternarAudio} data-ativo={audio === 'ativo'}>
            {audio === 'ativo' ? 'Desativar áudio' : 'Ativar áudio'}
          </button>
        )}
      </div>
      {!suportado && <p className="painel-aviso">O áudio está indisponível neste navegador.</p>}
      {audio === 'erro' && (
        <p className="painel-aviso" role="status">O áudio não pôde ser reproduzido. Tente ativá-lo novamente.</p>
      )}
      {indisponivel && (
        <p className="painel-aviso" role="status">
          Painel indisponível. Tentando reconectar.
          {maisRecente && ' Exibindo as últimas chamadas recebidas.'}
        </p>
      )}

      {maisRecente ? (
        <div className="painel-chamadas">
          <article className="painel-destaque" aria-labelledby="titulo-chamada">
            <div className="painel-quadro">
              <div>
                <h2 id="titulo-chamada">Chamada mais recente</h2>
                <p className="painel-codigo">{maisRecente.codigo}</p>
                <p className="painel-tipo">{tiposSenha[maisRecente.tipo]}</p>
              </div>
              <div className="painel-destino">
                <span>Guichê</span>
                <strong>{maisRecente.guiche}</strong>
              </div>
            </div>
            <div className="painel-rodape">
              <span>{tipoDeChamada(maisRecente.tentativa)}</span>
              <HorarioChamada instante={maisRecente.chamadaEm} />
            </div>
          </article>
          {anteriores.length > 0 && (
            <section className="painel-historico" aria-labelledby="titulo-historico">
              <h2 id="titulo-historico">Chamadas anteriores</h2>
              <ol>
                {anteriores.map((chamada) => (
                  <li key={chamada.eventoId}>
                    <div className="painel-linha">
                      <strong>{chamada.codigo}</strong>
                      <span>Guichê {chamada.guiche}</span>
                    </div>
                    <div className="painel-linha painel-detalhes">
                      <span>{tipoDeChamada(chamada.tentativa)}</span>
                      <HorarioChamada instante={chamada.chamadaEm} />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      ) : !indisponivel && (
        <p className="painel-aviso" role="status">
          {chamadas ? 'Nenhuma chamada registrada.' : 'Carregando chamadas…'}
        </p>
      )}
    </section>
  );
}
