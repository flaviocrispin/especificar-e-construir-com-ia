/** Substituto de `cookies()` do next/headers para os testes: um pote de cookies por "navegador". */
export const pote = new Map<string, string>();

export const modulo = {
  cookies: async () => ({
    getAll: () => [...pote].map(([name, value]) => ({ name, value })),
    get: (name: string) => (pote.has(name) ? { name, value: pote.get(name)! } : undefined),
    set: (name: string, value: string, options?: { maxAge?: number }) => {
      if (options?.maxAge === 0 || value === "") pote.delete(name);
      else pote.set(name, value);
    },
    delete: (name: string) => void pote.delete(name),
  }),
};
