import { api } from './client'

/**
 * O que os Termos de uso e a Política de privacidade tiram da configuração do servidor (rota pública).
 * `controlador`: quem responde pelos dados, com CPF ou CNPJ. `endereco`: endereço físico. `email`: contato da equipe.
 * null = não configurado.
 */
export type Legal = { controlador: string | null; endereco: string | null; email: string | null }

export const buscarLegal = () => api<Legal>('/api/legal')
