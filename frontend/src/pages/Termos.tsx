import { Link } from 'react-router-dom'
import { EmailDaEquipe, PaginaLegal } from '../components/PaginaLegal'
import { useLegal } from '../useLegal'

const RESUMO = [
  'O Life Fit liga alunos a treinadores e nutricionistas. O aluno também pode montar o próprio treino ou pedir uma sugestão ao app, que não substitui um profissional.',
  'Profissionais precisam de CREF ou CRN válido e só aparecem para os alunos depois da aprovação da equipe.',
  'Hoje a mensalidade é paga direto ao profissional, fora do app.',
  'Aula presencial é combinada direto com o profissional, em academia, parque, praça ou consultório, nunca na casa do aluno.',
  'Você pode encerrar um acompanhamento ou apagar sua conta quando quiser.',
]

/**
 * Termos de uso, públicos. Descrevem as regras que o app já aplica (pedido e aceite, mês pago, aprovação, prazos
 * para editar e apagar mensagens, em lifefit.conversas.* no application.properties).
 * Mudou uma regra? Mude aqui, troque a data e a versão em Usuario.VERSAO_DOS_TERMOS.
 * Rascunho escrito pelo Claude em 17/11/2026 (treino do próprio aluno e do app em 20/11/2026; limite de tentativas,
 * cópia dos dados e endereço em 23/11/2026; histórico das mensalidades, desfazer e liberação da equipe em
 * 24/11/2026; aula presencial e academias perto em 29/11/2026; email da conta, senha nova pelo email e avisos da
 * equipe em 06/12/2026): precisa passar por um advogado antes de o site ir ao ar.
 */
export function Termos() {
  const { controlador, endereco, email } = useLegal()

  return (
    <PaginaLegal
      titulo="Termos de uso"
      versao="6 de dezembro de 2026"
      chamada="As regras para usar o Life Fit, como aluno ou como profissional."
      resumo={RESUMO}
      outra={{ para: '/privacidade', rotulo: 'Política de privacidade' }}
    >
      <h2>O que é o Life Fit</h2>
      <p>
        O Life Fit é uma plataforma que conecta alunos a treinadores e nutricionistas
        {controlador && <>, oferecida por {controlador}</>}
        {endereco && <> (endereço: {endereco})</>}. O aluno escolhe seus profissionais, recebe fichas de treino
        e plano alimentar, registra o que fez e conversa com eles pelo app.
      </p>
      <p>
        Com ou sem treinador, o aluno também pode montar as próprias fichas de treino ou pedir ao app uma sugestão,
        montada por regras fixas a partir das respostas e dos dados que ele informa.
      </p>
      <p>
        O Life Fit não presta serviços de educação física nem de nutrição. Os profissionais são independentes: cada um
        responde pelas orientações que dá, de acordo com as regras do seu conselho.
      </p>

      <h2>Quem pode usar</h2>
      <ul>
        <li>
          É preciso ter 18 anos ou mais. Quem tem menos de 18 só pode usar com a autorização de um responsável legal.
        </li>
        <li>Os dados do cadastro precisam ser verdadeiros, e cada conta é de uma pessoa só.</li>
        <li>
          Use um email seu, que você consiga abrir: é por ele que você confirma a conta, cria uma senha nova se
          esquecer a sua e recebe os avisos importantes da equipe, como um incidente de segurança ou uma mudança nestes
          termos. Enquanto o email não é confirmado, o app mostra um aviso, mas nada fica bloqueado. O Life Fit não
          manda propaganda por email.
        </li>
        <li>
          Você cuida da sua senha e responde pelo que for feito com a sua conta. Se desconfiar que alguém a usou, troque
          a senha em Conta.
        </li>
        <li>
          Se esquecer a senha, use "Esqueci minha senha" na tela de entrar: o app manda para o seu email um link que
          vale por 1 hora e serve uma vez só, e criar a senha nova desconecta sua conta de todos os aparelhos. Quem
          consegue abrir o seu email consegue criar uma senha nova para o seu Life Fit, então cuide também do acesso a
          ele.
        </li>
        <li>
          Você pode entrar com a sua conta Google no lugar da senha. Nesse caso, cuidar do acesso à conta Google também
          é com você: quem entrar nela consegue entrar no seu Life Fit.
        </li>
        <li>
          Para proteger as contas, depois de várias senhas erradas seguidas, ou de pedidos demais em pouco tempo, o app
          pede para esperar alguns minutos antes de tentar de novo.
        </li>
      </ul>

      <h2>Para alunos</h2>
      <ul>
        <li>
          Antes de começar a treinar ou de mudar sua alimentação, converse com um médico, principalmente se você tem
          algum problema de saúde, usa remédios de uso contínuo ou está em gestação.
        </li>
        <li>Pare o exercício e procure ajuda se sentir dor, tontura ou falta de ar.</li>
        <li>
          A sugestão de treino do app é geral: sai de regras fixas, iguais para todos que dão as mesmas respostas, e não
          conhece lesões, doenças ou outras condições de saúde. Ela não é uma prescrição de um profissional de educação
          física. Nas fichas que você mesmo monta, a escolha dos exercícios, das séries e das cargas é sua.
        </li>
        <li>
          A meta de calorias que o app calcula é uma estimativa feita por uma fórmula, não uma prescrição. Quando seu
          nutricionista define uma meta, vale a dele.
        </li>
        <li>
          O que você registra (cargas, alimentos, peso e medidas) precisa ser verdadeiro para seus profissionais
          acompanharem você direito.
        </li>
      </ul>

      <h2>Para profissionais</h2>
      <ul>
        <li>
          O cadastro exige um CREF (treinador) ou CRN (nutricionista) válido e em dia. A equipe confere o registro (e
          vê se o email foi confirmado) antes de aprovar e pode recusar o cadastro.
        </li>
        <li>Você responde, técnica e eticamente, pelas fichas, planos, metas e orientações que passa aos seus alunos.</li>
        <li>
          O treinador também vê as fichas que o aluno montou ou que o app sugeriu, mas não as muda: quem muda é o aluno.
        </li>
        <li>
          Os dados dos seus alunos, principalmente os de saúde, são sigilosos. Use-os só para acompanhar o aluno, não os
          leve para fora do app sem necessidade e não os mostre a ninguém.
        </li>
        <li>
          Depois da aprovação, seu perfil público (nome, foto, especialidade, apresentação, mensalidade e os lugares
          onde você atende presencialmente) aparece para qualquer visitante.
        </li>
        <li>
          Você pode cadastrar até 5 lugares onde atende presencialmente: academias, parques, praças ou consultórios.
          Cadastre só lugares de trabalho, nunca o endereço da sua casa, e nunca a casa de um aluno. Antes de dar aula
          numa academia, confira se ela aceita profissional de fora: as regras de cada academia valem para você.
        </li>
      </ul>

      <h2>Pedido, acompanhamento e pagamento</h2>
      <ul>
        <li>
          O aluno pede acompanhamento a um profissional, que aceita ou recusa. Cada aluno tem no máximo um treinador e um
          nutricionista por vez.
        </li>
        <li>
          Nesta fase, a mensalidade é combinada e paga direto ao profissional, fora do app. O profissional confirma no
          app que recebeu, e o acompanhamento fica ativo. O Life Fit não recebe, não guarda e não intermedeia esse
          pagamento.
        </li>
        <li>
          Cada mensalidade paga vale por 30 dias: o profissional confirma no app cada uma que recebe, e cada confirmação
          soma mais 30 dias, com no máximo um mês adiantado. Aluno e profissional veem todas as confirmações. Uma
          confirmação feita por engano pode ser desfeita pelo profissional em até 24 horas; ela continua na lista,
          marcada como desfeita.
        </li>
        <li>
          Enquanto o pago vale, o profissional não pode encerrar o acompanhamento; o aluno pode encerrar quando quiser.
          Em casos combinados com os dois, como quando o profissional já devolveu o valor ao aluno, a equipe do Life Fit
          pode liberar o profissional para encerrar antes. Reembolso, quando houver, é combinado entre aluno e
          profissional.
        </li>
        <li>
          Quando o acompanhamento acaba, as fichas e o plano alimentar que o aluno já recebeu continuam com ele até um
          novo profissional da mesma área montar os dele. O aluno também pode apagar, quando quiser, as fichas de um
          treinador que não o acompanha mais.
        </li>
      </ul>

      <h2>Aula presencial e academias perto</h2>
      <ul>
        <li>
          A aula ou consulta presencial é combinada direto entre aluno e profissional: o dia, o horário, o lugar e o
          preço. Nesta fase, ela é paga fora do app, como a mensalidade, e o Life Fit não recebe, não guarda e não
          intermedeia esse pagamento.
        </li>
        <li>
          O Life Fit não marca, não acompanha e não fiscaliza os encontros. Eles acontecem só em academias, parques,
          praças ou consultórios, nunca na casa do aluno. Se algo der errado num encontro, fale com a equipe.
        </li>
        <li>
          A lista de academias vem do OpenStreetMap, um mapa aberto feito por voluntários, mais as academias
          cadastradas pelos profissionais. Ela pode estar incompleta ou desatualizada. O Life Fit não tem relação com
          as academias e não responde pelos preços, horários e regras delas, inclusive a entrada de profissional de
          fora.
        </li>
      </ul>

      <h2>Conversas</h2>
      <ul>
        <li>
          Aluno e profissional conversam pelo app desde que o profissional aceita o pedido até o acompanhamento acabar.
        </li>
        <li>
          Quem enviou uma mensagem pode editá-la por até 15 minutos e apagá-la para todos por até 1 hora depois do
          envio. A mensagem editada fica marcada como editada, e a apagada para todos deixa um aviso para os dois.
        </li>
        <li>
          Passado esse prazo, ou numa mensagem que a outra pessoa enviou, você só pode apagar a mensagem da sua tela: a
          outra pessoa continua vendo.
        </li>
      </ul>

      <h2>Conduta</h2>
      <p>
        Não é permitido: ofender, assediar ou ameaçar alguém; enviar conteúdo ilegal, falso ou sem relação com o
        acompanhamento; se passar por outra pessoa; tentar acessar contas ou dados de outras pessoas; usar robôs ou
        programas para fazer pedidos em massa; ou atrapalhar o funcionamento do app. A equipe pode encerrar contas que descumpram estes termos.
      </p>

      <h2>Apagar a conta</h2>
      <p>
        Você pode baixar uma cópia dos seus dados e apagar sua conta quando quiser, em Conta. Ao apagar, seus dados
        saem do app na hora, como explica a{' '}
        <Link to="/privacidade">Política de privacidade</Link>. O profissional com aluno no mês pago só consegue apagar
        a conta depois que esse mês acaba, ou antes, se a equipe liberar o encerramento.
      </p>

      <h2>Limites do serviço</h2>
      <ul>
        <li>
          O app pode ficar fora do ar para manutenção ou por falhas. Fazemos o possível para que isso dure pouco, mas não
          garantimos funcionamento sem interrupções.
        </li>
        <li>
          O Life Fit não responde pelas orientações dos profissionais nem pelos resultados do treino e da dieta, que
          dependem de cada pessoa. As sugestões de treino do app e as fichas montadas pelo próprio aluno não passam
          pela revisão de um profissional.
        </li>
      </ul>

      <h2>Mudanças nestes termos</h2>
      <p>
        Quando estes termos mudarem, avisaremos no app e pediremos que você leia e aceite de novo antes de continuar.
      </p>

      <h2>Lei e contato</h2>
      <p>
        Estes termos seguem as leis do Brasil. Se houver um conflito, ele pode ser levado ao foro da cidade onde você
        mora.
        {email && (
          <>
            {' '}
            Dúvidas sobre estes termos: <EmailDaEquipe email={email} />.
          </>
        )}
      </p>
    </PaginaLegal>
  )
}
