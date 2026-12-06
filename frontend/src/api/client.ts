/** Erro devolvido pela API. `status` 0 significa que nem houve resposta. */
export class ApiError extends Error {
  status: number

  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Disparado quando a API recusa um pedido porque a pessoa não aceitou os termos em vigor. */
export const EVENTO_TERMOS_PENDENTES = 'lifefit:termos-pendentes'

type Csrf ={ headerName: string; token: string }
type Opcoes = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown }

let csrf: Promise<Csrf> | null = null

function obterCsrf(): Promise<Csrf> {
  csrf ??= fetch('/api/auth/csrf', { headers: { Accept: 'application/json' } })
    .then((resposta) => {
      if (!resposta.ok) throw new ApiError(resposta.status, 'O servidor não respondeu.')
      return resposta.json() as Promise<Csrf>
    })
    .catch((erro: unknown) => {
      csrf = null
      throw erro
    })
  return csrf
}

/** O token vive na sessão: quem entra ou sai precisa buscar um novo. */
export function renovarCsrf() {
  csrf = null
}

async function enviar(caminho: string, { method = 'GET', body }: Opcoes): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  // FormData (envio de arquivo) leva o próprio Content-Type com o separador; o resto vai como JSON.
  const ehArquivo = body instanceof FormData
  if (body !== undefined && !ehArquivo) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    const { headerName, token } = await obterCsrf()
    headers[headerName] = token
  }
  return fetch(caminho, {
    method,
    headers,
    body: body === undefined ? undefined : ehArquivo ? body : JSON.stringify(body),
  })
}

/**
 * Chama a API do Spring e devolve o JSON da resposta.
 * Lança ApiError com a mensagem do servidor quando a resposta não é 2xx.
 */
export async function api<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const escreve = opcoes.method !== undefined && opcoes.method !== 'GET'
  let resposta: Response
  try {
    resposta = await enviar(caminho, opcoes)
    // Termos pendentes (FiltroDeTermos no servidor): o AuthProvider busca o usuário de novo e a tela de aceite aparece.
    if (resposta.status === 403 && resposta.headers.get('X-Termos-Pendentes') === 'true') {
      window.dispatchEvent(new Event(EVENTO_TERMOS_PENDENTES))
    } else if (resposta.status === 403 && escreve) {
      // 403 numa escrita costuma ser token vencido (sessão expirou): tenta uma vez com token novo.
      renovarCsrf()
      resposta = await enviar(caminho, opcoes)
    }
  } catch (erro) {
    if (erro instanceof ApiError) throw erro
    throw new ApiError(0, 'Sem conexão com o servidor.')
  }

  if (resposta.status === 204) return undefined as T

  const dados: unknown = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const mensagem =
      typeof dados === 'object' && dados !== null && 'mensagem' in dados
        ? String(dados.mensagem)
        : resposta.status >= 500
          ? 'O servidor não respondeu. Tente de novo em instantes.'
          : 'Não foi possível concluir. Tente de novo.'
    throw new ApiError(resposta.status, mensagem)
  }
  return dados as T
}
