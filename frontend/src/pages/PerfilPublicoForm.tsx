import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import { buscarMeuPerfilProfissional, salvarPerfilProfissional } from '../api/profissionais'
import type { Profissional } from '../api/profissionais'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import estilos from './PerfilPublicoForm.module.css'

/**
 * Profissional: o que aparece no seu perfil público e quanto cobra por mês.
 * Lê pela rota do próprio profissional, e não pela pública, que só devolve cadastro aprovado.
 */
export function PerfilPublicoForm() {
  const { carga } = useCarregar(buscarMeuPerfilProfissional)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando seu perfil…</p>
  if (carga.fase === 'erro') return <p className={base.aviso}>Não foi possível carregar seu perfil público.</p>
  return <Formulario inicial={carga.dados} />
}

function Formulario({ inicial }: { inicial: Profissional }) {
  const [especialidade, setEspecialidade] = useState(inicial.especialidade ?? '')
  const [bio, setBio] = useState(inicial.bio ?? '')
  const [preco, setPreco] = useState(inicial.precoMensal === null ? '' : String(inicial.precoMensal).replace('.', ','))
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvo, setSalvo] = useState(false)

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setSalvo(false)

    const numero = preco.trim() === '' ? null : Number(preco.trim().replace(/\./g, '').replace(',', '.'))
    if (numero !== null && !Number.isFinite(numero)) {
      setErro('Escreva a mensalidade só com números, por exemplo 180 ou 180,50.')
      return
    }

    setSalvando(true)
    try {
      await salvarPerfilProfissional({ especialidade, bio, precoMensal: numero })
      setSalvo(true)
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form className={estilos.form} onSubmit={salvar}>
      <label className={base.campo}>
        <span>Especialidade</span>
        <input
          type="text"
          value={especialidade}
          onChange={(e) => setEspecialidade(e.target.value)}
          maxLength={80}
          placeholder="Hipertrofia, emagrecimento, nutrição esportiva…"
        />
      </label>

      <label className={base.campo}>
        <span>Apresentação</span>
        <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={600} />
        <small>Formação, experiência e como você trabalha. Até 600 caracteres.</small>
      </label>

      <label className={base.campo}>
        <span>Mensalidade, em reais</span>
        <input
          type="text"
          inputMode="decimal"
          value={preco}
          onChange={(e) => setPreco(e.target.value)}
          placeholder="180,00"
        />
        <small>Sem mensalidade definida, você não aparece para os alunos nem recebe pedidos.</small>
      </label>

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      {salvo && (
        <p role="status" className={base.aviso}>
          Perfil público salvo.
        </p>
      )}

      <button type="submit" className={base.botao} disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar perfil público'}
      </button>
    </form>
  )
}
