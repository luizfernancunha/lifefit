import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { buscarPerto } from '../api/lugares'
import type { AcademiaPerto, Perto } from '../api/lugares'
import type { Profissional } from '../api/profissionais'
import { Avatar } from '../components/Avatar'
import { OndeEstou } from '../components/OndeEstou'
import {
  alcanceDoRaio,
  celulaDe,
  distanciaEscrita,
  distanciaKm,
  enderecoEscrito,
  guardarOndeEstou,
  linkDoMapa,
  ondeEstouGuardado,
  TIPO_DE_LOCAL,
} from '../lugar'
import type { OndeEstou as Onde } from '../lugar'
import base from '../styles/base.module.css'
import { PAPEL } from '../textos'
import { useCarregar } from '../useCarregar'
import estilos from './PertoDeVoce.module.css'

const RAIOS = [2, 5, 10, 20]
const POR_VEZ = 15

/**
 * Aluno: academias perto (todas as do OpenStreetMap, mais as que os profissionais cadastraram) e os profissionais do
 * Life Fit que atendem presencialmente perto. Só o quadrado de uns 11 km vai para o servidor; a distância e o filtro
 * pelo raio são feitos aqui, e o lugar da pessoa fica só nesta aba.
 */
export function PertoDeVoce() {
  const [ondeEstou, setOndeEstou] = useState<Onde | null>(ondeEstouGuardado)
  const [raio, setRaio] = useState(5)
  const [mostrar, setMostrar] = useState(POR_VEZ)

  const alcance = alcanceDoRaio(raio)
  const celula = ondeEstou ? celulaDe(ondeEstou) : null

  function mudarLugar(onde: Onde) {
    guardarOndeEstou(onde)
    setOndeEstou(onde)
    setMostrar(POR_VEZ)
  }

  function mudarRaio(km: number) {
    setRaio(km)
    setMostrar(POR_VEZ)
  }

  return (
    <section>
      <h1 className={base.titulo}>Perto de você</h1>
      <p className={base.apoio}>
        Academias e profissionais que atendem presencialmente perto de onde você está. Sua localização fica só neste
        aparelho: o Life Fit recebe apenas a região, sem o ponto exato.
      </p>

      <OndeEstou valor={ondeEstou} aoMudar={mudarLugar} />

      {ondeEstou && (
        <fieldset className={estilos.raios}>
          <legend>Até que distância</legend>
          <div>
            {RAIOS.map((km) => (
              <button key={km} type="button" aria-pressed={km === raio} onClick={() => mudarRaio(km)}>
                {km} km
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {/* Outro quadrado ou outro alcance: busca de novo, do zero (a chave troca). Mudar só o raio filtra aqui. */}
      {ondeEstou && celula && (
        <Arredores
          key={`${celula.lat}:${celula.lng}:${alcance}`}
          lat={celula.lat}
          lng={celula.lng}
          alcance={alcance}
          ondeEstou={ondeEstou}
          raio={raio}
          mostrar={mostrar}
          mostrarMais={() => setMostrar((m) => m + POR_VEZ)}
        />
      )}
    </section>
  )
}

type Filtro = { ondeEstou: Onde; raio: number; mostrar: number; mostrarMais: () => void }

function Arredores({ lat, lng, alcance, ...filtro }: { lat: number; lng: number; alcance: number } & Filtro) {
  const buscar = useCallback(() => buscarPerto({ lat, lng }, alcance), [lat, lng, alcance])
  const { carga, recarregar } = useCarregar(buscar)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Procurando o que há perto…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível procurar o que há perto.</strong>
        <button type="button" className={`${base.botaoSec} ${estilos.denovo}`} onClick={recarregar}>
          Tentar de novo
        </button>
      </div>
    )
  }
  return <Resultado dados={carga.dados} {...filtro} />
}

function Resultado({ dados, ondeEstou, raio, mostrar, mostrarMais }: { dados: Perto } & Filtro) {
  const porId = new Map(dados.profissionais.map((p) => [p.id, p]))

  // Cada profissional, pelo lugar dele mais perto, dentro do raio.
  const profissionais = dados.profissionais
    .map((p) => {
      const locais = p.locais
        .map((local) => ({ local, km: distanciaKm(ondeEstou, local) }))
        .sort((a, b) => a.km - b.km)
      return { profissional: p, maisPerto: locais[0] }
    })
    .filter((x) => x.maisPerto && x.maisPerto.km <= raio)
    .sort((a, b) => a.maisPerto.km - b.maisPerto.km)

  const academias = dados.academias
    .map((academia) => ({ academia, km: distanciaKm(ondeEstou, academia) }))
    .filter((x) => x.km <= raio)
    .sort((a, b) => a.km - b.km)

  return (
    <>
      <h2 className={base.subtitulo}>Profissionais que atendem perto</h2>
      {profissionais.length === 0 ? (
        <p className={base.aviso}>
          Nenhum profissional do Life Fit atende presencialmente a até {raio} km.{' '}
          {raio < 20 ? 'Aumente a distância, ou ' : ''}
          <Link to="/profissionais" className={base.link}>
            veja quem atende online
          </Link>
          .
        </p>
      ) : (
        <ul className={base.lista}>
          {profissionais.map(({ profissional, maisPerto }) => (
            <li key={profissional.id} className={`${base.cartao} ${base.pessoa}`}>
              <Avatar nome={profissional.nome} foto={profissional.foto} />
              <div className={base.sobre}>
                <h3>
                  <Link to={`/profissionais/${profissional.id}`}>{profissional.nome}</Link>
                </h3>
                <p>
                  {PAPEL[profissional.tipo]}
                  {profissional.especialidade && `, ${profissional.especialidade}`}
                </p>
                <p>
                  {TIPO_DE_LOCAL[maisPerto.local.tipo]}: {maisPerto.local.nome}, a {distanciaEscrita(maisPerto.km)}
                  {profissional.locais.length > 1 && ` (e mais ${profissional.locais.length - 1})`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className={base.subtitulo}>Academias</h2>
      {!dados.listaPronta ? (
        <p className={base.aviso}>
          <strong>A lista de academias ainda está sendo preparada.</strong>
          Volte daqui a pouco.
        </p>
      ) : academias.length === 0 ? (
        <p className={base.aviso}>
          Não achamos academias a até {raio} km{raio < 20 ? '. Aumente a distância.' : '.'}
        </p>
      ) : (
        <>
          <p className={base.apoio}>
            {academias.length === 1 ? '1 academia' : `${academias.length} academias`} a até {raio} km, da mais perto
            para a mais longe.
          </p>
          <ul className={base.lista}>
            {academias.slice(0, mostrar).map(({ academia, km }) => (
              <ItemDaAcademia key={academia.chave} academia={academia} km={km} porId={porId} />
            ))}
          </ul>
          {academias.length > mostrar && (
            <button type="button" className={`${base.botaoSec} ${estilos.mais}`} onClick={mostrarMais}>
              Mostrar mais academias
            </button>
          )}
        </>
      )}

      <p className={estilos.fonte}>
        Academias:{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © colaboradores do OpenStreetMap
        </a>
        , mais as cadastradas pelos profissionais do Life Fit. A lista pode estar incompleta ou desatualizada: antes de
        ir, confirme com a academia o horário e se ela aceita personal de fora.
      </p>
    </>
  )
}

function ItemDaAcademia({ academia, km, porId }: { academia: AcademiaPerto; km: number; porId: Map<number, Profissional> }) {
  const endereco = enderecoEscrito(academia)
  const quem = academia.profissionais.map((id) => porId.get(id)).filter((p): p is Profissional => p !== undefined)

  return (
    <li className={`${base.cartao} ${estilos.academia}`}>
      <div className={estilos.cabeca}>
        <h3>{academia.nome ?? 'Academia sem nome no mapa'}</h3>
        <span className={base.etiqueta}>{distanciaEscrita(km)}</span>
      </div>
      {endereco && <p>{endereco}</p>}
      {academia.doLifeFit && <p className={estilos.marca}>Cadastrada por um profissional do Life Fit</p>}
      {quem.length > 0 && (
        <p className={estilos.quem}>
          {quem.length === 1 ? 'Atende aqui: ' : 'Atendem aqui: '}
          {quem.map((p, i) => (
            <span key={p.id}>
              {i > 0 && ', '}
              <Link to={`/profissionais/${p.id}`}>{p.nome}</Link>
            </span>
          ))}
        </p>
      )}
      <a href={linkDoMapa(academia)} target="_blank" rel="noopener noreferrer" className={base.link}>
        Abrir no mapa
      </a>
    </li>
  )
}
