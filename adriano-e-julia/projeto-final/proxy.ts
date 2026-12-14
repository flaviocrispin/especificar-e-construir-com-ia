/**
 * S2 (H2): proteção das rotas por papel e renovação da sessão do Supabase.
 * A regra fica em lib/servidor/rotas.ts. A sessão é conferida pela assinatura do token (getClaims) e o papel
 * vem de `perfis`, nunca do cookie. Sem o Supabase configurado (modo stub), não bloqueia nada.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Papel } from "./lib/servidor/acoes/tipos";
import { decidirAcesso } from "./lib/servidor/rotas";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) return NextResponse.next({ request });

  let resposta = NextResponse.next({ request });
  let cabecalhosDeCache: Record<string, string> = {};
  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, cabecalhos) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of lista) resposta.cookies.set(name, value, options);
        cabecalhosDeCache = cabecalhos ?? {};
        for (const [nome, valor] of Object.entries(cabecalhosDeCache)) resposta.headers.set(nome, valor);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  let papel: Papel | null = null;
  if (id) {
    const { data: perfil } = await supabase.from("perfis").select("papel").eq("id", id).maybeSingle();
    papel = (perfil?.papel as Papel | undefined) ?? null;
  }

  const decisao = decidirAcesso(request.nextUrl.pathname, papel);
  if (decisao.tipo === "seguir") return resposta;

  // O redirecionamento leva junto os cookies renovados e os cabeçalhos que impedem cache da sessão.
  const redirecionamento = NextResponse.redirect(new URL(decisao.para, request.url));
  for (const cookie of resposta.cookies.getAll()) redirecionamento.cookies.set(cookie);
  for (const [nome, valor] of Object.entries(cabecalhosDeCache)) redirecionamento.headers.set(nome, valor);
  return redirecionamento;
}

export const config = {
  // Tudo, menos arquivos estáticos, imagens e o motor Python.
  matcher: ["/((?!_next/static|_next/image|api/motor|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
