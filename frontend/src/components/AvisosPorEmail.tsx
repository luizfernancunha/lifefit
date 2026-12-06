import { useEffect, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { criarAviso, mandarTesteDoAviso, pararAviso, situacaoDosAvisos } from '../api/admin'
import type { AvisoPorEmail } from '../api/admin'
import { ApiError } from '../api/client'
import { diaEHora, inteiro } from '../formatos'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import estilos from './AvisosPorEmail.module.css'
import { useConfirmar } from './Confirmar'

const mensagemDe = (falha: unknown) =>
  falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.'

/** Quantos dias o envio leva, no ritmo do limite diário de emails (o limite recomeça às 21h de Brasília). */
function dias(faltam: number, porDia: number) {
  if (porDia <= 0) return null
  const n = Math.max(1, Math.ceil(faltam / porDia))
  return n === 1 ? 'um dia' : `${inteiro(n)} dias`
}

const emAndamento = (a: AvisoPorEmail) => a.concluidoEm === null && a.paradoEm === null

/**
 * Admin: aviso por email a todas as contas, para o que é importante (um incidente de segurança, que a LGPD manda
 * comunicar, ou uma mudança nos termos). O envio vai aos poucos, dentro do limite diário de emails; dá para mandar um
 * teste antes e para parar no meio.
 */
export function AvisosPorEmail() {
  const { carga, recarregar } = useCarregar(situacaoDosAvisos)
  const [assunto, setAssunto] = useState('')
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState<'teste' | 'criar' | number | null>(null)
  const [resposta, setResposta] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const { confirmar, janela } = useConfirmar()

  const situacao = carga.fase === 'pronto' ? carga.dados : null
  const andando = situacao?.avisos.find(emAndamento) ?? null
  const idAndando = andando?.id ?? null

  // Com um aviso saindo, a lista se atualiza sozinha a cada meio minuto.
  useEffect(() => {
    if (idAndando === null) return
    const relogio = window.setInterval(recarregar, 30_000)
    return () => window.clearInterval(relogio)
  }, [idAndando, recarregar])

  async function mandarTeste(evento: MouseEvent<HTMLButtonElement>) {
    const formulario = evento.currentTarget.form
    if (formulario && !formulario.reportValidity()) return
    setResposta(null)
    setOcupado('teste')
    try {
      setResposta({ tipo: 'ok', texto: (await mandarTesteDoAviso({ assunto, texto })).mensagem })
      recarregar()
    } catch (falha) {
      setResposta({ tipo: 'erro', texto: mensagemDe(falha) })
    } finally {
      setOcupado(null)
    }
  }

  async function mandarATodos(evento: FormEvent) {
    evento.preventDefault()
    if (!situacao) return
    const prazo = dias(situacao.contas, situacao.porDia)
    const sim = await confirmar({
      titulo: `Mandar o aviso para ${inteiro(situacao.contas)} contas?`,
      detalhe: `O envio começa em até meio minuto e vai aos poucos, até ${inteiro(situacao.porDia)} emails por dia${
        prazo ? `: deve levar ${prazo}` : ''
      }. Dá para parar no meio, mas quem já recebeu, recebeu.`,
      acao: `Mandar para ${inteiro(situacao.contas)} contas`,
    })
    if (!sim) return
    setResposta(null)
    setOcupado('criar')
    try {
      await criarAviso({ assunto, texto })
      setAssunto('')
      setTexto('')
      setResposta({ tipo: 'ok', texto: 'Aviso criado. O envio começa em até meio minuto.' })
      recarregar()
    } catch (falha) {
      setResposta({ tipo: 'erro', texto: mensagemDe(falha) })
    } finally {
      setOcupado(null)
    }
  }

  async function parar(aviso: AvisoPorEmail) {
    const sim = await confirmar({
      titulo: 'Parar o envio deste aviso?',
      detalhe: `Ele já foi para ${inteiro(aviso.enviados)} de ${inteiro(aviso.total)} contas. As outras não vão recebê-lo.`,
      acao: 'Parar o envio',
    })
    if (!sim) return
    setResposta(null)
    setOcupado(aviso.id)
    try {
      await pararAviso(aviso.id)
      recarregar()
    } catch (falha) {
      setResposta({ tipo: 'erro', texto: mensagemDe(falha) })
    } finally {
      setOcupado(null)
    }
  }

  return (
    <section aria-labelledby="titulo-avisos">
      <h2 id="titulo-avisos" className={base.subtitulo}>
        Avisos por email
      </h2>
      <p className={base.apoio}>
        Para o que é importante e vale para todas as contas: um incidente de segurança (a LGPD manda avisar as pessoas)
        ou uma mudança nos termos. Nunca para propaganda.
      </p>

      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando…</p>}
      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar os avisos.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {situacao && !situacao.emailLigado && (
        <p className={base.aviso}>
          O site ainda não manda emails. Falta configurar o serviço de email no servidor (LIFEFIT_EMAIL_CHAVE,
          LIFEFIT_EMAIL_REMETENTE e LIFEFIT_SITE_URL).
        </p>
      )}

      {situacao?.emailLigado && (
        <form className={`${base.cartao} ${estilos.formulario}`} onSubmit={mandarATodos}>
          <label className={base.campo}>
            <span>Assunto</span>
            <input type="text" value={assunto} onChange={(e) => setAssunto(e.target.value)} minLength={3} maxLength={120} required />
          </label>
          <label className={base.campo}>
            <span>Texto</span>
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} minLength={10} maxLength={5000} rows={8} required />
            <small>Deixe uma linha em branco entre os parágrafos. O email não leva o nome de ninguém.</small>
          </label>
          {resposta && (
            <p
              role={resposta.tipo === 'erro' ? 'alert' : 'status'}
              className={resposta.tipo === 'erro' ? base.erro : estilos.ok}
            >
              {resposta.texto}
            </p>
          )}
          {andando && (
            <p className={estilos.apoio}>Um aviso ainda está saindo: espere ele terminar, ou pare o envio dele.</p>
          )}
          <div className={base.acoes}>
            <button type="button" className={base.botaoSec} onClick={mandarTeste} disabled={ocupado !== null}>
              {ocupado === 'teste' ? 'Mandando…' : 'Mandar um teste para mim'}
            </button>
            <button type="submit" className={base.botao} disabled={ocupado !== null || andando !== null}>
              {ocupado === 'criar' ? 'Aguarde…' : 'Mandar para todas as contas'}
            </button>
          </div>
          <p className={estilos.apoio}>
            Hoje são {inteiro(situacao.contas)} contas. Cabem {inteiro(situacao.porDia)} avisos por dia no limite de
            emails
            {dias(situacao.contas, situacao.porDia) ? `: o envio leva ${dias(situacao.contas, situacao.porDia)}` : ''}.
          </p>
        </form>
      )}

      {situacao && situacao.avisos.length > 0 && (
        <>
          <h3 className={estilos.tituloLista}>Avisos mandados</h3>
          <ul className={base.lista}>
            {situacao.avisos.map((a) => {
              const faltam = Math.max(0, a.total - a.enviados - a.recusados)
              const prazo = dias(faltam, situacao.porDia)
              return (
                <li key={a.id} className={`${base.cartao} ${estilos.aviso}`}>
                  <h4>{a.assunto}</h4>
                  <p>Criado em {diaEHora(a.criadoEm)}.</p>
                  {emAndamento(a) && (
                    <p>
                      Saindo: foi para {inteiro(a.enviados)} de {inteiro(a.total)} contas
                      {prazo && faltam > 0 ? `; faltam uns ${prazo}` : ''}.
                    </p>
                  )}
                  {a.concluidoEm && (
                    <p>
                      Terminou em {diaEHora(a.concluidoEm)}: foi para {inteiro(a.enviados)} contas.
                    </p>
                  )}
                  {a.paradoEm && (
                    <p>
                      Parado em {diaEHora(a.paradoEm)}: foi para {inteiro(a.enviados)} de {inteiro(a.total)} contas.
                    </p>
                  )}
                  {a.recusados > 0 && <p>O serviço de email recusou {inteiro(a.recusados)} endereços.</p>}
                  {emAndamento(a) && (
                    <div className={base.acoes}>
                      <button type="button" className={base.botaoSec} onClick={() => parar(a)} disabled={ocupado !== null}>
                        Parar o envio
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      {janela}
    </section>
  )
}
