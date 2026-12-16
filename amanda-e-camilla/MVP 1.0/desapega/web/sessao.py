"""Quem está logado. O login em si é de outra spec (plano, seção 1: Login).

A listagem só recebe uma função `usuario_atual(requisicao)`. Até a spec de
cadastro e login existir, a função padrão diz que ninguém está logado, e as
rotas que exigem login negam o acesso (TechDesign: rotas negam por padrão).
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class UsuarioAtual:
    id: str


def ninguem_logado(requisicao) -> UsuarioAtual | None:
    return None
