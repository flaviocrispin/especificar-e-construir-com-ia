import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Detector de conluio em cotações",
  description: "Cotações B2B com alertas de possível conluio entre fornecedores",
};

// Placeholder criado com o esqueleto (tarefa 0.1). A partir daqui, app/ é da Julia.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
