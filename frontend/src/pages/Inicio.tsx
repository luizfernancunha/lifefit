import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import type { Dia } from '../api/diario'
import { iniciarTreino, meuHistorico, minhasFichas, treinoEmAndamento } from '../api/treino'
import type { Ficha, Treino } from '../api/treino'
import { EM_ABERTO, listarVinculos } from '../api/vinculos'
import type { Vinculo } from '../api/vinculos'
import { useAuth } from '../auth/AuthContext'
import { Check } from '../components/Ajuste'
import { AvisoDeEmail } from '../components/AvisoDeEmail'
import { Alerta } from '../components/Icones'
import { SeusProfissionais } from '../components/SeusProfissionais'
import { useDiaDeHoje } from '../diaDeHoje'
import { andamentoDoTreino, fichaDaVez, nomesDasSeries, resumoDaFicha } from '../fichas'
import { hojeIso, inteiro, litros, rotuloDoDia } from '../formatos'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import type { Carga } from '../useCarregar'
import { MeusDados } from './Dieta'
import estilos from './Inicio.module.css'

/** Meta usada para a barra da água enquanto o aluno não tem meta (a mesma sugestão da tela da dieta). */
const AGUA_SUGERIDA = 2000

type DadosDoTreino = [Ficha[], Treino | null, Treino[]]

const buscarTreino = (): Promise<DadosDoTreino> => Promise.all([minhasFichas(), treinoEmAndamento(), meuHistorico()])

const DATA_LONGA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

/** "Sábado, 15 de novembro". */
function hojePorExtenso() {
  const texto = DATA_LONGA.format(new Date())
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Dia (AAAA-MM-DD) de uma data e hora vinda da API. */
const diaDe = (dataHora: string) => dataHora.slice(0, 10)

const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0]

const series = (n: number) => `${n} ${n === 1 ? 'série' : 'séries'}`

/**
 * Início do aluno: o treino do dia, o resumo da dieta de hoje, os profissionais, com os pedidos em aberto, e a porta
 * para "Perto de você".
 * Cada parte carrega sozinha, então uma que falhe não esconde as outras.
 */
export function Inicio() {
  const { usuario } = useAuth()
  const vinculos = useCarregar(listarVinculos)
  const treino = useCarregar(buscarTreino)
  // Acompanha a água registrada pelo painel da direita, na mesma tela.
  const dieta = useDiaDeHoje()
  const [dataDeHoje] = useState(hojePorExtenso)
  if (!usuario) return null

  return (
    <section>
      <h1 className={base.titulo}>Olá, {primeiroNome(usuario.nome)}</h1>
      <p className={base.apoio}>{dataDeHoje}</p>

      <AvisoDeEmail />

      <div className={estilos.hojeCaixa}>
        <div className={estilos.hoje}>
          <TreinoDoDia carga={treino.carga} recarregar={treino.recarregar} vinculos={vinculos.carga} />
          <DietaDeHoje carga={dieta.carga} recarregar={dieta.recarregar} />
        </div>
      </div>

      <SeusProfissionais carga={vinculos.carga} recarregar={vinculos.recarregar} />

      <section className={`${base.cartao} ${estilos.perto}`} aria-labelledby="titulo-perto">
        <h2 id="titulo-perto">Perto de você</h2>
        <p>Academias da sua região e profissionais do Life Fit que atendem presencialmente.</p>
        <Link to="/perto" className={base.botaoSec}>
          Ver o que há perto
        </Link>
      </section>
    </section>
  )
}

/* ----- Treino do dia ----- */

function TreinoDoDia({
  carga,
  recarregar,
  vinculos,
}: {
  carga: Carga<DadosDoTreino>
  recarregar: () => void
  vinculos: Carga<Vinculo[]>
}) {
  const navegar = useNavigate()
  const [comecando, setComecando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function comecar(ficha: Ficha) {
    setErro(null)
    setComecando(true)
    try {
      await iniciarTreino(ficha.id)
      navegar('/treino')
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível começar o treino. Tente de novo.')
      setComecando(false)
      // Se já havia um treino aberto (em outra aba, por exemplo), ele passa a aparecer aqui.
      recarregar()
    }
  }

  const andamento = carga.fase === 'pronto' ? carga.dados[1] : null

  return (
    <section className={estilos.treino} aria-labelledby="titulo-treino">
      <h2 id="titulo-treino" className={estilos.rotulo}>
        {andamento ? 'Treino em andamento' : 'Treino do dia'}
      </h2>

      {carga.fase === 'carregando' && <p className={estilos.detalhe}>Carregando seu treino…</p>}

      {carga.fase === 'erro' && (
        <>
          <p className={estilos.texto}>Não foi possível carregar seu treino.</p>
          <div className={estilos.acoes}>
            <button type="button" className={base.botaoSec} onClick={recarregar}>
              Tentar de novo
            </button>
          </div>
        </>
      )}

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      {carga.fase === 'pronto' &&
        (andamento ? (
          <EmAndamento treino={andamento} ficha={carga.dados[0].find((f) => f.id === andamento.fichaId)} />
        ) : carga.dados[0].length > 0 ? (
          <ProximaFicha
            fichas={carga.dados[0]}
            historico={carga.dados[2]}
            comecando={comecando}
            aoComecar={comecar}
          />
        ) : (
          <SemFicha vinculos={vinculos} />
        ))}
    </section>
  )
}

function EmAndamento({ treino, ficha }: { treino: Treino; ficha: Ficha | undefined }) {
  const { total, feitas, atual } = ficha
    ? andamentoDoTreino(ficha, treino)
    : { total: 0, feitas: treino.series.length, atual: null }

  return (
    <>
      <p className={estilos.nome}>{treino.fichaNome}</p>
      {total > 0 && <Barra fracao={feitas / total} />}
      <p className={estilos.detalhe}>
        {total > 0 ? `${feitas} de ${total} séries feitas` : `${series(feitas)} feitas`}
      </p>
      {atual ? (
        <p className={estilos.detalhe}>
          Agora: {atual.item.nome}, {nomesDasSeries(atual.item.series)[atual.numero - 1]}
        </p>
      ) : (
        total > 0 && <p className={estilos.detalhe}>Todas as séries marcadas. Falta concluir o treino.</p>
      )}
      <div className={estilos.acoes}>
        <Link to="/treino" className={base.botao}>
          Continuar treino
        </Link>
      </div>
    </>
  )
}

function ProximaFicha({
  fichas,
  historico,
  comecando,
  aoComecar,
}: {
  fichas: Ficha[]
  historico: Treino[]
  comecando: boolean
  aoComecar: (ficha: Ficha) => void
}) {
  const daVez = fichaDaVez(fichas, historico)
  const ultimo = historico.at(0)
  const quando = ultimo?.concluidoEm ? diaDe(ultimo.concluidoEm) : null

  // Já treinou hoje: o cartão mostra o feito, e a próxima ficha fica para depois.
  if (ultimo && quando === hojeIso()) {
    return (
      <>
        <p className={estilos.nome}>{ultimo.fichaNome}</p>
        <p className={estilos.situacao}>
          <span className={estilos.visto}>
            <Check />
          </span>
          Feito hoje, {series(ultimo.series.length)}
        </p>
        {fichas.length > 1 && <p className={estilos.detalhe}>Próximo: {daVez.nome}</p>}
        <div className={estilos.acoes}>
          <Link to="/treino" className={base.botaoSec}>
            Ver fichas
          </Link>
        </div>
      </>
    )
  }

  return (
    <>
      <p className={estilos.nome}>{daVez.nome}</p>
      <p className={estilos.detalhe}>{resumoDaFicha(daVez)}</p>
      {ultimo && quando && (
        <p className={estilos.detalhe}>
          Último treino: {ultimo.fichaNome}, {rotuloDoDia(quando).toLowerCase()}
        </p>
      )}
      <div className={estilos.acoes}>
        <button type="button" className={base.botao} disabled={comecando} onClick={() => aoComecar(daVez)}>
          {comecando ? 'Começando…' : 'Começar treino'}
        </button>
        <Link to="/treino" className={base.botaoSec}>
          Ver fichas
        </Link>
      </div>
    </>
  )
}

/**
 * Sem ficha: o app sugere um treino ou o aluno monta o dele, com ou sem treinador. O texto diz onde está o pedido
 * ao treinador, quando há um.
 */
function SemFicha({ vinculos }: { vinculos: Carga<Vinculo[]> }) {
  const treinador =
    vinculos.fase === 'pronto'
      ? vinculos.dados.find((v) => v.profissional.tipo === 'treinador' && EM_ABERTO.includes(v.status))
      : undefined
  const profissional = treinador?.profissional

  let texto = 'O app sugere um treino a partir dos seus dados, ou você monta a ficha do seu jeito.'
  if (treinador && profissional) {
    const situacao =
      treinador.status === 'PENDENTE'
        ? `Seu pedido para ${profissional.nome} está aguardando resposta.`
        : treinador.status === 'AGUARDANDO_PAGAMENTO'
          ? `${profissional.nome} aceitou seu pedido; as fichas do treinador chegam depois que o pagamento for confirmado.`
          : `${profissional.nome} ainda não montou suas fichas.`
    texto = `${situacao} Enquanto isso, o app sugere um treino, ou você monta o seu.`
  }

  return (
    <>
      <p className={estilos.nome}>Ainda sem ficha</p>
      <p className={estilos.texto}>{texto}</p>
      {vinculos.fase === 'pronto' && !treinador && (
        <p className={estilos.detalhe}>
          Prefere um treinador?{' '}
          <Link to="/profissionais" className={base.link}>
            Ver profissionais
          </Link>
        </p>
      )}
      {profissional && treinador?.status !== 'PENDENTE' && (
        <p className={estilos.detalhe}>
          <Link to={`/conversas/${profissional.id}`} className={base.link}>
            Conversar com {primeiroNome(profissional.nome)}
          </Link>
        </p>
      )}
      <div className={estilos.acoes}>
        <Link to="/treino/gerar" className={base.botao}>
          Gerar meu treino
        </Link>
        <Link to="/treino/fichas/nova" className={base.botaoSec}>
          Montar minha ficha
        </Link>
      </div>
    </>
  )
}

/* ----- Dieta de hoje ----- */

function DietaDeHoje({ carga, recarregar }: { carga: Carga<Dia>; recarregar: () => void }) {
  const [dadosAbertos, setDadosAbertos] = useState(false)

  return (
    <section className={estilos.dieta} aria-labelledby="titulo-dieta">
      <h2 id="titulo-dieta" className={estilos.rotulo}>
        Dieta de hoje
      </h2>

      {carga.fase === 'carregando' && <p className={estilos.detalhe}>Carregando sua dieta…</p>}

      {carga.fase === 'erro' && (
        <>
          <p className={estilos.texto}>Não foi possível carregar sua dieta.</p>
          <div className={estilos.acoes}>
            <button type="button" className={base.botaoSec} onClick={recarregar}>
              Tentar de novo
            </button>
          </div>
        </>
      )}

      {carga.fase === 'pronto' && <ResumoDaDieta dia={carga.dados} aoPedirDados={() => setDadosAbertos(true)} />}

      <MeusDados
        aberta={dadosAbertos}
        metaDoNutricionista={false}
        aoFechar={() => setDadosAbertos(false)}
        aoSalvar={() => {
          setDadosAbertos(false)
          recarregar()
        }}
      />
    </section>
  )
}

function ResumoDaDieta({ dia, aoPedirDados }: { dia: Dia; aoPedirDados: () => void }) {
  const { meta, totais, aguaMl } = dia
  // Arredonda antes de subtrair, como no resumo da dieta, para os números baterem com os de lá.
  const consumidas = Math.round(totais.kcal)

  if (meta.kcal === null) {
    return (
      <>
        <p className={estilos.texto}>Conte um pouco sobre você para o app estimar a sua meta do dia.</p>
        <p className={estilos.detalhe}>
          Hoje: {inteiro(consumidas)} kcal e {litros(aguaMl)} de água.
        </p>
        <div className={estilos.acoes}>
          <button type="button" className={base.botao} onClick={aoPedirDados}>
            Calcular minha meta
          </button>
          <Link to="/dieta" className={base.botaoSec}>
            Abrir a dieta
          </Link>
        </div>
      </>
    )
  }

  const metaAgua = meta.aguaMl ?? AGUA_SUGERIDA

  return (
    <>
      <div className={estilos.medidas}>
        <div>
          <h3 className={estilos.medida}>Calorias</h3>
          <p className={estilos.numero}>
            <strong>{inteiro(consumidas)}</strong> de {inteiro(meta.kcal)} kcal
          </p>
          <Barra fracao={consumidas / meta.kcal} />
          <p className={estilos.situacao}>
            {consumidas > meta.kcal ? (
              <>
                <Alerta tamanho={18} />
                {inteiro(consumidas - meta.kcal)} kcal acima da meta
              </>
            ) : (
              `Restam ${inteiro(meta.kcal - consumidas)} kcal`
            )}
          </p>
        </div>

        <div>
          <h3 className={estilos.medida}>Água</h3>
          <p className={estilos.numero}>
            <strong>{litros(aguaMl)}</strong> de {litros(metaAgua)}
            {meta.aguaMl === null && ' (sugestão)'}
          </p>
          <Barra fracao={aguaMl / metaAgua} />
          {aguaMl >= metaAgua && (
            <p className={estilos.situacao}>
              <span className={estilos.visto}>
                <Check />
              </span>
              Meta batida
            </p>
          )}
        </div>
      </div>

      <div className={estilos.acoes}>
        <Link to="/dieta" className={base.botaoSec}>
          Abrir a dieta
        </Link>
      </div>
    </>
  )
}

/** Barra de progresso; o número sempre aparece em texto ao lado, então ela é só visual. */
function Barra({ fracao }: { fracao: number }) {
  const largura = Math.min(1, Math.max(0, fracao)) * 100
  return (
    <span className={estilos.barra} aria-hidden="true">
      <span style={{ width: `${largura}%` }} />
    </span>
  )
}
