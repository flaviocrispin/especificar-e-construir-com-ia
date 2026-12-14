import Link from "next/link";
import {
  IconeCadeado, IconeCaixa, IconeCarrinho, IconeCheck, IconeHistorico, IconeLupa, IconeOlhoFechado, IconeRelogio,
} from "./Icones";

const PASSOS = [
  { t: "Convite", d: "O comprador descreve os itens, define o prazo e convida pelo menos dois fornecedores da categoria." },
  { t: "Proposta lacrada", d: "Cada fornecedor envia preços e frete. Pode alterar até o prazo, sem ver ninguém." },
  { t: "Abertura no prazo", d: "No horário marcado, as propostas abrem juntas e o menor total vence, com critérios de desempate fixos." },
  { t: "Análise", d: "O histórico da categoria é comparado com padrões conhecidos e os indícios viram alertas para o compliance." },
];

const PERFIS = [
  {
    t: "Comprador",
    i: <IconeCarrinho />,
    itens: ["Cria cotações com itens, prazo e convidados", "Acompanha quantas propostas chegaram, sem ver valores", "Vê o ranking e o vencedor no encerramento", "Avalia o fornecedor vencedor"],
  },
  {
    t: "Fornecedor",
    i: <IconeCaixa />,
    itens: ["Faz o próprio cadastro com CNPJ", "Recebe convites e envia a proposta", "Altera a proposta até o prazo", "Vê só o próprio resultado"],
  },
  {
    t: "Compliance",
    i: <IconeLupa />,
    itens: ["Recebe os alertas com as evidências numéricas", "Filtra por status e por regra", "Registra a triagem com justificativa", "Mantém o histórico de cada decisão"],
  },
];

const REGRAS = [
  { c: "R1", t: "Proposta de cobertura", d: "Fornecedor que participa com frequência, fica sempre um pouco acima do vencedor e nunca vence." },
  { c: "R2", t: "Rodízio de vencedores", d: "O mesmo grupo disputa várias cotações seguidas e a vitória passa de um para outro." },
  { c: "R3", t: "Preços próximos demais", d: "Propostas de uma mesma cotação com variação muito menor do que a esperada numa disputa real." },
];

const GARANTIAS = [
  { i: <IconeCadeado />, t: "Propostas seladas", d: "Antes do prazo, ninguém vê valores, nem o comprador." },
  { i: <IconeOlhoFechado />, t: "Sigilo entre concorrentes", d: "O fornecedor nunca vê preços ou nomes de outros participantes." },
  { i: <IconeRelogio />, t: "Prazo pelo relógio do servidor", d: "O encerramento não depende de quem está com a tela aberta." },
  { i: <IconeHistorico />, t: "Triagem rastreável", d: "Cada mudança de status guarda quem decidiu, quando e por quê." },
];

/** Conteúdo da landing page, sem leitura de sessão (o header da página cuida disso). */
export function ConteudoLanding() {
  return (
    <>
      <section className="lp-heroi" aria-labelledby="lp-h1">
        <div className="lp-heroi-in">
          <div>
            <p className="sobretitulo revelar">Cotações B2B com integridade</p>
            <h1 id="lp-h1" className="lp-h1 revelar revelar-2">
              Cotação fechada. Proposta <em>lacrada</em> até o prazo.
            </h1>
            <p className="lp-chamada revelar revelar-3">
              Gerencie cotações de ponta a ponta, identifique padrões suspeitos entre fornecedores e fortaleça a
              integridade dos processos de compras.
            </p>
            <div className="lp-botoes revelar revelar-3">
              <Link href="/login" className="btn btn-p btn-g">
                Entrar no Bid Shield
              </Link>
              <a href="#como-funciona" className="btn btn-s btn-g">
                Conhecer o fluxo
              </a>
            </div>
            <ul className="lp-selos">
              <li><IconeCheck /> Propostas seladas</li>
              <li><IconeCheck /> Vencedor por regra fixa</li>
              <li><IconeCheck /> Alertas com evidências</li>
            </ul>
          </div>
          <div className="lp-palco" aria-hidden="true">
            <div className="lp-envelope">
              <svg viewBox="0 0 290 200" preserveAspectRatio="none">
                <path d="M8 10 145 112 282 10" fill="none" stroke="#1B140F" strokeWidth="3" strokeLinejoin="round" />
                <path d="M8 192 112 92M282 192 178 92" fill="none" stroke="#EADFD6" strokeWidth="3" />
                <circle cx="145" cy="112" r="22" fill="#F26B1D" />
                <path d="M136 112l6 6 12-13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="lacre">Lacrada até o prazo</span>
            </div>
            <div className="lp-cartao-flut lp-cf-1">
              <span className="lp-ponto" />
              <span>
                <strong>3 propostas</strong>
                recebidas, valores ocultos
              </span>
            </div>
            <div className="lp-cartao-flut lp-cf-2">
              <span className="regra">R3</span>
              <span>
                <strong>1 indício</strong>
                para o compliance analisar
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="lp-faixa">
        <section id="como-funciona" className="lp-secao" aria-labelledby="lp-fluxo">
          <p className="sobretitulo">Como funciona</p>
          <h2 id="lp-fluxo" className="lp-titulo">Do convite à análise, em quatro passos.</h2>
          <p className="lp-intro">Cada etapa tem uma regra clara, e ninguém precisa confiar na palavra de ninguém.</p>
          <ol className="lp-passos">
            {PASSOS.map((p) => (
              <li key={p.t} className="lp-passo">
                <h3>{p.t}</h3>
                <p>{p.d}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section id="perfis" className="lp-secao" aria-labelledby="lp-perfis">
        <p className="sobretitulo">Perfis</p>
        <h2 id="lp-perfis" className="lp-titulo">Um lugar para cada papel.</h2>
        <p className="lp-intro">Cada pessoa vê apenas o que o seu papel permite. A permissão vem da conta, não da tela.</p>
        <div className="lp-perfis">
          {PERFIS.map((p) => (
            <article key={p.t} className="lp-perfil">
              <span className="lp-perfil-icone">{p.i}</span>
              <h3>{p.t}</h3>
              <ul>
                {p.itens.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <div className="lp-escura">
        <section id="analise" className="lp-secao" aria-labelledby="lp-analise">
          <p className="sobretitulo">Análise no encerramento</p>
          <h2 id="lp-analise" className="lp-titulo">Três padrões observados no histórico da categoria.</h2>
          <p className="lp-intro">Os limites são fixos e as evidências aparecem em números, para quem analisa poder conferir.</p>
          <div className="lp-regras">
            {REGRAS.map((r) => (
              <article key={r.c} className="lp-regra">
                <span className="lp-regra-cod">{r.c}</span>
                <h3>{r.t}</h3>
                <p>{r.d}</p>
              </article>
            ))}
          </div>
          <p className="lp-nota">
            Um alerta é um indício, um padrão compatível com a regra. A conclusão é sempre de uma pessoa do compliance,
            que registra a decisão e a justificativa.
          </p>
        </section>
      </div>

      <section id="sigilo" className="lp-secao lp-sigilo" aria-labelledby="lp-sigilo">
        <div>
          <p className="sobretitulo">Sigilo e segurança</p>
          <h2 id="lp-sigilo" className="lp-titulo">Cada um vê só o que é seu.</h2>
          <p className="lp-intro">
            As regras de acesso ficam no banco de dados, não na interface. Esconder um botão nunca é a única proteção.
          </p>
        </div>
        <ul className="lp-garantias">
          {GARANTIAS.map((g) => (
            <li key={g.t} className="lp-garantia">
              {g.i}
              <strong>{g.t}</strong>
              <span>{g.d}</span>
            </li>
          ))}
        </ul>
      </section>

      <div style={{ padding: "0 0 32px" }}>
        <section className="lp-cta" aria-labelledby="lp-cta">
          <div>
            <h2 id="lp-cta">Veja o fluxo completo com dados fictícios.</h2>
            <p>Entre com um perfil de demonstração e troque de papel a qualquer momento pelo header.</p>
          </div>
          <Link href="/login" className="btn btn-g">
            Acessar a demonstração
          </Link>
        </section>
      </div>
    </>
  );
}
