import { api } from './client'

export type Tipo = 'aluno' | 'treinador' | 'nutricionista'

export type Usuario = {
  id: number
  nome: string
  email: string
  tipo: Tipo
  /** Caminho da foto de perfil (ex.: /uploads/perfil_1.png) ou null. */
  foto: string | null
  meuTreinadorId: number | null
  meuNutricionistaId: number | null
  /** Só para treinador e nutricionista: o perfil só fica público depois de aprovado. */
  aprovacao: 'PENDENTE' | 'APROVADO' | 'RECUSADO' | null
  /** Pode aprovar profissionais (definido na configuração do servidor). */
  admin: boolean
  /** Falta aceitar os termos em vigor (ou, aluno, autorizar os dados de saúde): o app mostra a tela de aceite. */
  termosPendentes: boolean
  /** Tem senha do Life Fit. false na conta criada pelo Google que ainda não criou uma. */
  temSenha: boolean
  /** Entra também pelo Google. */
  entraComGoogle: boolean
  /** Já provou que o email é dela (link do email, senha nova por email ou Google). */
  emailConfirmado: boolean
}

export type DadosRegistro = {
  nome: string
  email: string
  senha: string
  tipo: Tipo
  /** CREF ou CRN; obrigatório para treinador e nutricionista. */
  registroProfissional: string | null
  /** Aceita os Termos de uso e a Política de privacidade (obrigatório). */
  aceitaTermos: boolean
  /** Autoriza o uso dos dados de saúde (obrigatório para aluno). */
  aceitaDadosDeSaude: boolean
}

/** Quem está logado, ou null se ninguém (o servidor responde 204 nesse caso). */
export async function buscarUsuarioAtual(): Promise<Usuario | null> {
  return (await api<Usuario | undefined>('/api/auth/me')) ?? null
}

export function entrar(email: string, senha: string) {
  return api<Usuario>('/api/auth/login', { method: 'POST', body: { email, senha } })
}

export function registrar(dados: DadosRegistro) {
  return api<Usuario>('/api/auth/registrar', { method: 'POST', body: dados })
}

export function sair() {
  return api<void>('/api/auth/logout', { method: 'POST' })
}
