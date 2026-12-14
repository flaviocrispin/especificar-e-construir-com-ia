"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Papel } from "@/lib/servidor/acoes/tipos";

const LINKS: Record<Papel, { href: string; rotulo: string; ativo: (caminho: string) => boolean }[]> = {
  comprador: [
    { href: "/comprador", rotulo: "Cotações", ativo: (c) => c === "/comprador" || c.startsWith("/comprador/cotacoes") },
    { href: "/comprador/nova", rotulo: "Nova cotação", ativo: (c) => c === "/comprador/nova" },
  ],
  fornecedor: [{ href: "/fornecedor", rotulo: "Convites", ativo: (c) => c.startsWith("/fornecedor") }],
  compliance: [{ href: "/compliance", rotulo: "Alertas", ativo: (c) => c.startsWith("/compliance") }],
};

/** Links do papel, com a página atual marcada quando `caminho` é conhecido. */
export function ListaNav({ papel, caminho }: { papel: Papel; caminho: string | null }) {
  return (
    <nav className="nav" aria-label="Principal">
      {LINKS[papel].map((l) => (
        <Link key={l.href} href={l.href} aria-current={caminho && l.ativo(caminho) ? "page" : undefined}>
          {l.rotulo}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Navegação do papel. Não é controle de acesso: quem bloqueia rota de outro papel é o proxy.ts.
 * Usa usePathname, então fica dentro de <Suspense> no cabeçalho (fallback: ListaNav sem marcação).
 */
export function NavPapel({ papel }: { papel: Papel }) {
  return <ListaNav papel={papel} caminho={usePathname()} />;
}
