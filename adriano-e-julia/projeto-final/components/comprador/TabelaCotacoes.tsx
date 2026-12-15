import Link from "next/link";
import type { CotacaoResumoComprador } from "@/lib/servidor/acoes/tipos";
import { formatarDataHora } from "@/lib/ui/formatar";
import { SeloCotacao } from "@/components/ui/Selo";
import { Vazio } from "@/components/ui/Vazio";

function contagem(c: CotacaoResumoComprador): string {
  const n = c.qtdPropostas;
  if (c.status === "aberta") return n === 1 ? "1 recebida" : `${n} recebidas`;
  if (n === 0) return "Nenhuma";
  return n === 1 ? "1 proposta" : `${n} propostas`;
}

/** H4: cotações do comprador. Aberta mostra só quantas propostas chegaram. */
export function TabelaCotacoes({ cotacoes }: { cotacoes: CotacaoResumoComprador[] }) {
  if (cotacoes.length === 0) {
    return (
      <Vazio
        titulo="Nenhuma cotação ainda"
        acao={
          <Link href="/comprador/nova" className="btn btn-p">
            Criar a primeira cotação
          </Link>
        }
      >
        Crie uma cotação e convide os fornecedores da categoria.
      </Vazio>
    );
  }
  return (
    <div className="folha rolagem">
      <table className="tbl">
        <caption className="so-leitor">Cotações criadas pelo comprador</caption>
        <thead>
          <tr>
            <th scope="col">Cotação</th>
            <th scope="col">Categoria</th>
            <th scope="col">Prazo (Brasília)</th>
            <th scope="col">Propostas</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {cotacoes.map((c) => (
            <tr key={c.id} className="linha-link">
              <td>
                <Link href={`/comprador/cotacoes/${c.id}`} style={{ fontWeight: 600 }}>
                  {c.titulo}
                </Link>
              </td>
              <td>{c.categoria}</td>
              <td className="num">{formatarDataHora(c.prazo)}</td>
              <td>{contagem(c)}</td>
              <td>
                <SeloCotacao status={c.status} semPropostas={c.qtdPropostas === 0} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
