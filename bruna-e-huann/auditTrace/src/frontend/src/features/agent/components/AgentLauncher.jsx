import { lazy, Suspense, useState } from 'react'
import { TraceMascot } from '@/shared/components/TraceMascot'
import { cn } from '@/lib/utils'
import { useAgentStore } from '../agentStore.js'

// O painel (e com ele o cliente da API) só é baixado no primeiro clique
// (spec CA10.9). Depois disso ele fica montado e só é escondido ao minimizar.
const AgentPanel = lazy(() => import('./AgentPanel.jsx'))

const AGENT_PANEL_ID = 'tracebot-panel'

function AgentLauncher() {
  const isOpen = useAgentStore((state) => state.isOpen)
  const open = useAgentStore((state) => state.open)
  const minimize = useAgentStore((state) => state.minimize)
  const [hasLoadedPanel, setHasLoadedPanel] = useState(isOpen)

  function togglePanel() {
    if (isOpen) {
      minimize()
      return
    }
    setHasLoadedPanel(true)
    open()
  }

  return (
    <>
      {hasLoadedPanel && (
        <Suspense fallback={null}>
          <AgentPanel id={AGENT_PANEL_ID} />
        </Suspense>
      )}
      <div className="group fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
        <button
          type="button"
          aria-label={isOpen ? 'Minimizar TraceBot' : 'Abrir TraceBot'}
          aria-expanded={isOpen}
          aria-describedby="tracebot-launcher-tip"
          {...(hasLoadedPanel ? { 'aria-controls': AGENT_PANEL_ID } : {})}
          onClick={togglePanel}
          className={cn(
            'grid size-14 place-items-center overflow-hidden rounded-full border border-border bg-card shadow-lg transition-transform',
            'hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none',
            isOpen && 'ring-2 ring-primary',
          )}
        >
          <TraceMascot size={48} className="translate-y-1" />
        </button>
        <span
          id="tracebot-launcher-tip"
          role="tooltip"
          className="pointer-events-none absolute right-0 bottom-full mb-2 rounded-md bg-primary-deep px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        >
          Assistente de regras
        </span>
      </div>
    </>
  )
}

export { AGENT_PANEL_ID, AgentLauncher }
