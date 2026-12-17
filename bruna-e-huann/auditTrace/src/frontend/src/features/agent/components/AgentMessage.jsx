import { ChevronDown, CircleHelp, Info, ShieldAlert } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { Link } from 'react-router'
import { Badge, Button, Card } from '@/shared/components/ui'
import { AGENT_ALLOWED_ROUTES } from '../contracts.js'

const allowedRoutes = new Set(AGENT_ALLOWED_ROUTES)
const refusalSuggestions = [
  'O que é R01 e quando ela é disparada?',
  'O que é a R02?',
  'Quando um fornecedor aparece na R03?',
]

function getInternalDestination(href) {
  if (
    typeof href !== 'string' ||
    !href.startsWith('/') ||
    href.startsWith('//')
  ) {
    return null
  }

  const origin = 'https://audittrace.invalid'
  try {
    const url = new URL(href, origin)
    if (url.origin !== origin || !allowedRoutes.has(url.pathname)) return null
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return null
  }
}

function MarkdownAnswer({ answer }) {
  return (
    <div className="agent-markdown min-w-0 text-sm leading-6 text-text-primary">
      <ReactMarkdown
        components={{
          a: ({ href, children }) => {
            const destination = getInternalDestination(href)
            return destination ? (
              <Link
                to={destination}
                className="font-medium text-primary underline underline-offset-2"
              >
                {children}
              </Link>
            ) : (
              <span className="font-medium text-text-secondary">
                {children}
              </span>
            )
          },
          p: ({ children }) => (
            <p className="my-2 first:mt-0 last:mb-0">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>
          ),
          li: ({ children }) => <li className="pl-1">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold">{children}</strong>
          ),
          h1: ({ children }) => (
            <h2 className="mt-4 mb-2 font-heading text-lg font-bold first:mt-0">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="mt-4 mb-2 font-heading text-base font-semibold first:mt-0">
              {children}
            </h3>
          ),
          code: ({ children }) => (
            <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
              {children}
            </code>
          ),
        }}
      >
        {answer}
      </ReactMarkdown>
    </div>
  )
}

function RefusalMessage({ message, onSuggestion }) {
  const kind = message.refusalKind ?? 'topic'

  return (
    <Card
      role="status"
      className="gap-3 border-border bg-surface p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-start gap-3">
        <CircleHelp
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-primary"
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-sm font-semibold">
            {kind === 'operational'
              ? 'Não consulto dados operacionais'
              : kind === 'standard'
                ? 'Esse controle não está na base'
                : 'Posso ajudar com regras de auditoria'}
          </h3>
          <MarkdownAnswer answer={message.content} />

          {kind === 'standard' && (
            <div className="mt-3 space-y-2 rounded-lg bg-muted/60 p-3">
              <p className="text-xs font-medium text-text-secondary">
                Referências ISO presentes na base:
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="neutral">R02 · A.5.3</Badge>
                <Badge variant="neutral">R03 · A.5.19</Badge>
                <Badge variant="neutral">R04 · A.5.21</Badge>
              </div>
            </div>
          )}

          {kind === 'operational' && (
            <Button asChild size="sm" variant="outline" className="mt-3">
              <Link
                to={
                  allowedRoutes.has(message.suggestedRoute)
                    ? message.suggestedRoute
                    : '/compras'
                }
              >
                Abrir o módulo Compras
              </Link>
            </Button>
          )}

          {kind === 'topic' && (
            <div className="mt-3 flex flex-wrap gap-2">
              {refusalSuggestions.map((suggestion) => (
                <Button
                  key={suggestion}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onSuggestion(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

function AgentMessage({
  message,
  isLatestResponse = false,
  onSuggestion = () => {},
}) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[min(90%,48rem)] rounded-2xl rounded-br-md bg-[#140C87] px-4 py-3 text-sm leading-6 whitespace-pre-wrap text-white shadow-xs">
          {message.content}
        </div>
      </div>
    )
  }

  if (message.coverage === 'none') {
    return <RefusalMessage message={message} onSuggestion={onSuggestion} />
  }

  return (
    <Card className="gap-4 border-border bg-surface p-4 shadow-xs sm:p-5">
      {message.coverage === 'partial' && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-risk-moderate/20 bg-risk-moderate-bg px-3 py-2 text-sm text-risk-moderate"
        >
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>Parte da pergunta está fora da base.</span>
        </div>
      )}

      {message.mode === 'basic' && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm text-text-secondary"
        >
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>Resposta montada direto da base de regras, sem IA.</span>
        </div>
      )}

      <MarkdownAnswer answer={message.content} />

      {message.sources?.length > 0 && (
        <section
          aria-label="Fontes citadas"
          className="space-y-2 border-t pt-3"
        >
          <h3 className="text-xs font-semibold tracking-wide text-text-secondary uppercase">
            Fontes
          </h3>
          <div className="space-y-2">
            {message.sources.map((source, index) => (
              <details
                key={`${source.id}-${index}`}
                open={isLatestResponse && index === 0}
                className="group rounded-lg border bg-surface px-3"
              >
                <summary className="flex cursor-pointer list-none items-center gap-2 py-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1 font-medium">
                    {source.title}
                  </span>
                  <Badge variant="neutral">{source.id}</Badge>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-text-secondary transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="border-t py-3">
                  <p className="mb-2 text-xs font-medium text-text-secondary">
                    Trecho da base de regras
                  </p>
                  <blockquote className="border-l-2 border-primary/30 pl-3 text-sm leading-6 whitespace-pre-wrap text-text-secondary">
                    {source.excerpt}
                  </blockquote>
                  {allowedRoutes.has(source.route) && (
                    <Link
                      to={source.route}
                      className="mt-3 inline-flex text-sm font-medium text-primary underline underline-offset-2"
                    >
                      Abrir em Políticas e padrões
                    </Link>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
    </Card>
  )
}

export { AgentMessage, getInternalDestination }
