package com.lifefit.service;

import com.lifefit.model.Plano;
import com.lifefit.model.Refeicao;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.AguaDoDiaRepository;
import com.lifefit.repository.AvisoEnviadoRepository;
import com.lifefit.repository.CodigoPorEmailRepository;
import com.lifefit.repository.LocalDeAtendimentoRepository;
import com.lifefit.repository.MedidaRepository;
import com.lifefit.repository.MensalidadeRepository;
import com.lifefit.repository.MensagemRepository;
import com.lifefit.repository.MetaDietaRepository;
import com.lifefit.repository.PlanoExercicioRepository;
import com.lifefit.repository.PlanoRepository;
import com.lifefit.repository.RefeicaoItemRepository;
import com.lifefit.repository.RefeicaoRepository;
import com.lifefit.repository.RegistroAlimentarRepository;
import com.lifefit.repository.SerieRealizadaRepository;
import com.lifefit.repository.TreinoRealizadoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

/**
 * Apaga a conta de uma pessoa e tudo o que é dela (LGPD, art. 18, VI). Como não há relacionamentos JPA, cada tabela
 * que guarda o id de um usuário é limpa aqui: quem criar uma tabela nova com o id de um usuário precisa incluí-la.
 *
 * Fica só o que um profissional montou para um aluno (fichas, plano alimentar e meta): é do aluno e continua com ele,
 * como quando o acompanhamento é encerrado. Essas linhas guardam o id do profissional, que sem a conta não leva a
 * ninguém; as telas do aluno já tratam o profissional que não existe mais (sem nome).
 *
 * Ficam também os registros de acesso (registros_de_acesso), até completarem 6 meses: o Marco Civil da Internet
 * (art. 15) manda guardá-los, e a limpeza diária de RegistroDeAcessos os apaga depois.
 */
@Service
@RequiredArgsConstructor
public class ApagarConta {

    private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final MensalidadeRepository mensalidadeRepository;
    private final MensagemRepository mensagemRepository;
    private final FichasDeTreino fichasDeTreino;
    private final TreinoRealizadoRepository treinoRepository;
    private final SerieRealizadaRepository serieRepository;
    private final RefeicaoRepository refeicaoRepository;
    private final RefeicaoItemRepository refeicaoItemRepository;
    private final MetaDietaRepository metaRepository;
    private final RegistroAlimentarRepository registroRepository;
    private final AguaDoDiaRepository aguaRepository;
    private final MedidaRepository medidaRepository;
    private final PlanoRepository planoRepository;
    private final PlanoExercicioRepository planoExercicioRepository;
    private final LocalDeAtendimentoRepository localRepository;
    private final CodigoPorEmailRepository codigoRepository;
    private final AvisoEnviadoRepository avisoEnviadoRepository;

    /**
     * Por que esta conta ainda não pode ser apagada, ou null se pode. É a regra do encerramento: o profissional não sai
     * antes de acabar o mês que um aluno já pagou. O aluno apaga quando quiser.
     */
    public String bloqueio(Usuario conta) {
        if (!conta.ehProfissional()) return null;
        LocalDateTime agora = LocalDateTime.now();
        return vinculoRepository.findByProfissionalIdOrderByCriadoEmDesc(conta.getId()).stream()
                .filter(v -> !v.profissionalPodeEncerrar(agora))
                .map(Vinculo::getPagoAte)
                .max(Comparator.naturalOrder())
                .map(ate -> "Você tem aluno com o mês pago até " + ate.format(DIA)
                        + ". Você pode apagar a conta a partir dessa data.")
                .orElse(null);
    }

    /** Apaga tudo numa transação só: ou sai tudo, ou nada. O arquivo da foto fica com quem chama, depois do sucesso. */
    @Transactional
    public void apagar(Usuario conta) {
        Long id = conta.getId();

        // Acompanhamentos (com o histórico das mensalidades) e conversas, dos dois lados.
        vinculoRepository.deleteByAlunoIdOrProfissionalId(id, id);
        mensalidadeRepository.deleteByAlunoIdOrProfissionalId(id, id);
        mensagemRepository.deleteByIdRemetenteOrIdDestinatario(id, id);

        // Treino do aluno: fichas de todos os grupos (com os exercícios e as séries previstas), treinos feitos e séries.
        fichasDeTreino.apagarTodasDoAluno(id);
        serieRepository.deleteByAlunoId(id);
        treinoRepository.deleteByAlunoId(id);

        // Dieta do aluno: plano (com os alimentos), meta, diário e água.
        List<Long> refeicoes = refeicaoRepository.findByAlunoIdOrderByOrdemAsc(id).stream().map(Refeicao::getId).toList();
        if (!refeicoes.isEmpty()) refeicaoItemRepository.deleteByRefeicaoIdIn(refeicoes);
        refeicaoRepository.deleteByAlunoId(id);
        metaRepository.deleteByAlunoId(id);
        registroRepository.deleteByAlunoId(id);
        aguaRepository.deleteByAlunoId(id);

        // Onde o profissional atende presencialmente.
        localRepository.deleteByProfissionalId(id);

        // Links mandados por email (senha nova, confirmação) e os avisos da equipe que a conta recebeu.
        codigoRepository.deleteByUsuarioId(id);
        avisoEnviadoRepository.deleteByUsuarioId(id);

        // Evolução: peso e medidas.
        medidaRepository.deleteByAlunoId(id);

        // Planos do front antigo, como aluno ou como profissional.
        List<Plano> planos = planoRepository.findByAlunoIdOrProfissionalId(id, id);
        if (!planos.isEmpty()) {
            planoExercicioRepository.deleteByPlanoIdIn(planos.stream().map(Plano::getId).toList());
            planoRepository.deleteAll(planos);
        }

        // Alunos que ainda apontam para este profissional nos campos antigos (senão o VinculoLegadoLoader os lê).
        List<Usuario> comTreinador = usuarioRepository.findByTipoAndMeuTreinadorIdOrderByNomeAsc("aluno", id);
        comTreinador.forEach(aluno -> aluno.setMeuTreinadorId(null));
        usuarioRepository.saveAll(comTreinador);
        List<Usuario> comNutricionista = usuarioRepository.findByTipoAndMeuNutricionistaIdOrderByNomeAsc("aluno", id);
        comNutricionista.forEach(aluno -> aluno.setMeuNutricionistaId(null));
        usuarioRepository.saveAll(comNutricionista);

        usuarioRepository.delete(conta);
    }
}
