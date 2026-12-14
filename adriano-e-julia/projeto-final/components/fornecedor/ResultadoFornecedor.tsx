import type { CotacaoDoFornecedor } from "@/lib/servidor/acoes/tipos";
import { ResumoProposta } from "./ResumoProposta";

/**
 * H8: o fornecedor vê só se venceu ou não (Versão A do protótipo). Nunca vê posição, valores
 * nem nomes de concorrentes: a ação também não entrega esses dados.
 */
export function ResultadoFornecedor({ cotacao }: { cotacao: CotacaoDoFornecedor }) {
  const { minhaProposta, resultado } = cotacao;
  let titulo: string;
  let texto: string;
  let cor: string;
  if (!minhaProposta) {
    titulo = "Você não enviou proposta para esta cotação.";
    texto = "O prazo terminou sem uma proposta da sua empresa.";
    cor = "var(--tinta-2)";
  } else if (resultado === "venceu") {
    titulo = "Sua proposta venceu.";
    texto = "O comprador deve entrar em contato para os próximos passos.";
    cor = "var(--ok)";
  } else if (resultado === "nao_venceu") {
    titulo = "Sua proposta não venceu.";
    texto = "Obrigado por participar. Os valores dos outros fornecedores continuam sigilosos.";
    cor = "var(--tinta-2)";
  } else {
    titulo = "Resultado em análise.";
    texto = "As propostas foram abertas. O resultado aparece aqui assim que a análise do encerramento terminar.";
    cor = "var(--atencao)";
  }
  return (
    <div className="pilha" style={{ gap: 20 }}>
      <section className="folha folha-pad pilha" style={{ gap: 8, borderLeft: `6px solid ${cor}` }} aria-labelledby="res-titulo">
        <h2 id="res-titulo" className="titulo" style={{ fontSize: 28 }}>
          {titulo}
        </h2>
        <p className="meta">{texto}</p>
      </section>
      {minhaProposta && <ResumoProposta itens={cotacao.itens} proposta={minhaProposta} />}
    </div>
  );
}
