import type { Metadata } from "next";
import { FormCadastro } from "@/components/auth/FormCadastro";
import { MolduraAuth } from "@/components/auth/MolduraAuth";

export const metadata: Metadata = { title: "Cadastrar minha empresa" };

export default function Cadastro() {
  return (
    <MolduraAuth
      titulo="Cadastrar minha empresa"
      descricao="Conta de fornecedor: depois do cadastro, os convites de cotação aparecem no seu painel."
    >
      <FormCadastro />
    </MolduraAuth>
  );
}
