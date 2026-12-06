package com.lifefit.service;

import com.lifefit.model.Aviso;
import com.lifefit.model.AvisoEnviado;
import com.lifefit.model.Exercicio;
import com.lifefit.model.Mensalidade;
import com.lifefit.model.Mensagem;
import com.lifefit.model.Plano;
import com.lifefit.model.SerieRealizada;
import com.lifefit.model.TreinoRealizado;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.AguaDoDiaRepository;
import com.lifefit.repository.AvisoEnviadoRepository;
import com.lifefit.repository.AvisoRepository;
import com.lifefit.repository.CodigoPorEmailRepository;
import com.lifefit.repository.ExercicioRepository;
import com.lifefit.repository.LocalDeAtendimentoRepository;
import com.lifefit.repository.MedidaRepository;
import com.lifefit.repository.MensalidadeRepository;
import com.lifefit.repository.MensagemRepository;
import com.lifefit.repository.PlanoRepository;
import com.lifefit.repository.RegistroDeAcessoRepository;
import com.lifefit.repository.RegistroAlimentarRepository;
import com.lifefit.repository.SerieRealizadaRepository;
import com.lifefit.repository.TreinoRealizadoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * A cópia dos dados de uma pessoa (LGPD, art. 18, II e V): tudo o que o Life Fit guarda dela, num JSON legível, com
 * os nomes no lugar dos ids. É o espelho de ApagarConta: quem criar uma tabela nova com o id de um usuário precisa
 * incluí-la nos dois.
 *
 * Fica de fora: a senha (só existe em hash), o arquivo da foto (a pessoa já o tem; vai só o nome) e o que um
 * profissional montou para os alunos, que são dados dos alunos e saem na cópia de cada um.
 */
@Service
@RequiredArgsConstructor
public class ExportarDados {

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final MensalidadeRepository mensalidadeRepository;
    private final MensagemRepository mensagemRepository;
    private final FichasDeTreino fichasDeTreino;
    private final TreinoRealizadoRepository treinoRepository;
    private final SerieRealizadaRepository serieRepository;
    private final ExercicioRepository exercicioRepository;
    private final PlanoAlimentar planoAlimentar;
    private final MetasDoAluno metasDoAluno;
    private final RegistroAlimentarRepository registroRepository;
    private final AguaDoDiaRepository aguaRepository;
    private final MedidaRepository medidaRepository;
    private final PlanoRepository planoRepository;
    private final RegistroDeAcessoRepository registroDeAcessoRepository;
    private final LocalDeAtendimentoRepository localRepository;
    private final CodigoPorEmailRepository codigoRepository;
    private final AvisoEnviadoRepository avisoEnviadoRepository;
    private final AvisoRepository avisoRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> de(Usuario eu) {
        Long id = eu.getId();
        boolean aluno = "aluno".equals(eu.getTipo());

        List<Vinculo> vinculos = aluno ? vinculoRepository.findByAlunoIdOrderByCriadoEmDesc(id)
                : vinculoRepository.findByProfissionalIdOrderByCriadoEmDesc(id);
        List<Mensagem> mensagens = mensagemRepository.findByIdRemetenteOrIdDestinatarioOrderByIdAsc(id, id);
        Set<Long> outros = new HashSet<>();
        vinculos.forEach(v -> outros.add(aluno ? v.getProfissionalId() : v.getAlunoId()));
        mensagens.forEach(m -> outros.add(id.equals(m.getIdRemetente()) ? m.getIdDestinatario() : m.getIdRemetente()));
        outros.remove(null);
        Map<Long, Usuario> pessoas = usuarioRepository.findAllById(outros).stream()
                .collect(Collectors.toMap(Usuario::getId, Function.identity()));

        Map<String, Object> copia = new LinkedHashMap<>();
        copia.put("sobre", "Cópia dos seus dados no Life Fit, gerada a seu pedido (LGPD, art. 18). Não traz a senha, que "
                + "só é guardada embaralhada, nem o arquivo da foto de perfil. Os registros de acesso ficam 6 meses e depois "
                + "saem sozinhos. Datas e horas no horário de Brasília.");
        copia.put("geradaEm", LocalDateTime.now());
        copia.put("conta", conta(eu));
        if (eu.ehProfissional()) {
            Map<String, Object> perfil = perfilProfissional(eu);
            perfil.put("ondeAtendePresencialmente", localRepository.findByProfissionalIdOrderByOrdemAsc(id).stream().map(l -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("tipo", l.getTipo());
                m.put("nome", l.getNome());
                m.put("endereco", l.getEndereco());
                m.put("bairro", l.getBairro());
                m.put("cidade", l.getCidade());
                m.put("uf", l.getUf());
                m.put("latitude", l.getLatitude());
                m.put("longitude", l.getLongitude());
                m.put("observacao", l.getObservacao());
                return m;
            }).toList());
            copia.put("perfilProfissional", perfil);
        }
        Map<Long, List<Mensalidade>> mensalidades = vinculos.isEmpty() ? Map.of() : mensalidadeRepository
                .findByVinculoIdInOrderByIdDesc(vinculos.stream().map(Vinculo::getId).toList())
                .stream().collect(Collectors.groupingBy(Mensalidade::getVinculoId));
        copia.put("acompanhamentos", vinculos.stream()
                .map(v -> acompanhamento(v, aluno, pessoas, mensalidades.getOrDefault(v.getId(), List.of())))
                .toList());
        if (aluno) {
            copia.put("meusDados", meusDados(eu));
            copia.put("respostasDoGeradorDeTreino", respostasDoGerador(eu));
            copia.put("fichasDeTreino", fichas(id));
            copia.put("treinosFeitos", treinos(id));
            copia.put("evolucao", medidaRepository.findByAlunoIdOrderByDataAsc(id).stream().map(this::medida).toList());
            copia.put("planoAlimentar", planoAlimentar.doAluno(id));
            copia.put("metaDaDieta", metasDoAluno.efetiva(eu));
            copia.put("diarioAlimentar", registroRepository.findByAlunoIdOrderByDataAscIdAsc(id).stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("data", r.getData());
                m.put("refeicao", r.getRefeicao());
                m.put("alimento", r.getNome());
                m.put("gramas", r.getGramas());
                m.put("kcal", r.getKcal());
                m.put("proteina", r.getProteina());
                m.put("carboidrato", r.getCarboidrato());
                m.put("gordura", r.getGordura());
                m.put("registradoEm", r.getCriadoEm());
                return m;
            }).toList());
            copia.put("agua", aguaRepository.findByAlunoIdOrderByDataAsc(id).stream().map(a -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("data", a.getData());
                m.put("ml", a.getMl());
                return m;
            }).toList());
            List<Map<String, Object>> antigos = planosAntigos(id, pessoas);
            if (!antigos.isEmpty()) copia.put("planosDoSiteAntigo", antigos);
        }
        copia.put("conversas", conversas(id, mensagens, pessoas));
        // Os links mandados por email, sem o código (o banco nem guarda o código, só o hash dele).
        copia.put("linksMandadosPorEmail", codigoRepository.findByUsuarioIdOrderByCriadoEmAsc(id).stream().map(c -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("para", "SENHA".equals(c.getTipo()) ? "criar uma senha nova" : "confirmar o email");
            m.put("email", c.getEmail());
            m.put("mandadoEm", c.getCriadoEm());
            m.put("valiaAte", c.getValeAte());
            m.put("usadoOuSubstituidoEm", c.getUsadoEm());
            return m;
        }).toList());
        List<AvisoEnviado> recebidos = avisoEnviadoRepository.findByUsuarioIdOrderByEnviadoEmAsc(id);
        Map<Long, Aviso> avisos = avisoRepository.findAllById(recebidos.stream().map(AvisoEnviado::getAvisoId).toList())
                .stream().collect(Collectors.toMap(Aviso::getId, Function.identity()));
        copia.put("avisosDaEquipePorEmail", recebidos.stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            Aviso aviso = avisos.get(r.getAvisoId());
            m.put("assunto", aviso == null ? null : aviso.getAssunto());
            m.put("texto", aviso == null ? null : aviso.getTexto());
            m.put("mandadoEm", r.getEnviadoEm());
            if (r.getErro() != null) m.put("naoEntregue", r.getErro());
            return m;
        }).toList());
        copia.put("registrosDeAcesso", registroDeAcessoRepository.findByUsuarioIdOrderByMomentoAsc(id).stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("evento", r.getEvento());
            m.put("momento", r.getMomento());
            m.put("ip", r.getIp());
            if (r.getDetalhe() != null) m.put("detalhe", r.getDetalhe());
            return m;
        }).toList());
        return copia;
    }

    private static Map<String, Object> conta(Usuario eu) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nome", eu.getNome());
        m.put("email", eu.getEmail());
        m.put("papel", eu.getTipo());
        m.put("fotoDePerfil", eu.getFoto());
        // O identificador da conta Google é dado da pessoa: entra na cópia (não é segredo, não dá acesso a nada).
        m.put("contaGoogleLigada", eu.getGoogleId());
        m.put("temSenhaDoLifeFit", eu.temSenha());
        m.put("emailConfirmadoEm", eu.getEmailConfirmadoEm());
        m.put("versaoDosTermosAceita", eu.getTermosVersao());
        m.put("termosAceitosEm", eu.getTermosAceitosEm());
        if ("aluno".equals(eu.getTipo())) m.put("usoDosDadosDeSaudeAutorizadoEm", eu.getDadosSaudeAceitosEm());
        return m;
    }

    private static Map<String, Object> perfilProfissional(Usuario eu) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("registroProfissional", eu.getRegistroProfissional());
        m.put("situacaoDoCadastro", eu.getAprovacao());
        m.put("especialidade", eu.getEspecialidade());
        m.put("apresentacao", eu.getBio());
        m.put("mensalidade", eu.getPrecoMensal());
        return m;
    }

    private static Map<String, Object> meusDados(Usuario eu) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("sexo", eu.getSexo());
        m.put("idade", eu.getIdade());
        m.put("alturaCm", eu.getAlturaCm());
        m.put("pesoKg", eu.getPeso());
        m.put("nivelDeAtividade", eu.getNivelAtividade());
        m.put("objetivo", eu.getObjetivo());
        return m;
    }

    private static Map<String, Object> respostasDoGerador(Usuario eu) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("diasPorSemana", eu.getTreinoDias());
        m.put("experiencia", eu.getTreinoExperiencia());
        m.put("local", eu.getTreinoLocal());
        m.put("minutosPorTreino", eu.getTreinoMinutos());
        return m;
    }

    private static Map<String, Object> acompanhamento(Vinculo v, boolean aluno, Map<Long, Usuario> pessoas,
                                                      List<Mensalidade> mensalidades) {
        Long outro = aluno ? v.getProfissionalId() : v.getAlunoId();
        Usuario pessoa = pessoas.get(outro);
        Map<String, Object> m = new LinkedHashMap<>();
        if (aluno) {
            m.put("profissional", pessoa == null ? null : pessoa.getNome());
            m.put("papel", v.getTipoProfissional());
        } else {
            m.put("aluno", pessoa == null ? null : pessoa.getNome());
        }
        m.put("situacao", v.getStatus());
        m.put("mensalidade", v.getPrecoMensal());
        m.put("pedidoEm", v.getCriadoEm());
        m.put("atualizadoEm", v.getAtualizadoEm());
        m.put("ultimaMensalidadeConfirmadaEm", v.getPagoEm());
        m.put("mesPagoAte", v.getPagoAte());
        m.put("encerradoPor", v.getEncerradoPor());
        if (v.getEncerramentoLiberadoEm() != null) m.put("encerramentoLiberadoPelaEquipeEm", v.getEncerramentoLiberadoEm());
        // Da mais nova para a mais antiga, as desfeitas também (marcadas).
        m.put("mensalidades", mensalidades.stream().map(ms -> {
            Map<String, Object> linha = new LinkedHashMap<>();
            linha.put("registradaEm", ms.getRegistradaEm());
            linha.put("valor", ms.getValor());
            linha.put("primeira", ms.isPrimeira());
            linha.put("mesPagoAte", ms.getPagoAte());
            if (ms.getDesfeitaEm() != null) linha.put("desfeitaEm", ms.getDesfeitaEm());
            return linha;
        }).toList());
        return m;
    }

    /** As fichas como a tela as mostra, sem o "da última vez" e o recorde, que já estão nos treinos feitos. */
    private List<Map<String, Object>> fichas(Long alunoId) {
        return fichasDeTreino.montar(alunoId).stream().map(f -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("nome", f.nome());
            m.put("montadaPor", f.origem());
            m.put("treinador", f.autor());
            m.put("exercicios", f.exercicios().stream().map(e -> {
                Map<String, Object> ex = new LinkedHashMap<>();
                ex.put("exercicio", e.nome());
                ex.put("grupo", e.categoria());
                ex.put("medida", e.medida());
                ex.put("descansoSegundos", e.descanso());
                ex.put("observacao", e.observacao());
                ex.put("series", e.series());
                return ex;
            }).toList());
            return m;
        }).toList();
    }

    private List<Map<String, Object>> treinos(Long alunoId) {
        List<TreinoRealizado> treinos = treinoRepository.findByAlunoIdOrderByIniciadoEmAsc(alunoId);
        if (treinos.isEmpty()) return List.of();
        Map<Long, String> nomes = exercicioRepository.findAll().stream()
                .collect(Collectors.toMap(Exercicio::getId, Exercicio::getNome));
        Map<Long, List<SerieRealizada>> series = serieRepository
                .findByTreinoIdInOrderByIdAsc(treinos.stream().map(TreinoRealizado::getId).toList())
                .stream().collect(Collectors.groupingBy(SerieRealizada::getTreinoId));
        return treinos.stream().map(t -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("ficha", t.getFichaNome());
            m.put("iniciadoEm", t.getIniciadoEm());
            m.put("concluidoEm", t.getConcluidoEm());
            m.put("series", series.getOrDefault(t.getId(), List.of()).stream().map(s -> {
                Map<String, Object> sm = new LinkedHashMap<>();
                sm.put("exercicio", nomes.get(s.getExercicioId()));
                sm.put("serie", s.getNumero());
                sm.put("tipo", s.getTipo());
                sm.put("cargaKg", s.getCarga());
                sm.put("repeticoesOuSegundos", s.getRepeticoes());
                sm.put("feitaEm", s.getFeitaEm());
                return sm;
            }).toList());
            return m;
        }).toList();
    }

    private Map<String, Object> medida(com.lifefit.model.Medida md) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("data", md.getData());
        m.put("pesoKg", md.getPeso());
        m.put("cinturaCm", md.getCintura());
        m.put("quadrilCm", md.getQuadril());
        m.put("bracoCm", md.getBraco());
        m.put("coxaCm", md.getCoxa());
        return m;
    }

    /** Os planos em texto do site antigo, quando têm algum texto. */
    private List<Map<String, Object>> planosAntigos(Long alunoId, Map<Long, Usuario> pessoas) {
        List<Map<String, Object>> lista = new ArrayList<>();
        for (Plano p : planoRepository.findByAlunoIdOrProfissionalId(alunoId, alunoId)) {
            if (!alunoId.equals(p.getAlunoId())) continue;
            boolean temTexto = (p.getTreino() != null && !p.getTreino().isBlank()) || (p.getDieta() != null && !p.getDieta().isBlank());
            if (!temTexto) continue;
            Map<String, Object> m = new LinkedHashMap<>();
            Usuario prof = pessoas.get(p.getProfissionalId());
            if (prof == null && p.getProfissionalId() != null) prof = usuarioRepository.findById(p.getProfissionalId()).orElse(null);
            m.put("profissional", prof == null ? null : prof.getNome());
            m.put("treino", p.getTreino());
            m.put("dieta", p.getDieta());
            lista.add(m);
        }
        return lista;
    }

    /**
     * Todas as conversas, inclusive as que já não abrem no app e as mensagens apagadas só para a pessoa (continuam
     * guardadas, então entram, marcadas). Das apagadas para todos sobra só o aviso, porque o texto já saiu do banco.
     */
    private static List<Map<String, Object>> conversas(Long id, List<Mensagem> mensagens, Map<Long, Usuario> pessoas) {
        Map<Long, List<Map<String, Object>>> porContato = new LinkedHashMap<>();
        for (Mensagem msg : mensagens) {
            boolean minha = id.equals(msg.getIdRemetente());
            Long contato = minha ? msg.getIdDestinatario() : msg.getIdRemetente();
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("de", minha ? "você" : nomeDe(pessoas, contato));
            m.put("texto", msg.getMensagem());
            m.put("enviadaEm", msg.getDataEnvio());
            if (msg.getEditadaEm() != null) m.put("editadaEm", msg.getEditadaEm());
            if (msg.getApagadaEm() != null) m.put("apagadaParaTodosEm", msg.getApagadaEm());
            if (minha ? msg.isOcultaRemetente() : msg.isOcultaDestinatario()) m.put("apagadaParaVoce", true);
            porContato.computeIfAbsent(contato, c -> new ArrayList<>()).add(m);
        }
        return porContato.entrySet().stream().map(e -> {
            Map<String, Object> conversa = new LinkedHashMap<>();
            conversa.put("com", nomeDe(pessoas, e.getKey()));
            conversa.put("mensagens", e.getValue());
            return conversa;
        }).toList();
    }

    private static String nomeDe(Map<Long, Usuario> pessoas, Long id) {
        Usuario u = pessoas.get(id);
        return u == null ? "conta apagada" : u.getNome();
    }
}
