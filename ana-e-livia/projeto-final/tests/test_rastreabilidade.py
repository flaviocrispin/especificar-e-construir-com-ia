from pathlib import Path

from ajudantes import criterios_sem_teste

TESTES = Path(__file__).parent
SPEC = TESTES.parent / "docs" / "spec.md"


def test_todo_criterio_da_spec_tem_teste():
    # Cada CS-x.y de docs/spec.md precisa de ao menos um teste test_cs_x_y_*.
    # Um critério novo na spec, sem teste, faz a suíte falhar.
    codigo_dos_testes = [p.read_text(encoding="utf-8") for p in TESTES.glob("test_*.py")]

    assert criterios_sem_teste(SPEC.read_text(encoding="utf-8"), codigo_dos_testes) == []


def test_criterio_sem_teste_e_detectado():
    spec = "**CS-1.1 Cadastro** ...\n**CS-1.10 Substituição agendada** ...\n"
    testes = ["def test_cs_1_1_faixa_aparece():\n    pass\n"]

    # test_cs_1_1_ não cobre o CS-1.10: os números são comparados inteiros.
    assert criterios_sem_teste(spec, testes) == ["CS-1.10"]
