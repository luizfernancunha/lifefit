import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { alimentosRecentes, buscarAlimentos, FONTE_TACO, porcao } from '../api/alimentos'
import type { Alimento } from '../api/alimentos'
import { ApiError } from '../api/client'
import { gramas, inteiro } from '../formatos'
import base from '../styles/base.module.css'
import estilos from './BuscaDeAlimento.module.css'
import { Lupa } from './Icones'
import { Janela } from './Janela'

const PORCOES = [50, 100, 150, 200, 300]

/**
 * Janela de escolher um alimento da tabela e a quantidade em gramas.
 * `aoEscolher` grava; se der erro, a mensagem aparece aqui e a janela continua aberta.
 */
export function BuscaDeAlimento({
  aberta,
  titulo,
  aoFechar,
  aoEscolher,
  comRecentes = false,
}: {
  aberta: boolean
  titulo: string
  aoFechar: () => void
  aoEscolher: (alimento: Alimento, gramas: number) => Promise<void>
  comRecentes?: boolean
}) {
  return (
    <Janela aberta={aberta} titulo={titulo} aoFechar={aoFechar}>
      <Conteudo aoEscolher={aoEscolher} comRecentes={comRecentes} />
    </Janela>
  )
}

function Conteudo({
  aoEscolher,
  comRecentes,
}: {
  aoEscolher: (alimento: Alimento, gramas: number) => Promise<void>
  comRecentes: boolean
}) {
  const [texto, setTexto] = useState('')
  const [resultado, setResultado] = useState<{ busca: string; lista: Alimento[] } | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [recentes, setRecentes] = useState<Alimento[]>([])
  const [escolhido, setEscolhido] = useState<Alimento | null>(null)

  useEffect(() => {
    if (!comRecentes) return
    let ativo = true
    alimentosRecentes().then(
      (lista) => {
        if (ativo) setRecentes(lista)
      },
      () => {},
    )
    return () => {
      ativo = false
    }
  }, [comRecentes])

  // Busca enquanto a pessoa digita, com uma pausa curta para não chamar a cada letra.
  useEffect(() => {
    const busca = texto.trim()
    if (busca.length < 2) return
    let ativo = true
    const espera = setTimeout(() => {
      buscarAlimentos(busca).then(
        (lista) => {
          if (!ativo) return
          setResultado({ busca, lista })
          setFalhou(false)
        },
        () => {
          if (ativo) setFalhou(true)
        },
      )
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [texto])

  if (escolhido) {
    return <Porcao alimento={escolhido} aoVoltar={() => setEscolhido(null)} aoEscolher={aoEscolher} />
  }

  const busca = texto.trim()
  const lista = busca.length >= 2 && resultado ? resultado.lista : null

  return (
    <div className={estilos.busca}>
      <label className={estilos.campoBusca}>
        <Lupa />
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Arroz, frango, banana…"
          aria-label="Buscar alimento"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={80}
          autoFocus
          data-foco-inicial
        />
      </label>

      {falhou && (
        <p role="alert" className={base.erro}>
          Não foi possível buscar agora. Confira a conexão e tente de novo.
        </p>
      )}

      {busca.length < 2 && (
        <>
          {recentes.length > 0 ? (
            <>
              <h3 className={estilos.rotulo}>Usados por você</h3>
              <Lista alimentos={recentes} aoEscolher={setEscolhido} />
            </>
          ) : (
            <p className={estilos.dica}>Digite pelo menos duas letras. Dá para juntar palavras, como “pão francês”.</p>
          )}
        </>
      )}

      {lista && lista.length === 0 && (
        <p className={estilos.dica}>
          Nenhum alimento com “{resultado?.busca}”. Tente uma palavra mais simples, como “frango” em vez de “filé de frango”.
        </p>
      )}
      {lista && lista.length > 0 && <Lista alimentos={lista} aoEscolher={setEscolhido} />}

      <p className={estilos.fonte}>{FONTE_TACO}</p>
    </div>
  )
}

function Lista({ alimentos, aoEscolher }: { alimentos: Alimento[]; aoEscolher: (a: Alimento) => void }) {
  return (
    <ul className={estilos.lista}>
      {alimentos.map((alimento) => (
        <li key={alimento.id}>
          <button type="button" onClick={() => aoEscolher(alimento)}>
            <span className={estilos.nome}>{alimento.nome}</span>
            <span className={estilos.por100}>{inteiro(alimento.kcal)} kcal em 100 g</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Porcao({
  alimento,
  aoVoltar,
  aoEscolher,
}: {
  alimento: Alimento
  aoVoltar: () => void
  aoEscolher: (alimento: Alimento, gramas: number) => Promise<void>
}) {
  const [texto, setTexto] = useState('100')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const quantidade = Number(texto.replace(',', '.'))
  const valida = Number.isFinite(quantidade) && quantidade >= 1 && quantidade <= 5000
  const valores = porcao(alimento, valida ? quantidade : 0)

  async function confirmar(evento: FormEvent) {
    evento.preventDefault()
    if (!valida) {
      setErro('Informe a quantidade em gramas, de 1 a 5000.')
      return
    }
    setErro(null)
    setEnviando(true)
    try {
      await aoEscolher(alimento, Math.round(quantidade * 10) / 10)
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível adicionar. Tente de novo.')
      setEnviando(false)
    }
  }

  return (
    <form className={estilos.porcao} onSubmit={confirmar}>
      <button type="button" className={estilos.voltar} onClick={aoVoltar}>
        Escolher outro alimento
      </button>
      <h3 className={estilos.escolhido}>{alimento.nome}</h3>
      <p className={estilos.por100}>
        Em 100 g: {inteiro(alimento.kcal)} kcal, {inteiro(alimento.carboidrato)} g de carboidrato,{' '}
        {inteiro(alimento.proteina)} g de proteína e {inteiro(alimento.gordura)} g de gordura.
      </p>

      <label className={base.campo}>
        <span>Quantidade em gramas</span>
        <input
          type="text"
          inputMode="decimal"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          aria-invalid={!valida}
          autoFocus
        />
      </label>
      <div className={estilos.porcoes} role="group" aria-label="Quantidades prontas">
        {PORCOES.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={valida && quantidade === g}
            onClick={() => setTexto(String(g))}
          >
            {g} g
          </button>
        ))}
      </div>

      <dl className={estilos.valores}>
        <div>
          <dt>Calorias</dt>
          <dd>{inteiro(valores.kcal)} kcal</dd>
        </div>
        <div>
          <dt>Carboidrato</dt>
          <dd>{inteiro(valores.carboidrato)} g</dd>
        </div>
        <div>
          <dt>Proteína</dt>
          <dd>{inteiro(valores.proteina)} g</dd>
        </div>
        <div>
          <dt>Gordura</dt>
          <dd>{inteiro(valores.gordura)} g</dd>
        </div>
      </dl>

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      <button type="submit" className={`${base.botao} ${estilos.confirmar}`} disabled={enviando}>
        {enviando ? 'Adicionando…' : valida ? `Adicionar ${gramas(quantidade)}` : 'Adicionar'}
      </button>
    </form>
  )
}
