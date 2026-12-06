import { buscarLegal } from './api/legal'
import type { Legal } from './api/legal'
import { useCarregar } from './useCarregar'

/**
 * Quem responde pelos dados, o endereço e o email da equipe, para os Termos, a Política e o rodapé (vêm da configuração do servidor).
 * Os dois ficam null enquanto carrega, se a busca falhar ou se não foram configurados: a página não promete o que
 * não tem.
 */
export function useLegal(): Legal {
  const { carga } = useCarregar(buscarLegal)
  return carga.fase === 'pronto' ? carga.dados : { controlador: null, endereco: null, email: null }
}
