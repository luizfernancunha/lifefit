package com.lifefit.controller;

import com.lifefit.dto.VinculoDto;
import com.lifefit.model.Mensalidade;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.model.Vinculo.Status;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import com.lifefit.service.Mensalidades;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/**
 * Pedido e aceite de acompanhamento. O aluno pede, o profissional aceita ou recusa.
 * Aceitar leva a AGUARDANDO_PAGAMENTO. Quem deve tornar o vínculo ATIVO é o aviso de pagamento do provedor;
 * enquanto ele não existe, vale a confirmação manual do profissional (confirmarPagamento).
 */
@RestController
@RequestMapping("/api/vinculos")
@RequiredArgsConstructor
public class VinculosApiController {

    private static final Set<String> PROFISSIONAIS = Set.of("treinador", "nutricionista");
    private static final Set<Status> EM_ABERTO = Set.of(Status.PENDENTE, Status.AGUARDANDO_PAGAMENTO, Status.ATIVO);

    private static final java.time.format.DateTimeFormatter DIA_E_MES = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final Mensalidades mensalidades;

    @Value("${lifefit.pagamento-manual:false}")
    private boolean pagamentoManual;

    public record PedidoRequest(Long profissionalId) {}

    /** Os acompanhamentos de quem está logado, do mais novo para o mais antigo. */
    @GetMapping
    public List<VinculoDto> meus(@AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        List<Vinculo> vinculos = eu.getTipo().equals("aluno")
                ? vinculoRepository.findByAlunoIdOrderByCriadoEmDesc(eu.getId())
                : vinculoRepository.findByProfissionalIdOrderByCriadoEmDesc(eu.getId());
        Map<Long, List<Mensalidade>> historico = mensalidades.historico(vinculos.stream().map(Vinculo::getId).toList());
        return vinculos.stream()
                .map(v -> paraDto(v, historico.getOrDefault(v.getId(), List.of())))
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping
    public ResponseEntity<?> pedir(@RequestBody PedidoRequest dados, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario aluno = logado(userDetails);
        if (!aluno.getTipo().equals("aluno")) {
            return erro(HttpStatus.FORBIDDEN, "Só alunos pedem acompanhamento.");
        }
        Usuario profissional = dados.profissionalId() == null
                ? null
                : usuarioRepository.findById(dados.profissionalId()).orElse(null);
        if (profissional == null || !profissional.ehProfissionalAprovado()) {
            return erro(HttpStatus.NOT_FOUND, "Profissional não encontrado.");
        }
        if (profissional.getPrecoMensal() == null) {
            return erro(HttpStatus.CONFLICT, "Este profissional ainda não definiu a mensalidade e não está recebendo pedidos.");
        }
        if (vinculoRepository.existsByAlunoIdAndTipoProfissionalAndStatusIn(aluno.getId(), profissional.getTipo(), EM_ABERTO)) {
            return erro(HttpStatus.CONFLICT, "Você já tem um " + profissional.getTipo()
                    + " ou um pedido em aberto. Encerre ou cancele antes de pedir outro.");
        }

        Vinculo vinculo = new Vinculo();
        vinculo.setAlunoId(aluno.getId());
        vinculo.setProfissionalId(profissional.getId());
        vinculo.setTipoProfissional(profissional.getTipo());
        vinculo.setStatus(Status.PENDENTE);
        vinculo.setPrecoMensal(profissional.getPrecoMensal());
        vinculo.setCriadoEm(LocalDateTime.now());
        vinculo.setAtualizadoEm(LocalDateTime.now());
        vinculoRepository.save(vinculo);
        return ResponseEntity.status(HttpStatus.CREATED).body(VinculoDto.de(vinculo, profissional, aluno));
    }

    /** O profissional aceita um pedido pendente; o aluno passa a dever a primeira mensalidade. */
    @PostMapping("/{id}/aceitar")
    public ResponseEntity<?> aceitar(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        return responder(id, logado(userDetails), Status.AGUARDANDO_PAGAMENTO);
    }

    @PostMapping("/{id}/recusar")
    public ResponseEntity<?> recusar(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        return responder(id, logado(userDetails), Status.RECUSADO);
    }

    /**
     * Provisório, enquanto o pagamento pelo app não existe (falta CNPJ para a conta no Asaas):
     * o profissional declara que recebeu a primeira mensalidade por fora, e isso ativa o vínculo.
     * Desligue com lifefit.pagamento-manual=false quando o aviso de pagamento do provedor assumir.
     */
    @PostMapping("/{id}/confirmar-pagamento")
    public ResponseEntity<?> confirmarPagamento(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        if (!pagamentoManual) {
            return erro(HttpStatus.FORBIDDEN, "A confirmação manual de pagamento está desligada.");
        }
        Usuario eu = logado(userDetails);
        Optional<Vinculo> achado = vinculoRepository.findById(id).filter(v -> v.getProfissionalId().equals(eu.getId()));
        if (achado.isEmpty()) {
            return erro(HttpStatus.NOT_FOUND, "Acompanhamento não encontrado.");
        }
        Vinculo vinculo = achado.get();
        if (vinculo.getStatus() != Status.AGUARDANDO_PAGAMENTO) {
            return erro(HttpStatus.CONFLICT, "Este acompanhamento não está aguardando pagamento.");
        }

        // Os campos antigos do aluno ainda alimentam o front antigo e os endpoints antigos de plano.
        usuarioRepository.findById(vinculo.getAlunoId()).ifPresent(aluno -> {
            if ("treinador".equals(vinculo.getTipoProfissional())) aluno.setMeuTreinadorId(eu.getId());
            else aluno.setMeuNutricionistaId(eu.getId());
            usuarioRepository.save(aluno);
        });
        // A primeira mensalidade ativa o acompanhamento e entra no histórico (dá para desfazer dentro do prazo).
        mensalidades.registrar(vinculo, LocalDateTime.now());
        return ResponseEntity.ok(paraDto(vinculo));
    }

    /**
     * Provisório, como o confirmarPagamento: o profissional declara que recebeu mais uma mensalidade, e o mês pago
     * ganha 30 dias. Só em acompanhamento ativo, e no máximo um mês adiantado.
     */
    @PostMapping("/{id}/registrar-mensalidade")
    public ResponseEntity<?> registrarMensalidade(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        if (!pagamentoManual) {
            return erro(HttpStatus.FORBIDDEN, "A confirmação manual de pagamento está desligada.");
        }
        Usuario eu = logado(userDetails);
        Optional<Vinculo> achado = vinculoRepository.findById(id).filter(v -> v.getProfissionalId().equals(eu.getId()));
        if (achado.isEmpty()) {
            return erro(HttpStatus.NOT_FOUND, "Acompanhamento não encontrado.");
        }
        Vinculo vinculo = achado.get();
        if (vinculo.getStatus() != Status.ATIVO) {
            return erro(HttpStatus.CONFLICT, "Só dá para registrar mensalidade de um acompanhamento ativo.");
        }
        LocalDateTime agora = LocalDateTime.now();
        if (!vinculo.podeRegistrarMensalidade(agora)) {
            return erro(HttpStatus.CONFLICT, "O pagamento deste aluno já vale até "
                    + vinculo.getPagoAte().format(DIA_E_MES) + ". Registre a próxima mensalidade a partir de "
                    + vinculo.getPagoAte().minusDays(Vinculo.DIAS_DO_MES_PAGO).format(DIA_E_MES) + ".");
        }
        mensalidades.registrar(vinculo, agora);
        return ResponseEntity.ok(paraDto(vinculo));
    }

    /**
     * O profissional desfaz a última mensalidade que registrou (um registro errado), dentro do prazo de
     * lifefit.mensalidades.prazo-para-desfazer. O mês pago volta a ser o de antes; desfeita a primeira, o
     * acompanhamento volta a aguardar pagamento. O registro fica no histórico, marcado como desfeito.
     */
    @PostMapping("/{id}/desfazer-mensalidade")
    public ResponseEntity<?> desfazerMensalidade(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        if (!pagamentoManual) {
            return erro(HttpStatus.FORBIDDEN, "A confirmação manual de pagamento está desligada.");
        }
        Usuario eu = logado(userDetails);
        Optional<Vinculo> achado = vinculoRepository.findById(id).filter(v -> v.getProfissionalId().equals(eu.getId()));
        if (achado.isEmpty()) {
            return erro(HttpStatus.NOT_FOUND, "Acompanhamento não encontrado.");
        }
        Vinculo vinculo = achado.get();
        String problema = mensalidades.desfazer(vinculo, LocalDateTime.now());
        if (problema != null) {
            return erro(HttpStatus.CONFLICT, problema);
        }
        // Voltou a aguardar pagamento: os campos antigos do aluno deixam de apontar para este profissional.
        if (vinculo.getStatus() == Status.AGUARDANDO_PAGAMENTO) {
            usuarioRepository.findById(vinculo.getAlunoId()).ifPresent(aluno -> {
                if (eu.getId().equals(aluno.getMeuTreinadorId())) aluno.setMeuTreinadorId(null);
                if (eu.getId().equals(aluno.getMeuNutricionistaId())) aluno.setMeuNutricionistaId(null);
                usuarioRepository.save(aluno);
            });
        }
        return ResponseEntity.ok(paraDto(vinculo));
    }

    /** Qualquer uma das partes encerra um vínculo em aberto: o aluno cancela o pedido, ou os dois encerram o acompanhamento. */
    @PostMapping("/{id}/encerrar")
    public ResponseEntity<?> encerrar(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Optional<Vinculo> achado = vinculoRepository.findById(id)
                .filter(v -> v.getAlunoId().equals(eu.getId()) || v.getProfissionalId().equals(eu.getId()));
        if (achado.isEmpty()) {
            return erro(HttpStatus.NOT_FOUND, "Acompanhamento não encontrado.");
        }
        Vinculo vinculo = achado.get();
        if (!EM_ABERTO.contains(vinculo.getStatus())) {
            return erro(HttpStatus.CONFLICT, "Este acompanhamento já foi encerrado.");
        }
        // O aluno pagou o mês: só ele pode sair antes do fim. O profissional espera o mês pago acabar.
        boolean souOAluno = vinculo.getAlunoId().equals(eu.getId());
        if (!souOAluno && !vinculo.profissionalPodeEncerrar(LocalDateTime.now())) {
            return erro(HttpStatus.CONFLICT, "O mês pago por este aluno vai até "
                    + vinculo.getPagoAte().format(DIA_E_MES) + ". Você pode encerrar a partir dessa data. "
                    + "Se precisar encerrar antes, fale com a equipe do Life Fit.");
        }

        // Os campos antigos do aluno ainda alimentam o front antigo: limpa o que apontava para este profissional.
        if (vinculo.getStatus() == Status.ATIVO) {
            usuarioRepository.findById(vinculo.getAlunoId()).ifPresent(aluno -> {
                if (vinculo.getProfissionalId().equals(aluno.getMeuTreinadorId())) aluno.setMeuTreinadorId(null);
                if (vinculo.getProfissionalId().equals(aluno.getMeuNutricionistaId())) aluno.setMeuNutricionistaId(null);
                usuarioRepository.save(aluno);
            });
        }
        // Fica gravado quem encerrou: o aluno só é avisado quando foi o profissional.
        vinculo.setEncerradoPor(souOAluno ? "ALUNO" : "PROFISSIONAL");
        return salvarCom(vinculo, Status.ENCERRADO);
    }

    /** O aluno dispensa o aviso de que o profissional recusou o pedido ou encerrou o acompanhamento. */
    @PostMapping("/{id}/aviso-visto")
    public ResponseEntity<?> avisoVisto(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Optional<Vinculo> achado = vinculoRepository.findById(id).filter(v -> v.getAlunoId().equals(eu.getId()));
        if (achado.isEmpty()) {
            return erro(HttpStatus.NOT_FOUND, "Acompanhamento não encontrado.");
        }
        Vinculo vinculo = achado.get();
        if (EM_ABERTO.contains(vinculo.getStatus())) {
            return erro(HttpStatus.CONFLICT, "Este acompanhamento não tem aviso para dispensar.");
        }
        // Não mexe em atualizadoEm: ele guarda quando o vínculo mudou de status, que é a data do aviso.
        if (vinculo.getAvisoVistoEm() == null) {
            vinculo.setAvisoVistoEm(LocalDateTime.now());
            vinculoRepository.save(vinculo);
        }
        return ResponseEntity.ok(paraDto(vinculo));
    }

    private ResponseEntity<?> responder(Long id, Usuario eu, Status novo) {
        Optional<Vinculo> achado = vinculoRepository.findById(id).filter(v -> v.getProfissionalId().equals(eu.getId()));
        if (achado.isEmpty()) {
            return erro(HttpStatus.NOT_FOUND, "Pedido não encontrado.");
        }
        if (achado.get().getStatus() != Status.PENDENTE) {
            return erro(HttpStatus.CONFLICT, "Este pedido já foi respondido.");
        }
        return salvarCom(achado.get(), novo);
    }

    private ResponseEntity<?> salvarCom(Vinculo vinculo, Status novo) {
        vinculo.setStatus(novo);
        vinculo.setAtualizadoEm(LocalDateTime.now());
        vinculoRepository.save(vinculo);
        return ResponseEntity.ok(paraDto(vinculo));
    }

    /** Nulo se uma das contas não existe mais. */
    private VinculoDto paraDto(Vinculo vinculo) {
        return paraDto(vinculo, mensalidades.historico(List.of(vinculo.getId())).getOrDefault(vinculo.getId(), List.of()));
    }

    private VinculoDto paraDto(Vinculo vinculo, List<Mensalidade> historico) {
        Usuario profissional = usuarioRepository.findById(vinculo.getProfissionalId()).orElse(null);
        Usuario aluno = usuarioRepository.findById(vinculo.getAlunoId()).orElse(null);
        if (profissional == null || aluno == null) return null;
        return VinculoDto.de(vinculo, profissional, aluno, mensalidades.paraDto(vinculo, historico, LocalDateTime.now()));
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
