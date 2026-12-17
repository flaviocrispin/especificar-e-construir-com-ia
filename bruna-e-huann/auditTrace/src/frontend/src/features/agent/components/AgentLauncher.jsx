import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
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
  const activity = useAgentStore((state) => state.activity)
  const [hasLoadedPanel, setHasLoadedPanel] = useState(isOpen)
  const buttonRef = useRef(null)
  const wasOpenRef = useRef(isOpen)
  const minimizedActivity = isOpen ? 'idle' : activity
  const activityLabel =
    minimizedActivity === 'loading'
      ? 'Gerando resposta'
      : minimizedActivity === 'unread'
        ? 'Nova resposta do TraceBot'
        : ''

  // Minimizar (pelo cabeçalho, pelo Esc ou pelo botão) devolve o foco ao
  // botão flutuante (CA10.4).
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) buttonRef.current?.focus()
    wasOpenRef.current = isOpen
  }, [isOpen])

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
          ref={buttonRef}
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
        {minimizedActivity === 'loading' && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full border-2 border-card bg-primary"
          >
            <LoaderCircle className="size-3 animate-spin text-white motion-reduce:animate-none" />
          </span>
        )}
        {minimizedActivity === 'unread' && (
          <span
            aria-hidden="true"
            className="absolute top-0 right-0 size-3.5 rounded-full border-2 border-card bg-risk-critical"
          />
        )}
        <span id="tracebot-launcher-status" role="status" className="sr-only">
          {activityLabel}
        </span>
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
