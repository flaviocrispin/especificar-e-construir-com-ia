import { useAgentStore } from '../agentStore.js'

// Casca do painel não modal do TraceBot (T33). A conversa, a cota e o
// "Reiniciar sessão" entram na T34; o comportamento de foco e rolagem, na T35.
function AgentPanel({ id }) {
  const isOpen = useAgentStore((state) => state.isOpen)

  return (
    <section
      id={id}
      role="dialog"
      aria-modal="false"
      aria-labelledby="tracebot-title"
      hidden={!isOpen}
      className="fixed right-4 bottom-24 z-40 flex h-[min(600px,calc(100dvh-8rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xl sm:right-6"
    >
      <header className="border-b border-border px-4 py-3">
        <h2 id="tracebot-title" className="text-base font-semibold">
          TraceBot
        </h2>
        <p className="text-xs text-muted-foreground">Assistente de regras</p>
      </header>
    </section>
  )
}

export default AgentPanel
