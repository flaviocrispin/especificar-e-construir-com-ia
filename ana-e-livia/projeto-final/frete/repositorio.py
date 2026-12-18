"""Leitura e gravação das tabelas de frete em um arquivo JSON."""

import json
import os
from contextlib import contextmanager
from dataclasses import dataclass, field
from pathlib import Path

from frete.modelo import Lote, Modalidade, Versao

if os.name == "nt":
    import msvcrt
else:
    import fcntl

ESQUEMA_ATUAL = 1


@contextmanager
def _lock_exclusivo(arquivo):
    """Lock exclusivo sobre um arquivo aberto, entre processos da mesma máquina.

    Linux e macOS usam fcntl.flock, que espera o tempo que for preciso. O
    Windows usa msvcrt.locking sobre o byte 0, que tenta por cerca de 10
    segundos e depois levanta OSError. Este é o único lugar que sabe qual
    mecanismo foi usado.
    """
    if os.name == "nt":
        arquivo.seek(0)
        msvcrt.locking(arquivo.fileno(), msvcrt.LK_LOCK, 1)
        try:
            yield
        finally:
            arquivo.seek(0)
            msvcrt.locking(arquivo.fileno(), msvcrt.LK_UNLCK, 1)
    else:
        fcntl.flock(arquivo.fileno(), fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(arquivo.fileno(), fcntl.LOCK_UN)


class EsquemaDesconhecido(Exception):
    """O arquivo foi gravado com uma versão de esquema que este código não lê."""


@dataclass
class Estado:
    """Tudo o que o arquivo guarda. Mutável: as operações acrescentam a ele."""

    versao_esquema: int = ESQUEMA_ATUAL
    proximo_seq: int = 1
    modalidades: list[Modalidade] = field(default_factory=list)
    versoes: list[Versao] = field(default_factory=list)
    lotes: list[Lote] = field(default_factory=list)

    def para_dict(self):
        return {
            "versao_esquema": self.versao_esquema,
            "proximo_seq": self.proximo_seq,
            "modalidades": [m.para_dict() for m in self.modalidades],
            "versoes": [v.para_dict() for v in self.versoes],
            "lotes": [l.para_dict() for l in self.lotes],
        }

    @classmethod
    def de_dict(cls, dados):
        return cls(
            versao_esquema=dados["versao_esquema"],
            proximo_seq=dados["proximo_seq"],
            modalidades=[Modalidade.de_dict(m) for m in dados["modalidades"]],
            versoes=[Versao.de_dict(v) for v in dados["versoes"]],
            lotes=[Lote.de_dict(l) for l in dados["lotes"]],
        )


class Repositorio:
    """O arquivo JSON das tabelas de frete."""

    def __init__(self, caminho):
        self.caminho = Path(caminho)
        self.trava = self.caminho.with_suffix(".lock")

    @contextmanager
    def transacao(self):
        """Uma escrita por vez: trava, relê o arquivo, entrega o estado e grava.

        O lock em frete.lock (ver _lock_exclusivo) faz o papel do
        SELECT ... FOR UPDATE do design. Se der erro dentro do with, nada é gravado. Se o estado não
        mudou, o arquivo também não é regravado. Na primeira escrita, cria a
        pasta dos dados, se ela ainda não existir.
        """
        self.caminho.parent.mkdir(parents=True, exist_ok=True)
        with open(self.trava, "a") as trava, _lock_exclusivo(trava):
            estado = self.carregar()
            antes = estado.para_dict()
            yield estado
            if estado.para_dict() != antes:
                self.salvar(estado)

    def carregar(self):
        """Lê o arquivo. Se ele ainda não existe, devolve um estado vazio."""
        if not self.caminho.exists():
            return Estado()

        dados = json.loads(self.caminho.read_text(encoding="utf-8"))
        versao = dados.get("versao_esquema")
        if versao != ESQUEMA_ATUAL:
            raise EsquemaDesconhecido(
                f"{self.caminho}: versão de esquema {versao!r}; "
                f"este código só lê a versão {ESQUEMA_ATUAL}."
            )
        return Estado.de_dict(dados)

    def salvar(self, estado):
        """Grava o estado inteiro, em UTF-8 legível e indentado.

        A gravação é atômica: escreve num arquivo .tmp ao lado, força os dados
        para o disco (fsync) e só então troca o .tmp pelo arquivo final com
        os.replace. Se algo falhar antes da troca, o arquivo final continua
        como estava e o .tmp é apagado. Cria a pasta dos dados, se preciso.
        """
        self.caminho.parent.mkdir(parents=True, exist_ok=True)
        texto = json.dumps(estado.para_dict(), ensure_ascii=False, indent=2)
        temporario = self.caminho.with_name(self.caminho.name + ".tmp")
        try:
            with open(temporario, "w", encoding="utf-8") as arquivo:
                arquivo.write(texto + "\n")
                arquivo.flush()
                os.fsync(arquivo.fileno())
            os.replace(temporario, self.caminho)
        except BaseException:
            temporario.unlink(missing_ok=True)
            raise
