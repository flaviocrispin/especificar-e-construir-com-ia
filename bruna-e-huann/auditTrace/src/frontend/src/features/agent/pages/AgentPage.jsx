import {
  AlertCircle,
  Bot,
  Clock3,
  LoaderCircle,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { waitForApiReady } from '@/shared/api/apiReadiness'
import { EmptyState, PageHeader, TraceMascot } from '@/shared/components'
import { Badge, Button, Card, Skeleton } from '@/shared/components/ui'
import { useAgentStore } from '../agentStore.js'
import { sendAgentMessage } from '../services/agentApi.js'
import { AgentMessage } from '../components/AgentMessage.jsx'

const MAX_QUESTION_LENGTH = 500
const MAX_SESSION_QUESTIONS = 30
const MAX_CONVERSATIONS = 5
const READINESS_DEADLINE_MS = 75_000
const suggestedQuestions = [
  'O que é R01 e quando ela é disparada?',
  'O que é a R02?',
  'Quando um fornecedor aparece na R03?',
  'Como a R04 encontra riscos indiretos?',
]

function getConversationHistory(conversations, conversationId) {
  const conversation = conversations.find(({ id }) => id === conversationId)
  return (conversation?.messages ?? [])
    .map(({ role, content }) => ({ role, content }))
    .slice(-20)
}

function getRefusalKind(question, suggestedRoute) {
  if (suggestedRoute === '/compras') return 'operational'
  if (/\b(?:iso|norma|controle\s+a\.\d)/i.test(question)) return 'standard'
  return 'topic'
}

function LoadingAnswer() {
  return (
    <Card
      role="status"
      aria-label="Gerando resposta"
      className="gap-4 border-border bg-surface p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin text-primary motion-reduce:animate-none"
        />
        <span>Pode levar até 60 s</span>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-5 h-16 w-full rounded-lg" />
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
          ? 'gap-3 border-risk-moderate/30 bg-risk-moderate-bg p-4 text-risk-moderate shadow-xs sm:p-5'
          : 'gap-3 border-risk-critical/20 bg-risk-critical-bg p-4 text-risk-critical shadow-xs sm:p-5'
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
            <p className="mt-1 text-sm">
              {requestState.message ||
                (isTimeout
                  ? 'O ambiente pode estar inicializando. Sua pergunta não foi descontada.'
                  : 'Sua pergunta não foi descontada. Tente novamente.')}
            </p>
            {isTimeout && (
              <p className="mt-1 text-sm">
                A pergunta será reenviada sem alterações.
              </p>
            )}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="border-current text-current hover:bg-white/60"
            onClick={onRetry}
          >
            Tentar novamente
          </Button>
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
        className="mx-auto my-6 w-full max-w-xl gap-4 border-risk-critical/20 bg-surface p-5 shadow-xs"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-risk-critical"
          />
          <div className="space-y-2">
            <h2 className="font-heading font-semibold">
              Não foi possível preparar o assistente
            </h2>
            <p className="text-sm text-text-secondary">
              A API não respondeu dentro do prazo de inicialização. Tente
              novamente ou abra o modo demonstração.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onRetry}>
            Tentar novamente
          </Button>
          <Button asChild variant="secondary">
            <Link to="/dashboard?fonte=demo">Abrir modo demonstração</Link>
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card
      role="status"
      aria-live="polite"
      className="mx-auto my-6 w-full max-w-xl items-center gap-3 border-0 bg-transparent p-5 text-center shadow-none"
    >
      <TraceMascot variant="wave" size={88} />
      <div>
        <h2 className="font-heading text-lg font-semibold">
          Preparando o assistente
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Na primeira visita, a API pode levar até 75 s para despertar.
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Preparando o assistente"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-xs text-text-secondary">
        O campo de pergunta será liberado quando a API responder.
      </p>
    </Card>
  )
}

function AgentPage() {
  const conversations = useAgentStore((state) => state.conversations)
  const activeConversationId = useAgentStore(
    (state) => state.activeConversationId,
  )
  const sessionId = useAgentStore((state) => state.sessionId)
  const remaining = useAgentStore((state) => state.remaining)
  const activeConversation = conversations.find(
    ({ id }) => id === activeConversationId,
  )
  const messages = activeConversation?.messages ?? []
  const [draft, setDraft] = useState('')
  const [requestState, setRequestState] = useState(null)
  const [retryRequest, setRetryRequest] = useState(null)
  const [panelNotice, setPanelNotice] = useState('')
  const [renderedSessionId, setRenderedSessionId] = useState(sessionId)
  const [readiness, setReadiness] = useState({
    status: 'checking',
    attempt: 0,
    elapsedMs: 0,
    error: null,
  })
  const endOfMessagesRef = useRef(null)
  const activeRequestRef = useRef(null)
  const questionRemaining = MAX_QUESTION_LENGTH - draft.length
  const characterTone =
    questionRemaining === 0
      ? 'text-risk-critical'
      : questionRemaining <= 50
        ? 'text-risk-moderate'
        : 'text-text-secondary'
  const remainingTone =
    remaining === 0
      ? 'text-risk-critical'
      : remaining !== null && remaining <= 5
        ? 'text-risk-moderate'
        : 'text-text-secondary'
  const isSending = requestState?.status === 'loading'
  const hasEmptyConversation = conversations.some(
    ({ messages: conversationMessages }) => conversationMessages.length === 0,
  )
  const conversationLimitReached =
    conversations.length >= MAX_CONVERSATIONS && !hasEmptyConversation
  const latestResponseId = [...messages]
    .reverse()
    .find(({ role }) => role === 'assistant')?.id

  useEffect(() => {
    const controller = new AbortController()
    const startedAt = Date.now()
    const elapsedTimer = setInterval(() => {
      setReadiness((current) => ({
        ...current,
        elapsedMs: Date.now() - startedAt,
      }))
    }, 1000)

    waitForApiReady({ signal: controller.signal }).then(
      () => {
        if (!controller.signal.aborted) {
          setReadiness((current) => ({
            ...current,
            status: 'ready',
            error: null,
          }))
        }
      },
      (error) => {
        if (!controller.signal.aborted) {
          setReadiness((current) => ({
            ...current,
            status: 'error',
            error,
          }))
        }
      },
    )

    return () => {
      clearInterval(elapsedTimer)
      controller.abort()
    }
  }, [readiness.attempt])

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'end',
    })
  }, [activeConversationId, messages.length, requestState?.status])

  // Ao trocar de identidade, a sessão muda: limpa o estado local durante a
  // renderização (padrão do React para ajustar estado a uma prop) e cancela a
  // requisição em andamento no efeito abaixo.
  if (renderedSessionId !== sessionId) {
    setRenderedSessionId(sessionId)
    setDraft('')
    setRequestState(null)
    setRetryRequest(null)
  }

  useEffect(() => {
    activeRequestRef.current?.abort()
  }, [sessionId])

  useEffect(
    () => () => {
      activeRequestRef.current?.abort()
    },
    [],
  )

  function startNewConversation() {
    const conversationId = useAgentStore.getState().createConversation()
    if (!conversationId) {
      setPanelNotice('Limite de 5 conversas por sessão atingido.')
      return
    }
    setPanelNotice('')
    setRequestState(null)
    setRetryRequest(null)
  }

  async function submitQuestion(question = draft, retryPayload = null) {
    const trimmedQuestion = question.trim()
    if (
      !trimmedQuestion ||
      trimmedQuestion.length > MAX_QUESTION_LENGTH ||
      readiness.status !== 'ready' ||
      isSending ||
      remaining === 0
    ) {
      return
    }

    const store = useAgentStore.getState()
    let payload = retryPayload

    if (!payload) {
      let conversationId = store.activeConversationId
      if (!conversationId) conversationId = store.createConversation()
      if (!conversationId) {
        setPanelNotice('Limite de 5 conversas por sessão atingido.')
        return
      }

      const history = getConversationHistory(
        store.conversations,
        conversationId,
      )
      payload = { conversationId, question: trimmedQuestion, history }
      store.addMessage(conversationId, {
        role: 'user',
        content: trimmedQuestion,
      })
      setDraft('')
      setPanelNotice('')
      setRetryRequest(payload)
    }

    const controller = new AbortController()
    activeRequestRef.current?.abort()
    activeRequestRef.current = controller
    setRequestState({ ...payload, status: 'loading', message: '' })

    try {
      const response = await sendAgentMessage({
        ...payload,
        sessionId: store.sessionId,
        signal: controller.signal,
      })
      const refusalKind =
        response.coverage === 'none'
          ? getRefusalKind(payload.question, response.suggestedRoute)
          : undefined
      useAgentStore.getState().addMessage(payload.conversationId, {
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
        coverage: response.coverage,
        suggestedRoute: response.suggestedRoute,
        refusalKind,
      })
      useAgentStore.getState().setRemainingFromServer(response.remaining)
      setRequestState(null)
      setRetryRequest(null)
    } catch (error) {
      if (controller.signal.aborted) return
      if (error?.code === 'AGENT_SESSION_LIMIT') {
        useAgentStore.getState().setRemainingFromServer(0)
      }
      const isTimeout =
        error?.code === 'AGENT_TIMEOUT' ||
        error?.code === 'REQUEST_TIMEOUT' ||
        error?.status === 504
      setRequestState({
        ...payload,
        status: isTimeout ? 'timeout' : 'error',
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

  function retryReadiness() {
    setReadiness({
      status: 'checking',
      attempt: readiness.attempt + 1,
      elapsedMs: 0,
      error: null,
    })
  }

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <PageHeader
        title="Assistente de regras"
        description="Tire dúvidas sobre os controles de auditoria e consulte os trechos que fundamentam cada resposta."
        actions={
          <>
            <Badge variant="informative">
              <ShieldCheck aria-hidden="true" />
              Somente leitura
            </Badge>
            <Badge variant="neutral">
              Base: regras R01 a R04 e ISO/IEC 27001:2022
            </Badge>
          </>
        }
      />

      <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside
          aria-label="Conversas da sessão"
          className="min-w-0 overflow-hidden rounded-xl border bg-surface shadow-xs lg:w-[280px]"
        >
          <div className="flex items-center justify-between gap-2 border-b px-4 py-4">
            <div className="min-w-0">
              <h2 className="font-heading font-semibold">Conversas</h2>
              <Badge variant="neutral" className="mt-1">
                {conversations.length} de {MAX_CONVERSATIONS}
              </Badge>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={startNewConversation}
              disabled={conversationLimitReached || isSending}
            >
              <Plus aria-hidden="true" />
              Nova conversa
            </Button>
          </div>

          {conversationLimitReached && (
            <p
              role="status"
              className="border-b bg-risk-moderate-bg px-4 py-3 text-xs text-risk-moderate"
            >
              Limite de 5 conversas por sessão atingido.
            </p>
          )}
          {panelNotice && (
            <p
              role="status"
              className="border-b px-4 py-3 text-xs text-risk-moderate"
            >
              {panelNotice}
            </p>
          )}

          <ul className="max-h-64 space-y-1 overflow-y-auto p-2 lg:max-h-[calc(74vh-12rem)]">
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  type="button"
                  aria-current={
                    conversation.id === activeConversationId
                      ? 'page'
                      : undefined
                  }
                  onClick={() => {
                    useAgentStore.getState().selectConversation(conversation.id)
                    setPanelNotice('')
                  }}
                  className="w-full rounded-lg px-3 py-3 text-left transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-primary-soft"
                >
                  <span className="block truncate text-sm font-medium">
                    {conversation.title || 'Nova conversa'}
                  </span>
                  <span className="mt-1 block text-xs text-text-secondary">
                    {conversation.questionCount}{' '}
                    {conversation.questionCount === 1
                      ? 'pergunta'
                      : 'perguntas'}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <p className="border-t bg-muted/40 px-4 py-3 text-xs leading-5 text-text-secondary">
            As conversas desta sessão são descartadas ao fechar a aba ou trocar
            de identidade.
          </p>
        </aside>

        <section
          aria-label="Conversa com o Assistente de regras"
          className="flex min-h-[36rem] min-w-0 flex-col overflow-hidden rounded-xl border bg-surface shadow-xs lg:min-h-[min(74vh,760px)]"
        >
          <header className="flex min-w-0 items-center gap-3 border-b px-4 py-3 sm:px-5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <Bot aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-heading text-sm font-semibold">
                {activeConversation?.title || 'Nova conversa'}
              </h2>
              <p className="text-xs text-text-secondary">
                Assistente de regras · somente leitura
              </p>
            </div>
            <Badge variant="neutral">Sessão</Badge>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            {readiness.status === 'checking' ? (
              <ColdStart elapsedMs={readiness.elapsedMs} />
            ) : readiness.status === 'error' ? (
              <ColdStart
                elapsedMs={readiness.elapsedMs}
                error={readiness.error}
                onRetry={retryReadiness}
              />
            ) : messages.length === 0 ? (
              <EmptyState
                mascotVariant="wave"
                title="Pergunte sobre as regras de auditoria"
                description="O assistente explica as regras R01 a R04 e mostra os trechos usados. Não consulta compras, alertas, fornecedores nem a trilha de auditoria."
                className="min-h-full border-0 bg-transparent px-2 py-6"
                action={
                  <div className="flex max-w-3xl flex-wrap justify-center gap-2">
                    {suggestedQuestions.map((question) => (
                      <Button
                        key={question}
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isSending || remaining === 0}
                        onClick={() => void submitQuestion(question)}
                      >
                        {question}
                      </Button>
                    ))}
                  </div>
                }
              />
            ) : (
              <div className="mx-auto flex max-w-4xl flex-col gap-4">
                {messages.map((message) => (
                  <AgentMessage
                    key={message.id}
                    message={message}
                    isLatestResponse={message.id === latestResponseId}
                    onSuggestion={(question) => void submitQuestion(question)}
                  />
                ))}

                {requestState?.conversationId === activeConversationId &&
                  requestState.status === 'loading' && <LoadingAnswer />}
                {requestState?.conversationId === activeConversationId &&
                  ['error', 'timeout'].includes(requestState.status) && (
                    <RequestError
                      requestState={requestState}
                      onRetry={retryLastQuestion}
                    />
                  )}
                <div ref={endOfMessagesRef} />
              </div>
            )}
          </div>

          {remaining === 0 && (
            <div
              role="status"
              className="border-t border-risk-critical/20 bg-risk-critical-bg px-4 py-3 text-sm font-medium text-risk-critical sm:px-5"
            >
              Você usou as 30 perguntas desta sessão.
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="shrink-0 space-y-2 border-t bg-surface px-4 py-3 sm:px-5 sm:py-4"
          >
            <label htmlFor="agent-question" className="sr-only">
              Digite sua pergunta
            </label>
            <div className="flex items-end gap-2">
              <textarea
                id="agent-question"
                rows={3}
                maxLength={MAX_QUESTION_LENGTH}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={
                  readiness.status !== 'ready' || isSending || remaining === 0
                }
                placeholder={
                  readiness.status === 'checking'
                    ? 'Aguarde o assistente ficar pronto'
                    : readiness.status === 'error'
                      ? 'O assistente está indisponível'
                      : 'Escreva sua pergunta sobre as regras...'
                }
                aria-invalid={questionRemaining === 0}
                className={`min-h-20 w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-5 shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 ${
                  questionRemaining === 0
                    ? 'border-risk-critical focus-visible:border-risk-critical focus-visible:ring-risk-critical/30'
                    : ''
                }`}
              />
              <Button
                type="submit"
                disabled={
                  !draft.trim() ||
                  readiness.status !== 'ready' ||
                  isSending ||
                  remaining === 0
                }
              >
                <Send aria-hidden="true" />
                Enviar
              </Button>
            </div>

            {questionRemaining === 0 && (
              <p role="alert" className="text-xs text-risk-critical">
                Você chegou ao limite de 500 caracteres. Resuma a pergunta para
                continuar.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
              <p className="text-text-secondary">
                O assistente só lê a base de regras e não altera nada no
                sistema. Não digite dados pessoais.
              </p>
              <div className="flex shrink-0 items-center gap-3">
                <span className={characterTone}>
                  {questionRemaining} caracteres restantes
                </span>
                <span aria-live="polite" className={remainingTone}>
                  {remaining === null
                    ? `— de ${MAX_SESSION_QUESTIONS} perguntas restantes`
                    : `${remaining} de ${MAX_SESSION_QUESTIONS} perguntas restantes`}
                </span>
              </div>
            </div>
            {readiness.status === 'checking' && (
              <p className="flex items-center gap-2 text-xs text-text-secondary">
                <LoaderCircle
                  aria-hidden="true"
                  className="size-3 animate-spin motion-reduce:animate-none"
                />
                Aguarde o assistente ficar pronto.
              </p>
            )}
            {readiness.status === 'error' && (
              <p className="text-xs text-risk-critical">
                A conexão não foi estabelecida. Use “Tentar novamente” acima.
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  )
}

export { AgentPage, getConversationHistory, getRefusalKind, suggestedQuestions }
