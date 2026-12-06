import { Link } from 'react-router-dom'
import { EmailDaEquipe, PaginaLegal } from '../components/PaginaLegal'
import { useLegal } from '../useLegal'

const RESUMO = [
  'Guardamos o que o app usa para funcionar: sua conta, o que você registra e as conversas com seus profissionais.',
  'Peso, medidas, treinos e alimentação são dados de saúde. Só os usamos com a sua autorização, e só os profissionais que acompanham você podem vê-los.',
  'Em "Perto de você", sua localização fica no seu aparelho: o Life Fit recebe só a região, sem o ponto exato, e não a guarda.',
  'Não vendemos seus dados, não mostramos nem mandamos propaganda e não usamos cookies de rastreamento.',
  'Em Conta, você baixa uma cópia de todos os seus dados ou apaga sua conta quando quiser. Ao apagar, seus dados saem do app na hora.',
]

/**
 * Política de privacidade (LGPD), pública. O texto descreve o que o código faz: mudou o que o app guarda ou
 * mostra a alguém, mude aqui também, troque a data e a versão em Usuario.VERSAO_DOS_TERMOS.
 * Rascunho escrito pelo Claude em 17/11/2026 (treino do próprio aluno e do app, e as conversas, em 20/11/2026;
 * bases legais, cópia dos dados e registros de acesso em 23/11/2026; histórico das mensalidades e liberação de
 * encerramento em 24/11/2026; localização, academias perto e lugares de atendimento em 29/11/2026; emails, com o
 * serviço que os entrega, em 06/12/2026): precisa passar por um advogado antes de o site ir ao ar.
 */
export function Privacidade() {
  const { controlador, endereco, email } = useLegal()

  return (
    <PaginaLegal
      titulo="Política de privacidade"
      versao="6 de dezembro de 2026"
      chamada="Como o Life Fit usa os seus dados, quem pode ver cada um e como você apaga tudo."
      resumo={RESUMO}
      outra={{ para: '/termos', rotulo: 'Termos de uso' }}
    >
      <h2>Quem cuida dos seus dados</h2>
      <p>
        O responsável pelos seus dados (o controlador, nas palavras da Lei Geral de Proteção de Dados, a LGPD) é{' '}
        {controlador ?? 'a equipe do Life Fit'}
        {endereco && <>, com endereço em {endereco}</>}.
        {email && (
          <>
            {' '}
            Para qualquer pedido ou dúvida sobre os seus dados, escreva para <EmailDaEquipe email={email} />.
          </>
        )}
      </p>

      <h2>Que dados guardamos</h2>
      <ul>
        <li>
          <strong>Conta, de todos:</strong> nome, email (e quando você o confirmou), senha e, se você enviar, foto de
          perfil. A senha é guardada embaralhada (em hash): nem a equipe consegue lê-la.
        </li>
        <li>
          <strong>Se você entra com o Google:</strong> o Google nos manda seu nome, seu email e um número que identifica
          sua conta Google, e só isso. Sua senha do Google nunca passa pelo Life Fit, e não temos acesso ao seu Gmail,
          contatos, fotos ou qualquer outra coisa da sua conta Google. Guardamos o número para reconhecer você nas
          próximas vezes; você pode desligar o Google em Conta, depois de criar uma senha.
        </li>
        <li>
          <strong>Profissionais:</strong> CREF ou CRN, especialidade, apresentação, mensalidade e os lugares onde
          atende presencialmente (o tipo, o nome, o endereço, o ponto no mapa e a observação).
        </li>
        <li>
          <strong>Alunos, dados de saúde:</strong> sexo, idade, altura, peso, nível de atividade e objetivo (em "Meus
          dados"); peso e medidas da Evolução; treinos, com carga e repetições de cada série; alimentos e água do
          diário; a meta de calorias; as fichas de treino (as que seus profissionais montam, as que você monta e as que
          o app sugere) e o plano alimentar; e as respostas do gerador de treino (quantos dias por semana, há quanto
          tempo você treina, onde e quanto tempo por treino).
        </li>
        <li>
          <strong>Acompanhamentos:</strong> os pedidos, a situação de cada um, a mensalidade combinada, cada
          mensalidade que o profissional confirmou (o dia, o valor, até quando vale e, se ele desfez, quando) e, se
          houver, o dia em que a equipe liberou o encerramento antes do fim do mês pago.
        </li>
        <li>
          <strong>Conversas:</strong> as mensagens trocadas entre aluno e profissional, com o dia e a hora do envio e
          se cada uma foi lida, editada ou apagada. O texto das mensagens fica cifrado no banco de dados (veja
          "Segurança").
        </li>
        <li>
          <strong>Emails que mandamos:</strong> de cada link mandado por email (para confirmar o email ou criar uma
          senha nova), para qual endereço foi, quando e até quando vale; o código do link fica só embaralhado (em
          hash), como a senha. De cada aviso da equipe por email, o texto e, para cada conta, quando ele foi mandado.
        </li>
        <li>
          <strong>Registros de acesso:</strong> quando você entra, sai, cria a conta, troca a senha, pede ou cria uma
          senha nova pelo email, confirma o email, aceita os termos, baixa seus dados ou apaga a conta, o app guarda o
          endereço IP, a data e a hora. O Marco Civil da Internet
          (Lei 12.965/2014, art. 15) manda guardar esses registros por 6 meses. A empresa de hospedagem também pode
          registrar dados de acesso para manter o servidor funcionando e seguro.
        </li>
      </ul>

      <h2>Para que usamos e com que base na lei</h2>
      <p>A LGPD só permite usar dados pessoais com uma base legal. Estas são as nossas, para cada uso:</p>
      <ul>
        <li>
          <strong>Criar e manter sua conta, deixar você entrar, levar as mensagens e registrar os acompanhamentos:</strong>{' '}
          é o serviço que você pediu ao criar a conta (execução de contrato, LGPD, art. 7º, V).
        </li>
        <li>
          <strong>Mandar emails:</strong> o link para confirmar seu email (ao criar a conta, ou quando você pede
          outro), o link para criar uma senha nova (só quando você pede) e avisos importantes da equipe, como um
          incidente de segurança ou uma mudança nos termos ou nesta política. É parte do serviço (execução de contrato,
          art. 7º, V), e avisar sobre um incidente que possa trazer risco a você é também uma obrigação da LGPD (art.
          48; cumprimento de obrigação legal, art. 7º, II). Não mandamos propaganda por email.
        </li>
        <li>
          <strong>Mostrar a qualquer visitante o perfil público dos profissionais aprovados, com os lugares onde
          atendem:</strong>{' '}
          faz parte do serviço que o profissional pediu ao se cadastrar (execução de contrato, art. 7º, V).
        </li>
        <li>
          <strong>Mostrar academias e profissionais perto de você e achar um endereço:</strong> é o que você pede ao
          usar essas telas (execução de contrato, art. 7º, V). A localização e o CEP não são guardados.
        </li>
        <li>
          <strong>Conferir o CREF ou o CRN antes de aprovar um profissional:</strong> para a segurança dos alunos
          (legítimo interesse, art. 7º, IX).
        </li>
        <li>
          <strong>
            Calcular suas metas de calorias e de água, sugerir um treino, registrar seu treino, sua dieta e sua
            evolução e mostrar isso aos seus profissionais:
          </strong>{' '}
          são dados de saúde, e só os usamos com a autorização que você dá ao criar a conta (consentimento, art. 11,
          I).
        </li>
        <li>
          <strong>Guardar os registros de acesso e limitar tentativas de senha:</strong> o Marco Civil da Internet manda
          guardar os registros (cumprimento de obrigação legal, art. 7º, II), e eles também servem para proteger sua
          conta (legítimo interesse, art. 7º, IX).
        </li>
        <li>
          <strong>Atender pedidos de autoridades:</strong> quando a lei ou uma ordem judicial obrigar (art. 7º, II e
          VI).
        </li>
      </ul>
      <p>Não usamos seus dados para propaganda, não os vendemos e não montamos perfis para vender coisas a você.</p>

      <h2>Quem vê seus dados</h2>
      <ul>
        <li>
          <strong>Seus profissionais.</strong> Quando você pede acompanhamento, o profissional vê seu nome e sua foto.
          Com o acompanhamento ativo, o treinador vê suas fichas (inclusive as que você montou e as que o app sugeriu),
          seus treinos, sua evolução e, de "Meus dados", seu objetivo, nível de atividade, idade, altura e peso; o
          nutricionista vê todos os seus dados de "Meus dados", sua evolução, seu diário, seu plano alimentar e sua
          meta. Quando o acompanhamento
          acaba, eles deixam de ver.
        </li>
        <li>
          <strong>Visitantes</strong> veem só o perfil público dos profissionais aprovados: nome, foto, especialidade,
          apresentação, mensalidade e os lugares onde atendem presencialmente. Email e CREF ou CRN não aparecem.
        </li>
        <li>
          <strong>A equipe do Life Fit.</strong> Quem aprova profissionais vê o nome, o email (e se ele já foi
          confirmado) e o CREF ou CRN de quem se cadastra como profissional. Para liberar um encerramento antes do fim
          do mês pago, a equipe vê os acompanhamentos no mês pago: os nomes do aluno e do profissional e até quando vai
          o mês pago. Fora isso, a equipe só acessa dados quando precisa, para manter o app funcionando, corrigir um
          problema ou cumprir a lei.
        </li>
        <li>
          <strong>O Google</strong>, só se você escolher entrar com ele: ele fica sabendo que você entrou no Life Fit,
          conforme a política de privacidade do próprio Google.
        </li>
        <li>
          <strong>O serviço que entrega os emails</strong> (Resend, uma empresa dos Estados Unidos): recebe o endereço
          e o texto de cada email que o Life Fit manda (o link ou o aviso da equipe), e mais nada: nem o seu nome, nem
          os seus dados de saúde. Ele guarda os emails por um tempo, para registrar a entrega, em servidores fora do
          Brasil (LGPD, art. 33). Um email que já chegou fica na sua caixa de entrada, mesmo se você apagar a conta.
        </li>
        <li>
          <strong>Os serviços públicos de mapas</strong> (ViaCEP, para o CEP; Nominatim e Overpass, do OpenStreetMap,
          para endereços e para a lista de academias), que o nosso servidor consulta. Eles recebem só o CEP, o
          endereço procurado ou o ponto marcado, nunca o seu nome, email ou outro dado da sua conta. Os do
          OpenStreetMap ficam fora do Brasil (LGPD, art. 33).
        </li>
        <li>
          <strong>A empresa de hospedagem</strong> do site e do banco de dados, que pode guardá-los em servidores fora
          do Brasil (LGPD, art. 33).
        </li>
        <li>
          <strong>Autoridades</strong>, quando a lei ou uma ordem judicial obrigar.
        </li>
      </ul>

      <h2>Localização e academias perto</h2>
      <ul>
        <li>
          Para mostrar academias e profissionais perto de você, o app pede a localização do aparelho ou o seu CEP. A
          localização é usada no seu aparelho: o nosso servidor recebe só o quadrado de uns 11 km onde você está, sem o
          ponto exato, e não guarda nem isso. A distância até cada lugar é calculada no seu aparelho.
        </li>
        <li>
          O CEP, se você usar, passa pelo nosso servidor só para achar o bairro e a cidade, e não é guardado.
        </li>
        <li>
          O lugar que você escolheu fica só na aba aberta do navegador e some quando você a fecha.
        </li>
        <li>
          Se você é profissional e usa "Estou no lugar" ao cadastrar onde atende, o ponto exato vai para o servidor,
          para achar o endereço, e vira o ponto público desse lugar.
        </li>
        <li>
          "Abrir no mapa" abre o lugar no Google Maps, que segue a política de privacidade do Google.
        </li>
      </ul>

      <h2>Pagamento</h2>
      <p>
        O Life Fit não recebe nem guarda dados de cartão ou de conta bancária. Hoje a mensalidade é combinada e paga
        direto ao profissional, fora do app, e o app guarda só as confirmações do profissional: o dia, o valor e até
        quando cada mensalidade vale.
      </p>

      <h2>Cookies e o que fica no seu navegador</h2>
      <ul>
        <li>Um cookie de sessão, que mantém você conectado por até 14 dias. Sem ele não dá para entrar no app.</li>
        <li>A escolha do tema, claro ou escuro, guardada só no seu navegador.</li>
        <li>O lugar que você escolheu em "Perto de você", guardado só na aba aberta e apagado quando ela fecha.</li>
      </ul>
      <p>Não usamos cookies de propaganda nem de contagem de visitas.</p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto sua conta existir. Você pode apagar um registro quando quiser (um peso da Evolução, um alimento do
        diário) ou a conta inteira.
      </p>
      <p>
        Nas conversas, quem enviou uma mensagem pode editá-la por até 15 minutos e apagá-la para todos por até 1 hora
        depois do envio. Na mensagem editada, o texto novo substitui o antigo, que não fica guardado. Na apagada para
        todos, o texto sai do servidor, e os dois lados veem só o aviso de que ela foi apagada. Já "Apagar para mim",
        que vale a qualquer momento, tira a mensagem só da sua tela: ela continua guardada, e a outra pessoa continua
        vendo. As mensagens continuam guardadas depois que o acompanhamento acaba (a conversa só deixa de abrir) e saem
        quando você ou a outra pessoa apaga a conta.
      </p>
      <p>
        Ao apagar a conta, saem na hora: sua conta e sua foto, seus dados de saúde, seus treinos, seu diário, sua
        evolução, seus pedidos e acompanhamentos, os lugares onde você atende (se você é profissional), o registro
        dos emails que mandamos a você e as mensagens das suas conversas, dos dois lados. Se você é profissional, as fichas e os planos que montou para seus alunos continuam com eles, sem o seu nome, até um novo
        profissional montar os dele.
      </p>
      <p>
        Os links mandados por email valem 1 hora (senha nova) ou 48 horas (confirmar o email), servem uma vez só e
        saem do banco de dados um ou dois dias depois de vencer.
      </p>
      <p>
        Os registros de acesso ficam 6 meses e saem sozinhos depois, mesmo que você apague a conta antes: a lei manda
        guardá-los por esse tempo.
      </p>
      <p>
        Cópias de segurança do banco de dados, se existirem, podem guardar esses dados por mais um tempo, até serem
        substituídas.
      </p>

      <h2>Seus direitos</h2>
      <p>A LGPD garante a você, entre outros direitos:</p>
      <ul>
        <li>saber se tratamos seus dados e ter acesso a eles;</li>
        <li>corrigir dados incompletos, errados ou desatualizados;</li>
        <li>pedir que dados desnecessários sejam apagados ou anonimizados;</li>
        <li>levar seus dados para outro serviço;</li>
        <li>saber com quem compartilhamos seus dados;</li>
        <li>retirar a autorização para os dados de saúde, sabendo que sem ela não dá para usar o app como aluno;</li>
        <li>pedir que os dados usados com a sua autorização sejam apagados.</li>
      </ul>
      <p>
        No próprio app você troca nome, foto e senha, baixa uma cópia de todos os seus dados num arquivo e apaga a
        conta inteira (tudo em Conta), corrige seus dados (em Dieta, "Meus dados") e apaga registros da Evolução e do
        diário. Para os outros pedidos,{' '}
        {email ? (
          <>
            escreva para <EmailDaEquipe email={email} />
          </>
        ) : (
          'fale com a equipe do Life Fit'
        )}
        . Respondemos em até 15 dias.
      </p>
      <p>
        Você também pode reclamar na Autoridade Nacional de Proteção de Dados (
        <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">
          ANPD
        </a>
        ).
      </p>

      <h2>Segurança</h2>
      <p>
        A senha é guardada em hash, o site usa conexão segura (HTTPS) e o cookie de sessão não pode ser lido por
        scripts. Depois de várias senhas erradas seguidas, o app pede para esperar alguns minutos antes de tentar de
        novo, e o site não deixa rodar programas vindos de outros endereços. O link para criar uma senha nova vale 1
        hora e serve uma vez só; criar a senha nova desconecta sua conta de todos os aparelhos. Pedir esse link não
        revela se um email tem conta no Life Fit: a resposta é sempre a mesma. O texto das conversas é guardado
        cifrado, com uma chave que fica fora do banco de dados: uma cópia do banco, sozinha, não basta para lê-lo. A
        cifra não é de ponta a ponta, porque o app precisa abrir as mensagens para mostrá-las a você e ao seu
        profissional. Cada profissional só vê os alunos que acompanha. Nenhum sistema é totalmente seguro: se
        acontecer um incidente que possa trazer risco a você, avisaremos você, por email, e a ANPD, como a lei manda.
      </p>

      <h2>Menores de idade</h2>
      <p>
        O Life Fit é para maiores de 18 anos. Quem tem menos de 18 só pode usar com a autorização de um responsável
        legal.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>
        Quando esta política mudar, avisaremos no app e pediremos que você leia e aceite de novo antes de continuar.
        As regras de uso estão nos <Link to="/termos">Termos de uso</Link>.
      </p>
    </PaginaLegal>
  )
}
