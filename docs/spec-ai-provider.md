# AI Provider Spec

## Endpoint

`POST /api/intervene`

Request:

```ts
type InterveneRequest = {
  trigger:
    | 'GUARD_A'
    | 'GUARD_B'
    | 'GUARD_C'
    | 'GUARD_D'
    | 'STOP_REFER'
    | 'CLARIFY'
    | 'NEXT_QUESTION'
  nodeId: string
  stage: string
  question: string
  answer?: string
  sessionSummary: string
}
```

Response:

```ts
type InterveneResponse = {
  message: string
  patch?: {
    nodeId: string
    status?: string
    summary?: string
    nextQuestion?: string
  }
  stop?: boolean
  guardTriggered?: string
}
```

## Provider Registry

`AI_PROVIDER=minimax-direct | vercel-gateway`

`minimax-direct`:

- base URL: `MINIMAX_BASE_URL` or `https://api.minimax.io/v1`
- key: `MINIMAX_API_KEY`
- model: `MINIMAX_MODEL` or `MiniMax-M2.7`

`vercel-gateway`:

- base URL: `AI_GATEWAY_BASE_URL` or `https://ai-gateway.vercel.sh/v1`
- key: `AI_GATEWAY_API_KEY`
- model: `AI_GATEWAY_MODEL` or `minimax/minimax-m2.7`

## Safety

- API key never leaves server.
- AI must return one concise question or STOP text.
- AI cannot mutate commits directly.
- STOP-REFER response sets `stop: true`.
