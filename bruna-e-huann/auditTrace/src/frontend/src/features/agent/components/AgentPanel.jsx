import {
  AlertCircle,
  Clock3,
  LoaderCircle,
  Minus,
  RotateCcw,
  Send,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { waitForApiReady } from '@/shared/api/apiReadiness'
import { EmptyState, TraceMascot } from '@/shared/components'
import { Button, Card, Skeleton } from '@/shared/components/ui'
import { useAgentStore } from '../agentStore.js'
import {
  DEFAULT_WEEKLY_LIMIT,
  formatQuotaCounter,
  formatWeeklyLimitNotice,
  isQuotaWarning,
} from '../quotaPresentation.js'
import { getAgentQuota, sendAgentMessage } from '../services/agentApi.js'
import { AgentMessage } from './AgentMessage.jsx'

const MAX_QUESTION_LENGTH = 500
const READINESS_DEADLINE_MS = 75_000
const suggestedQuestions = [
  'O que é R01 e quando ela é disparada?',
  'O que é a R02?',
  'Quando um fornecedor aparece na R03?',
  'Como a R04 encontra riscos indiretos?',
]

function getRefusalKind(question, suggestedRoute) {
  if (suggestedRoute === '/compras') return 'operational'
  if (/\b(?:iso|norma|controle\s+a\.\d)/i.test(question)) return 'standard'
  return 'topic'
}

// Uma preparação por carregamento da página: aquece a API e lê a cota.
// Fica fora do componente para não repetir as chamadas se o painel for
// montado de novo (inclusive pelo StrictMode em desenvolvimento). Em caso de
// falha, a próxima tentativa começa do zero.
let agentPreparation = null

function prepareAgentOnce() {
  agentPreparation ??= waitForApiReady().then(
    () => getAgentQuota().catch(() => null),
    (error) => {
      agentPreparation = null
      throw error
    },
  )
  return agentPreparation
}

function TraceAvatar({ size = 32 }) {
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-soft"
      style={{ width: size, height: size }}
    >
      <TraceMascot size={size - 4} className="translate-y-0.5" />
    </span>
  )
}

function LoadingAnswer() {
  return (
    <Card
      role="status"
      aria-label="Gerando resposta"
      className="gap-3 border-border bg-surface p-4 shadow-xs"
    >
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin text-primary motion-reduce:animate-none"
        />
        <span>Pode levar até 60 s</span>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </Card>
  )
}

function RequestError({ requestState, onRetry }) {
  const isTimeout = requestState.status === 'timeout'
  return (
    <Card
      role="alert"
      className={
        isTimeout
          ? 'gap-3 border-risk-moderate/30 bg-risk-moderate-bg p-4 text-risk-moderate shadow-xs'
          : 'gap-3 border-risk-critical/20 bg-risk-critical-bg p-4 text-risk-critical shadow-xs'
      }
    >
      <div className="flex items-start gap-3">
        {isTimeout ? (
          <Clock3 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        ) : (
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h3 className="font-heading text-sm font-semibold">
              {isTimeout
                ? 'Sem resposta em 60 segundos'
                : 'Não foi possível gerar a resposta'}
            </h3>
            <p className="mt-1 text-sm">{requestState.message}</p>
            {isTimeout && (
              <p className="mt-1 text-sm">
                A pergunta será reenviada sem alterações.
              </p>
            )}
          </div>
          {!requestState.blocked && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-current text-current hover:bg-white/60"
              onClick={onRetry}
            >
              Tentar novamente
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function ColdStart({ elapsedMs, error, onRetry }) {
  const progress = Math.min(
    96,
    Math.floor((elapsedMs / READINESS_DEADLINE_MS) * 96),
  )

  if (error) {
    return (
      <Card
        role="alert"
        className="my-4 gap-3 border-risk-critical/20 bg-surface p-4 shadow-xs"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-risk-critical"
          />
          <div className="space-y-1">
            <h3 className="font-heading text-sm font-semibold">
              Não foi possível preparar o assistente
            </h3>
            <p className="text-sm text-text-secondary">
              A API não respondeu dentro do prazo de inicialização. Tente
              novamente ou abra o modo demonstração.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>
            Tentar novamente
          </Button>
          <Button asChild size="sm" variant="secondary">
            <Link to="/dashboard?fonte=demo">Abrir modo demonstração</Link>
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-full flex-col items-center justify-center gap-3 px-2 py-6 text-center"
    >
      <TraceMascot variant="wave" size={80} />
      <div>
        <h3 className="font-heading text-base font-semibold">
          Preparando o assistente…
        </h3>
        <p className="mt-1 text-sm text-text-secondary">
          Na primeira abertura, a API pode levar até 75 s para despertar.
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Preparando o assistente"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-2 w-full max-w-64 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

function ResetConfirmation({ onCancel, onConfirm }) {
  const cancelRef = useRef(null)
  useEffect(() => cancelRef.current?.focus(), [])

  return (
    <div
      role="alertdialog"
      aria-labelledby="tracebot-reset-title"
      aria-describedby="tracebot-reset-description"
      className="border-b border-risk-critical/20 bg-risk-critical-bg px-4 py-3"
    >
      <h3
        id="tracebot-reset-title"
        className="font-heading text-sm font-semibold text-risk-critical"
      >
        Reiniciar sessão?
      </h3>
      <p
        id="tracebot-reset-description"
        className="mt-1 text-xs text-text-secondary"
      >
        A conversa desta sessão será apagada. Essa ação não pode ser desfeita.
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <Button
          ref={cancelRef}
          type="button"
          size="sm"
          variant="outline"
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={onConfirm}
        >
          Reiniciar sessão
        </Button>
      </div>
    </div>
  )
}

// Painel não modal do TraceBot: uma conversa por sessão, cota semanal e
// "Reiniciar sessão" como única ação que apaga a conversa (spec H5, H6, H10).
function AgentPanel({ id }) {
  const isOpen = useAgentStore((state) => state.isOpen)
  const conversation = useAgentStore((state) => state.conversation)
  const remaining = useAgentStore((state) => state.remaining)
  const resetsAt = useAgentStore((state) => state.resetsAt)
  const messages = conversation.messages
  const [draft, setDraft] = useState('')
  const [requestState, setRequestState] = useState(null)
  const [retryRequest, setRetryRequest] = useState(null)
  const [isConfirmingReset, setIsConfirmingReset] = useState(false)
  const [renderedConversationId, setRenderedConversationId] = useState(
    conversation.id,
  )
  const [readiness, setReadiness] = useState({
    status: 'checking',
    attempt: 0,
    elapsedMs: 0,
  })
  const [quotaLimit, setQuotaLimit] = useState(DEFAULT_WEEKLY_LIMIT)
  const questionFieldRef = useRef(null)
  const messagesRef = useRef(null)
  const activeRequestRef = useRef(null)
  const questionRemaining = MAX_QUESTION_LENGTH - draft.length
  const isSending = requestState?.status === 'loading'
  const isLimitReached = remaining === 0
  const isReady = readiness.status === 'ready'
  const latestResponseId = [...messages]
    .reverse()
    .find(({ role }) => role === 'assistant')?.id
  const characterTone =
    questionRemaining === 0
      ? 'text-risk-critical'
      : questionRemaining <= 50
        ? 'text-risk-moderate'
        : 'text-text-secondary'
  const quotaTone = isLimitReached
    ? 'text-risk-critical'
    : isQuotaWarning(remaining)
      ? 'font-medium text-risk-moderate'
      : 'text-text-secondary'

  // Reiniciar a sessão ou trocar a identidade cria outra conversa: limpa o
  // estado local durante a renderização e cancela a requisição no efeito.
  if (renderedConversationId !== conversation.id) {
    setRenderedConversationId(conversation.id)
    setDraft('')
    setRequestState(null)
    setRetryRequest(null)
  }

  useEffect(() => {
    activeRequestRef.current?.abort()
  }, [conversation.id])

  useEffect(
    () => () => {
      activeRequestRef.current?.abort()
    },
    [],
  )

  // O painel só é montado no primeiro clique e depois fica montado: o
  // aquecimento da API e a leitura da cota rodam uma vez por carregamento da
  // página, na primeira abertura, e não ao carregar as telas (CA7.5, CA6.3).
  useEffect(() => {
    const startedAt = Date.now()
    const elapsedTimer = setInterval(() => {
      setReadiness((current) => ({
        ...current,
        elapsedMs: Date.now() - startedAt,
      }))
    }, 1000)

    let isCurrent = true
    prepareAgentOnce().then(
      (quota) => {
        clearInterval(elapsedTimer)
        if (!isCurrent) return
        setReadiness((current) => ({ ...current, status: 'ready' }))
        if (quota) {
          setQuotaLimit(quota.limit)
          useAgentStore.getState().setQuotaFromServer(quota)
        }
      },
      () => {
        clearInterval(elapsedTimer)
        if (isCurrent) {
          setReadiness((current) => ({ ...current, status: 'error' }))
        }
      },
    )

    return () => {
      isCurrent = false
      clearInterval(elapsedTimer)
    }
  }, [readiness.attempt])

  function retryReadiness() {
    setReadiness((current) => ({
      status: 'checking',
      attempt: current.attempt + 1,
      elapsedMs: 0,
    }))
  }

  useEffect(() => {
    if (isOpen) questionFieldRef.current?.focus()
  }, [isOpen, isReady])

  // Rola só a lista de mensagens até a última (CA10.6), sem mexer na página.
  useEffect(() => {
    const list = messagesRef.current
    if (isOpen && list) list.scrollTop = list.scrollHeight
  }, [isOpen, messages.length, requestState?.status])

  function handleKeyDown(event) {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    if (isConfirmingReset) {
      setIsConfirmingReset(false)
      return
    }
    useAgentStore.getState().minimize()
  }

  async function submitQuestion(question = draft, retryPayload = null) {
    const trimmedQuestion = question.trim()
    if (
      !trimmedQuestion ||
      trimmedQuestion.length > MAX_QUESTION_LENGTH ||
      !isReady ||
      isSending ||
      isLimitReached
    ) {
      return
    }

    const store = useAgentStore.getState()
    let payload = retryPayload
    if (!payload) {
      payload = {
        conversationId: store.conversation.id,
        question: trimmedQuestion,
        history: store.getHistory(),
      }
      store.addMessage({ role: 'user', content: trimmedQuestion })
      setDraft('')
      setRetryRequest(payload)
    }

    const controller = new AbortController()
    activeRequestRef.current?.abort()
    activeRequestRef.current = controller
    setRequestState({ ...payload, status: 'loading', message: '' })
    store.setActivity('loading')

    try {
      const response = await sendAgentMessage({
        ...payload,
        signal: controller.signal,
      })
      const current = useAgentStore.getState()
      current.addMessage({
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
        coverage: response.coverage,
        suggestedRoute: response.suggestedRoute,
        mode: response.mode,
        refusalKind:
          response.coverage === 'none'
            ? getRefusalKind(payload.question, response.suggestedRoute)
            : undefined,
      })
      current.setQuotaFromServer({
        remaining: response.remaining,
        resetsAt: response.resetsAt,
      })
      current.setActivity(current.isOpen ? 'idle' : 'unread')
      setRequestState(null)
      setRetryRequest(null)
    } catch (error) {
      if (controller.signal.aborted) return
      const current = useAgentStore.getState()
      current.setActivity(current.isOpen ? 'idle' : 'unread')
      if (error?.code === 'AGENT_WEEKLY_LIMIT') {
        current.setQuotaFromServer({
          remaining: 0,
          resetsAt: error.details?.resetsAt ?? current.resetsAt,
        })
      }
      const isTimeout =
        error?.code === 'AGENT_TIMEOUT' ||
        error?.code === 'REQUEST_TIMEOUT' ||
        error?.status === 504
      setRequestState({
        ...payload,
        status: isTimeout ? 'timeout' : 'error',
        blocked: error?.code === 'AGENT_WEEKLY_LIMIT',
        message:
          error?.status === 429
            ? error.message
            : isTimeout
              ? 'O ambiente pode estar inicializando. Sua pergunta não foi descontada.'
              : 'Sua pergunta não foi descontada. Tente novamente.',
      })
    } finally {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null
      }
    }
  }

  function retryLastQuestion() {
    if (retryRequest) void submitQuestion(retryRequest.question, retryRequest)
  }

  function handleSubmit(event) {
    event.preventDefault()
    void submitQuestion()
  }

  function confirmReset() {
    setIsConfirmingReset(false)
    useAgentStore.getState().resetSession()
    questionFieldRef.current?.focus()
  }

  return (
    <section
      id={id}
      role="dialog"
      aria-modal="false"
      aria-labelledby="tracebot-title"
      hidden={!isOpen}
      onKeyDown={handleKeyDown}
      // Até 640 px o painel ocupa a tela inteira (CA10.8); acima disso flutua
      // sobre o botão, sem fundo escurecido (CA10.3).
      className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-card text-card-foreground min-[641px]:inset-auto min-[641px]:right-6 min-[641px]:bottom-24 min-[641px]:z-40 min-[641px]:h-[min(600px,calc(100dvh-8rem))] min-[641px]:w-[min(400px,calc(100vw-2rem))] min-[641px]:rounded-xl min-[641px]:border min-[641px]:border-border min-[641px]:shadow-xl"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
        <TraceAvatar size={36} />
        <div className="min-w-0 flex-1">
          <h2
            id="tracebot-title"
            className="font-heading text-base leading-tight font-semibold"
          >
            TraceBot
          </h2>
          <p className="text-xs text-text-secondary">Assistente de regras</p>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Reiniciar sessão"
          title="Reiniciar sessão"
          aria-expanded={isConfirmingReset}
          className="text-risk-critical hover:bg-risk-critical-bg hover:text-risk-critical"
          onClick={() => setIsConfirmingReset(true)}
        >
          <RotateCcw aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Minimizar"
          title="Minimizar"
          onClick={() => useAgentStore.getState().minimize()}
        >
          <Minus aria-hidden="true" />
        </Button>
      </header>

      {isConfirmingReset && (
        <ResetConfirmation
          onCancel={() => setIsConfirmingReset(false)}
          onConfirm={confirmReset}
        />
      )}

      <div
        ref={messagesRef}
        data-slot="agent-messages"
        className="min-h-0 flex-1 overflow-y-auto p-4"
      >
        {!isReady && messages.length === 0 ? (
          <ColdStart
            elapsedMs={readiness.elapsedMs}
            error={readiness.status === 'error'}
            onRetry={retryReadiness}
          />
        ) : messages.length === 0 ? (
          <EmptyState
            mascotVariant="wave"
            title="Pergunte sobre as regras de auditoria"
            description="O TraceBot explica as regras R01 a R04 e mostra os trechos usados. Ele não consulta compras, alertas, fornecedores nem a trilha de auditoria."
            className="min-h-full border-0 bg-transparent px-1 py-4"
            action={
              <div className="flex flex-col gap-2">
                {suggestedQuestions.map((question) => (
                  <Button
                    key={question}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-auto justify-start py-2 text-left whitespace-normal"
                    disabled={isSending || isLimitReached || !isReady}
                    onClick={() => void submitQuestion(question)}
                  >
                    {question}
                  </Button>
                ))}
              </div>
            }
          />
        ) : (
          <div
            role="log"
            aria-label="Mensagens da conversa"
            className="flex flex-col gap-4"
          >
            {messages.map((message) =>
              message.role === 'assistant' ? (
                <div key={message.id} className="flex items-start gap-2">
                  <TraceAvatar size={28} />
                  <div className="min-w-0 flex-1">
                    <AgentMessage
                      message={message}
                      isLatestResponse={message.id === latestResponseId}
                      onSuggestion={(question) => void submitQuestion(question)}
                    />
                  </div>
                </div>
              ) : (
                <AgentMessage key={message.id} message={message} />
              ),
            )}
            {requestState?.status === 'loading' && <LoadingAnswer />}
            {['error', 'timeout'].includes(requestState?.status) && (
              <RequestError
                requestState={requestState}
                onRetry={retryLastQuestion}
              />
            )}
          </div>
        )}
      </div>

      {isLimitReached && (
        <div
          role="status"
          className="shrink-0 border-t border-risk-critical/20 bg-risk-critical-bg px-4 py-2 text-sm font-medium text-risk-critical"
        >
          {formatWeeklyLimitNotice({ limit: quotaLimit, resetsAt })}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="shrink-0 space-y-2 border-t border-border bg-surface px-4 py-3"
      >
        <label htmlFor="agent-question" className="sr-only">
          Digite sua pergunta
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="agent-question"
            ref={questionFieldRef}
            rows={2}
            maxLength={MAX_QUESTION_LENGTH}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void submitQuestion()
              }
            }}
            disabled={!isReady || isSending || isLimitReached}
            placeholder={
              isReady
                ? 'Escreva sua pergunta sobre as regras...'
                : 'Aguarde o assistente ficar pronto'
            }
            aria-invalid={questionRemaining === 0}
            className={`max-h-32 min-h-14 w-full resize-none rounded-md border bg-background px-3 py-2 text-sm leading-5 shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 ${
              questionRemaining === 0
                ? 'border-risk-critical focus-visible:border-risk-critical focus-visible:ring-risk-critical/30'
                : ''
            }`}
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Enviar"
            disabled={!draft.trim() || !isReady || isSending || isLimitReached}
          >
            <Send aria-hidden="true" />
          </Button>
        </div>

        {questionRemaining === 0 && (
          <p role="alert" className="text-xs text-risk-critical">
            Você chegou ao limite de 500 caracteres. Resuma a pergunta para
            continuar.
          </p>
        )}

        {readiness.status === 'error' && messages.length > 0 && (
          <p role="alert" className="text-xs text-risk-critical">
            O assistente está indisponível.{' '}
            <button
              type="button"
              className="font-medium underline underline-offset-2"
              onClick={retryReadiness}
            >
              Tentar novamente
            </button>
          </p>
        )}
        {readiness.status === 'checking' && messages.length > 0 && (
          <p role="status" className="text-xs text-text-secondary">
            Preparando o assistente…
          </p>
        )}
        <div className="space-y-0.5 text-xs">
          <p aria-live="polite" className={quotaTone}>
            {formatQuotaCounter({
              remaining,
              limit: quotaLimit,
              resetsAt,
            })}
          </p>
          <p className="flex flex-wrap justify-between gap-x-3 text-text-secondary">
            <span>
              Não digite dados pessoais: as perguntas são processadas por um
              serviço de IA externo.
            </span>
            <span className={characterTone}>
              {questionRemaining} caracteres restantes
            </span>
          </p>
        </div>
      </form>
    </section>
  )
}

export default AgentPanel
