/** Ícones de traço da landing (decorativos: aria-hidden). */
type P = { tamanho?: number };
const base = (t: number) => ({ width: t, height: t, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true });

export const IconeCarrinho = ({ tamanho = 26 }: P) => (
  <svg {...base(tamanho)}><path d="M3 4h2l2.4 11h10.2L20 8H6.2" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></svg>
);
export const IconeCaixa = ({ tamanho = 26 }: P) => (
  <svg {...base(tamanho)}><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5Z" /><path d="M3 7.5 12 12l9-4.5M12 12v9" /></svg>
);
export const IconeLupa = ({ tamanho = 26 }: P) => (
  <svg {...base(tamanho)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m20 20-4.8-4.8M8 10.5h5" /></svg>
);
export const IconeCadeado = ({ tamanho = 22 }: P) => (
  <svg {...base(tamanho)}><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
);
export const IconeRelogio = ({ tamanho = 22 }: P) => (
  <svg {...base(tamanho)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const IconeOlhoFechado = ({ tamanho = 22 }: P) => (
  <svg {...base(tamanho)}><path d="M3 12s3.5-6 9-6c2 0 3.7.8 5 1.8M21 12s-3.5 6-9 6c-2 0-3.7-.8-5-1.8" /><path d="m4 20 16-16" /></svg>
);
export const IconeHistorico = ({ tamanho = 22 }: P) => (
  <svg {...base(tamanho)}><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" /><path d="M4 4v4.5h4.5M12 8v4l2.5 1.5" /></svg>
);
export const IconeCheck = ({ tamanho = 16 }: P) => (
  <svg {...base(tamanho)} strokeWidth={2.6}><path d="m5 12.5 4.5 4L19 7" /></svg>
);
