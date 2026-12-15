import Link from "next/link";
import type { Convite } from "@/lib/servidor/acoes/tipos";
import { formatarDataHora } from "@/lib/ui/formatar";
import { SeloCotacao } from "@/components/ui/Selo";
import { Vazio } from "@/components/ui/Vazio";

function proximoPasso(c: Convite): string {
  if (c.status === "aberta") return c.propostaEnviada ? "Ver ou alterar proposta" : "Enviar proposta";
  return c.propostaEnviada ? "Ver resultado" : "Ver detalhes";
}

/** H5: convites do fornecedor. Só aparecem cotações para as quais ele foi convidado. */
export function ListaConvites({ convites }: { convites: Convite[] }) {
  if (convites.length === 0) {
    return (
      <Vazio titulo="Nenhum convite por enquanto">Quando um comprador convidar sua empresa para uma cotação, ela aparece aqui.</Vazio>
    );
  }
  return (
    <div className="folha rolagem">
      <table className="tbl">
        <caption className="so-leitor">Convites recebidos pelo fornecedor</caption>
        <thead>
          <tr>
            <th scope="col">Cotação</th>
            <th scope="col">Prazo (Brasília)</th>
            <th scope="col">Status</th>
            <th scope="col">Sua proposta</th>
            <th scope="col">
              <span className="so-leitor">Ação</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {convites.map((c) => {
            const passo = proximoPasso(c);
            const destaque = c.status === "aberta" && !c.propostaEnviada;
            return (
              <tr key={c.cotacaoId}>
                <td style={{ fontWeight: 600 }}>{c.titulo}</td>
                <td className="num">{formatarDataHora(c.prazo)}</td>
                <td>
                  <SeloCotacao status={c.status} />
                </td>
                <td>{c.propostaEnviada ? (c.status === "aberta" ? "Enviada e lacrada" : "Enviada") : "Não enviada"}</td>
                <td className="dir">
                  <Link
                    href={`/fornecedor/cotacoes/${c.cotacaoId}`}
                    className={destaque ? "btn btn-p" : "btn btn-s"}
                    aria-label={`${passo} ${c.status === "aberta" ? "para" : "de"} ${c.titulo}`}
                  >
                    {passo}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
