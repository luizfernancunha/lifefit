package com.lifefit.controller;

import com.lifefit.dto.LocalDto;
import com.lifefit.dto.ProfissionalDto;
import com.lifefit.model.Academia;
import com.lifefit.model.LocalDeAtendimento;
import com.lifefit.model.Usuario;
import com.lifefit.repository.AcademiaRepository;
import com.lifefit.repository.ImportacaoDeAcademiasRepository;
import com.lifefit.repository.LocalDeAtendimentoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.Enderecos;
import com.lifefit.service.ImportarAcademias;
import com.lifefit.service.LimiteDeTentativas;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Lugares: a tela "Perto de você" (academias e profissionais presenciais), os lugares onde o profissional atende e a
 * busca de endereços (service/Enderecos).
 *
 * Privacidade: a tela não manda a localização da pessoa, só o quadrado de 0,1 grau (uns 11 km) onde ela está, e a
 * distância exata é calculada no aparelho. O CEP digitado passa pela busca de endereços e não é guardado.
 */
@RestController
@RequiredArgsConstructor
public class LugaresApiController {

    private static final List<String> PROFISSIONAIS = List.of("treinador", "nutricionista");
    private static final int MAXIMO_DE_LOCAIS = 5;
    private static final int MAXIMO_DE_ACADEMIAS = 3000;
    /** O Brasil, com folga, em graus. */
    private static final double SUL = -34.0, NORTE = 5.5, OESTE = -74.5, LESTE = -28.5;

    private final UsuarioRepository usuarioRepository;
    private final AcademiaRepository academiaRepository;
    private final ImportacaoDeAcademiasRepository importacaoRepository;
    private final LocalDeAtendimentoRepository localRepository;
    private final Enderecos enderecos;
    private final LimiteDeTentativas limite;

    public record LocalRequest(String tipo, String nome, Long academiaId, String endereco, String bairro, String cidade,
                               String uf, Double latitude, Double longitude, String observacao) {}

    public record TextoRequest(String texto) {}

    public record CepRequest(String cep) {}

    public record PontoRequest(Double latitude, Double longitude) {}

    /**
     * Uma academia na tela "Perto de você": do OpenStreetMap (`academiaId`) ou cadastrada por um profissional do Life
     * Fit que não a achou na lista (`doLifeFit`). `profissionais`: os ids de quem atende nela.
     */
    public record AcademiaPerto(String chave, Long academiaId, String nome, String endereco, String bairro, String cidade,
                                String uf, double latitude, double longitude, boolean doLifeFit,
                                List<Long> profissionais) {}

    /** `listaPronta`: falso enquanto nenhum estado foi importado (a tela avisa que a lista está sendo preparada). */
    public record Perto(List<AcademiaPerto> academias, List<ProfissionalDto> profissionais, boolean listaPronta) {}

    /**
     * O que há em volta do quadrado (`lat`, `lng`) = (piso de latitude × 10, piso de longitude × 10), com `alcance`
     * quadrados para cada lado (1 a 3: de uns 33 a uns 77 km de lado).
     */
    @GetMapping("/api/perto")
    public ResponseEntity<?> perto(@RequestParam int lat, @RequestParam int lng,
                                   @RequestParam(defaultValue = "1") int alcance) {
        if (alcance < 1 || alcance > 3 || lat < SUL * 10 - 1 || lat > NORTE * 10 || lng < OESTE * 10 - 1 || lng > LESTE * 10) {
            return erro(HttpStatus.BAD_REQUEST, "Lugar fora do Brasil.");
        }
        BigDecimal sul = grau(lat - alcance), norte = grau(lat + alcance + 1);
        BigDecimal oeste = grau(lng - alcance), leste = grau(lng + alcance + 1);

        // Profissionais que aparecem para os alunos (aprovados e com mensalidade) com algum lugar na área, cada um com
        // todos os seus lugares.
        List<LocalDeAtendimento> naArea = localRepository.findByLatitudeBetweenAndLongitudeBetween(sul, norte, oeste, leste);
        Map<Long, Usuario> aprovados = usuarioRepository.findAllById(
                        naArea.stream().map(LocalDeAtendimento::getProfissionalId).collect(Collectors.toSet())).stream()
                .filter(Usuario::apareceParaAlunos)
                .collect(Collectors.toMap(Usuario::getId, Function.identity()));
        List<LocalDeAtendimento> validos = naArea.stream().filter(l -> aprovados.containsKey(l.getProfissionalId())).toList();
        Map<Long, List<LocalDto>> todosOsLocais = aprovados.isEmpty() ? Map.of() : localRepository
                .findByProfissionalIdInOrderByOrdemAsc(aprovados.keySet()).stream()
                .collect(Collectors.groupingBy(LocalDeAtendimento::getProfissionalId,
                        Collectors.mapping(LocalDto::de, Collectors.toList())));
        List<ProfissionalDto> profissionais = aprovados.values().stream()
                .sorted((a, b) -> a.getNome().compareToIgnoreCase(b.getNome()))
                .map(u -> ProfissionalDto.de(u, todosOsLocais.getOrDefault(u.getId(), List.of())))
                .toList();

        // Academias do OpenStreetMap, com quem atende nelas.
        Map<Long, Set<Long>> quemAtende = new LinkedHashMap<>();
        for (LocalDeAtendimento l : validos) {
            if (l.getAcademiaId() != null) {
                quemAtende.computeIfAbsent(l.getAcademiaId(), id -> new LinkedHashSet<>()).add(l.getProfissionalId());
            }
        }
        List<AcademiaPerto> academias = new ArrayList<>();
        for (Academia a : academiaRepository.findByLatitudeBetweenAndLongitudeBetween(sul, norte, oeste, leste,
                Limit.of(MAXIMO_DE_ACADEMIAS))) {
            academias.add(new AcademiaPerto("osm-" + a.getId(), a.getId(), a.getNome(), a.getEndereco(), a.getBairro(),
                    a.getCidade(), a.getUf(), a.getLatitude().doubleValue(), a.getLongitude().doubleValue(), false,
                    List.copyOf(quemAtende.getOrDefault(a.getId(), Set.of()))));
        }

        // Academias que os profissionais cadastraram à mão (não estavam na lista). A mesma academia cadastrada por mais
        // de um (mesmo nome, a menos de uns 200 m) aparece uma vez só, com todos.
        List<LocalDeAtendimento> aMao = validos.stream()
                .filter(l -> LocalDeAtendimento.ACADEMIA.equals(l.getTipo()) && l.getAcademiaId() == null).toList();
        List<LocalDeAtendimento> representantes = new ArrayList<>();
        Map<Long, Set<Long>> profissionaisDoRepresentante = new LinkedHashMap<>();
        for (LocalDeAtendimento l : aMao) {
            LocalDeAtendimento igual = representantes.stream().filter(r -> mesmaAcademia(r, l)).findFirst().orElse(null);
            if (igual == null) {
                representantes.add(l);
                profissionaisDoRepresentante.computeIfAbsent(l.getId(), id -> new LinkedHashSet<>()).add(l.getProfissionalId());
            } else {
                profissionaisDoRepresentante.get(igual.getId()).add(l.getProfissionalId());
            }
        }
        for (LocalDeAtendimento l : representantes) {
            academias.add(new AcademiaPerto("local-" + l.getId(), null, l.getNome(), l.getEndereco(), l.getBairro(),
                    l.getCidade(), l.getUf(), l.getLatitude().doubleValue(), l.getLongitude().doubleValue(), true,
                    List.copyOf(profissionaisDoRepresentante.get(l.getId()))));
        }

        return ResponseEntity.ok(new Perto(academias, profissionais, importacaoRepository.existsByImportadaEmIsNotNull()));
    }

    /** Os lugares do próprio profissional logado (aprovado ou não). */
    @GetMapping("/api/perfil-profissional/locais")
    public ResponseEntity<?> meusLocais(@AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!PROFISSIONAIS.contains(eu.getTipo())) {
            return erro(HttpStatus.FORBIDDEN, "Só treinadores e nutricionistas cadastram onde atendem.");
        }
        return ResponseEntity.ok(localRepository.findByProfissionalIdOrderByOrdemAsc(eu.getId()).stream()
                .map(LocalDto::de).toList());
    }

    /** Troca a lista inteira de lugares do profissional logado. Lista vazia = atende só online. */
    @PutMapping("/api/perfil-profissional/locais")
    @Transactional
    public ResponseEntity<?> salvarLocais(@RequestBody(required = false) List<LocalRequest> pedidos,
                                          @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!PROFISSIONAIS.contains(eu.getTipo())) {
            return erro(HttpStatus.FORBIDDEN, "Só treinadores e nutricionistas cadastram onde atendem.");
        }
        List<LocalRequest> lista = pedidos == null ? List.of() : pedidos;
        if (lista.size() > MAXIMO_DE_LOCAIS) {
            return erro(HttpStatus.BAD_REQUEST, "Cadastre até " + MAXIMO_DE_LOCAIS + " lugares.");
        }

        List<LocalDeAtendimento> novos = new ArrayList<>();
        Set<Long> academiasUsadas = new HashSet<>();
        for (int i = 0; i < lista.size(); i++) {
            LocalRequest p = lista.get(i);
            if (p == null) return erro(HttpStatus.BAD_REQUEST, "Lugar vazio na lista.");
            String tipo = p.tipo() == null ? "" : p.tipo().trim().toUpperCase(Locale.ROOT);
            if (!LocalDeAtendimento.TIPOS.contains(tipo)) {
                return erro(HttpStatus.BAD_REQUEST, "Escolha o tipo de cada lugar: academia, parque, praça ou consultório.");
            }
            String nome = limpar(p.nome());
            String observacao = limpar(p.observacao());
            if (observacao != null && observacao.length() > 200) {
                return erro(HttpStatus.BAD_REQUEST, "A observação de cada lugar pode ter até 200 caracteres.");
            }

            LocalDeAtendimento l = new LocalDeAtendimento();
            l.setProfissionalId(eu.getId());
            l.setOrdem(i);
            l.setTipo(tipo);
            l.setObservacao(observacao);

            if (p.academiaId() != null) {
                // Academia da lista: o ponto e o endereço vêm dela, não do pedido.
                if (!LocalDeAtendimento.ACADEMIA.equals(tipo)) {
                    return erro(HttpStatus.BAD_REQUEST, "Só um lugar do tipo academia pode ser uma academia da lista.");
                }
                Academia a = academiaRepository.findById(p.academiaId()).orElse(null);
                if (a == null) {
                    return erro(HttpStatus.BAD_REQUEST, "Uma das academias saiu da lista. Escolha de novo.");
                }
                if (!academiasUsadas.add(a.getId())) {
                    return erro(HttpStatus.BAD_REQUEST, "A mesma academia aparece duas vezes.");
                }
                l.setAcademiaId(a.getId());
                l.setNome(nome != null ? nome : a.getNome());
                l.setEndereco(a.getEndereco());
                l.setBairro(a.getBairro());
                l.setCidade(a.getCidade());
                l.setUf(a.getUf());
                l.setLatitude(a.getLatitude());
                l.setLongitude(a.getLongitude());
            } else {
                if (p.latitude() == null || p.longitude() == null) {
                    return erro(HttpStatus.BAD_REQUEST, "Marque onde fica " + (nome == null ? "cada lugar" : nome)
                            + ": procure o endereço ou use sua localização.");
                }
                if (p.latitude() < SUL || p.latitude() > NORTE || p.longitude() < OESTE || p.longitude() > LESTE) {
                    return erro(HttpStatus.BAD_REQUEST, "Os lugares precisam ficar no Brasil.");
                }
                String endereco = limpar(p.endereco()), bairro = limpar(p.bairro()), cidade = limpar(p.cidade());
                String uf = limpar(p.uf());
                if (endereco != null && endereco.length() > 160 || bairro != null && bairro.length() > 80
                        || cidade != null && cidade.length() > 80) {
                    return erro(HttpStatus.BAD_REQUEST, "Endereço comprido demais.");
                }
                if (uf != null && !ImportarAcademias.UFS.contains(uf.toUpperCase(Locale.ROOT))) {
                    return erro(HttpStatus.BAD_REQUEST, "Estado inválido.");
                }
                l.setNome(nome);
                l.setEndereco(endereco);
                l.setBairro(bairro);
                l.setCidade(cidade);
                l.setUf(uf == null ? null : uf.toUpperCase(Locale.ROOT));
                l.setLatitude(BigDecimal.valueOf(p.latitude()).setScale(6, RoundingMode.HALF_UP));
                l.setLongitude(BigDecimal.valueOf(p.longitude()).setScale(6, RoundingMode.HALF_UP));
            }

            if (l.getNome() == null || l.getNome().length() < 2) {
                return erro(HttpStatus.BAD_REQUEST, "Dê um nome a cada lugar, como \"Academia Corpo Livre\" ou \"Parque da Cidade\".");
            }
            if (l.getNome().length() > 80) {
                return erro(HttpStatus.BAD_REQUEST, "O nome de cada lugar pode ter até 80 caracteres.");
            }
            novos.add(l);
        }

        localRepository.deleteByProfissionalId(eu.getId());
        localRepository.flush();
        return ResponseEntity.ok(localRepository.saveAll(novos).stream().map(LocalDto::de).toList());
    }

    /** Até 5 lugares para um texto livre. Para o profissional achar onde atende. */
    @PostMapping("/api/enderecos/procurar")
    public ResponseEntity<?> procurar(@RequestBody TextoRequest pedido, @AuthenticationPrincipal UserDetails userDetails) {
        String texto = pedido == null ? null : limpar(pedido.texto());
        if (texto == null || texto.length() < 3 || texto.length() > 160) {
            return erro(HttpStatus.BAD_REQUEST, "Escreva o endereço ou o nome do lugar, com a cidade.");
        }
        ResponseEntity<?> espera = esperar(userDetails);
        if (espera != null) return espera;
        try {
            return ResponseEntity.ok(enderecos.procurar(texto));
        } catch (Enderecos.Indisponivel e) {
            return erro(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        }
    }

    /** O lugar de um CEP. Para o aluno achar o que está perto sem dar a localização, e para o profissional. */
    @PostMapping("/api/enderecos/cep")
    public ResponseEntity<?> cep(@RequestBody CepRequest pedido, @AuthenticationPrincipal UserDetails userDetails) {
        String cep = pedido == null || pedido.cep() == null ? "" : pedido.cep().replaceAll("\\D", "");
        if (cep.length() != 8) return erro(HttpStatus.BAD_REQUEST, "O CEP tem 8 números.");
        ResponseEntity<?> espera = esperar(userDetails);
        if (espera != null) return espera;
        try {
            return enderecos.doCep(cep).<ResponseEntity<?>>map(ResponseEntity::ok)
                    .orElseGet(() -> erro(HttpStatus.NOT_FOUND, "Não achamos esse CEP. Confira os números."));
        } catch (Enderecos.Indisponivel e) {
            return erro(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        }
    }

    /** O endereço de um ponto. Para o profissional marcar o lugar onde está. */
    @PostMapping("/api/enderecos/ponto")
    public ResponseEntity<?> ponto(@RequestBody PontoRequest pedido, @AuthenticationPrincipal UserDetails userDetails) {
        if (pedido == null || pedido.latitude() == null || pedido.longitude() == null
                || pedido.latitude() < SUL || pedido.latitude() > NORTE
                || pedido.longitude() < OESTE || pedido.longitude() > LESTE) {
            return erro(HttpStatus.BAD_REQUEST, "Esse ponto fica fora do Brasil.");
        }
        ResponseEntity<?> espera = esperar(userDetails);
        if (espera != null) return espera;
        try {
            return enderecos.doPonto(pedido.latitude(), pedido.longitude()).<ResponseEntity<?>>map(ResponseEntity::ok)
                    .orElseGet(() -> erro(HttpStatus.NOT_FOUND, "Não achamos o endereço desse ponto."));
        } catch (Enderecos.Indisponivel e) {
            return erro(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        }
    }

    /** 30 buscas de endereço a cada 10 minutos por pessoa: o serviço de fora aceita pouco. */
    private ResponseEntity<?> esperar(UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        long espera = limite.tentar("enderecos:" + eu.getId(), 30, Duration.ofMinutes(10));
        return espera > 0 ? AuthApiController.muitasTentativas(espera) : null;
    }

    private static boolean mesmaAcademia(LocalDeAtendimento a, LocalDeAtendimento b) {
        return normalizar(a.getNome()).equals(normalizar(b.getNome()))
                && Math.abs(a.getLatitude().doubleValue() - b.getLatitude().doubleValue()) < 0.002
                && Math.abs(a.getLongitude().doubleValue() - b.getLongitude().doubleValue()) < 0.002;
    }

    private static String normalizar(String texto) {
        return Normalizer.normalize(Objects.requireNonNullElse(texto, "").trim().toLowerCase(Locale.ROOT),
                Normalizer.Form.NFD).replaceAll("\\p{M}", "").replaceAll("\\s+", " ");
    }

    private static BigDecimal grau(int decimos) {
        return BigDecimal.valueOf(decimos, 1);
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static String limpar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
