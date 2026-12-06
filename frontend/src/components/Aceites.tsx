import { Link } from 'react-router-dom'
import { CaixaDeMarcar } from './CaixaDeMarcar'

/**
 * As caixas de aceite, com o mesmo texto no cadastro (Login) e na tela de aceite (AceiteDosTermos):
 * os Termos de uso e a Política de privacidade, para todos, e os dados de saúde, só para aluno.
 * A autorização dos dados de saúde diz para que eles servem e que sem ela não dá para usar o app,
 * como a LGPD pede (art. 9, § 3, e art. 11, I). Mudou o texto? Troque também a versão dos termos.
 * Os links abrem em outra aba, para o formulário não se perder.
 */
export function Aceites({
  aluno,
  termos,
  saude,
  aoMudarTermos,
  aoMudarSaude,
}: {
  aluno: boolean
  termos: boolean
  saude: boolean
  aoMudarTermos: (marcada: boolean) => void
  aoMudarSaude: (marcada: boolean) => void
}) {
  return (
    <>
      <CaixaDeMarcar marcada={termos} aoMudar={aoMudarTermos} obrigatoria>
        Tenho 18 anos ou mais, ou a autorização de um responsável, e aceito os{' '}
        <Link to="/termos" target="_blank" rel="noopener">
          Termos de uso
        </Link>{' '}
        e a{' '}
        <Link to="/privacidade" target="_blank" rel="noopener">
          Política de privacidade
        </Link>
        .
      </CaixaDeMarcar>
      {aluno && (
        <CaixaDeMarcar marcada={saude} aoMudar={aoMudarSaude} obrigatoria>
          Autorizo o Life Fit a usar meus dados de saúde (peso, medidas, treinos e alimentação) para registrar minha
          evolução, calcular minhas metas e mostrá-los só aos profissionais que eu escolher. Sem essa autorização não
          dá para usar o app como aluno.
        </CaixaDeMarcar>
      )}
    </>
  )
}
