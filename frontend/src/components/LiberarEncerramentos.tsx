import { useState } from 'react'
import { liberarEncerramento, listarNoMesPago, retirarLiberacao } from '../api/admin'
import type { AcompanhamentoNoMesPago } from '../api/admin'
import { ApiError } from '../api/client'
import { diaEMes } from '../formatos'
import base from '../styles/base.module.css'
import { PAPEL } from '../textos'
import { useCarregar } from '../useCarregar'
import { useConfirmar } from './Confirmar'
import type { Pergunta } from './Confirmar'

/**
 * Admin: acompanhamentos ativos no mês pago, em que só o aluno pode encerrar. A equipe libera o profissional para
 * encerrar antes do fim (ou retira a liberação). Cada liberação fica nos registros de acesso do servidor.
 */
export function LiberarEncerramentos() {
  const { carga, recarregar } = useCarregar(listarNoMesPago)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<number | null>(null)
  const { confirmar, janela } = useConfirmar()

  async function agir(a: AcompanhamentoNoMesPago, acao: (id: number) => Promise<unknown>, pergunta: Pergunta) {
    if (!(await confirmar(pergunta))) return
    setErro(null)
    setOcupado(a.id)
    try {
      await acao(a.id)
      recarregar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.')
    } finally {
      setOcupado(null)
    }
  }

  return (
    <section>
      <h2 className={base.subtitulo}>Encerrar antes do fim do mês pago</h2>
      <p className={base.apoio}>
        Enquanto o mês pago vale, só o aluno encerra o acompanhamento. Libere o profissional só depois de falar com os
        dois, por exemplo quando o valor já foi devolvido ao aluno. Uma nova mensalidade registrada tira a liberação.
      </p>

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando…</p>}
      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar os acompanhamentos.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}
      {carga.fase === 'pronto' && carga.dados.length === 0 && (
        <p className={base.aviso}>Nenhum acompanhamento no mês pago agora.</p>
      )}
      {carga.fase === 'pronto' && carga.dados.length > 0 && (
        <ul className={base.lista}>
          {carga.dados.map((a) => (
            <li key={a.id} className={`${base.cartao} ${base.pessoa}`}>
              <div className={base.sobre}>
                <h3>
                  {a.aluno} com {a.profissional}
                </h3>
                <p>
                  {PAPEL[a.tipoProfissional]} · mês pago até {diaEMes(a.pagoAte)}
                </p>
                {a.encerramentoLiberadoEm && (
                  <p>Encerramento liberado em {diaEMes(a.encerramentoLiberadoEm)}.</p>
                )}
              </div>
              <div className={base.acoes}>
                {a.encerramentoLiberadoEm ? (
                  <button
                    type="button"
                    className={base.botaoSec}
                    disabled={ocupado === a.id}
                    onClick={() =>
                      agir(a, retirarLiberacao, {
                        titulo: `Retirar a liberação de ${a.profissional}?`,
                        detalhe: `Volta a valer a regra: só ${a.aluno} pode encerrar até ${diaEMes(a.pagoAte)}.`,
                        acao: 'Retirar liberação',
                      })
                    }
                  >
                    Retirar liberação
                  </button>
                ) : (
                  <button
                    type="button"
                    className={base.botaoSec}
                    disabled={ocupado === a.id}
                    onClick={() =>
                      agir(a, liberarEncerramento, {
                        titulo: `Liberar ${a.profissional} para encerrar antes de ${diaEMes(a.pagoAte)}?`,
                        detalhe: `${a.profissional} passa a poder encerrar o acompanhamento de ${a.aluno} agora. Faça isso só depois de combinar com os dois.`,
                        acao: 'Liberar encerramento',
                      })
                    }
                  >
                    Liberar encerramento
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {janela}
    </section>
  )
}
