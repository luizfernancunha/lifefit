package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String email;
    private String senha;
    private String tipo;
    private Long meuTreinadorId;
    private Long meuNutricionistaId;
    private String foto;

    // Dados físicos do aluno
    private Double peso;
    private Integer alturaCm;
    private Integer idade;
    /** SEDENTARIO, LEVE, MODERADO, INTENSO ou MUITO_INTENSO. */
    private String nivelAtividade;
    /** M ou F, usado só no cálculo da meta de calorias. */
    private String sexo;
    /** PERDER, MANTER ou GANHAR peso. */
    private String objetivo;

    // Respostas do aluno no gerador de treino (service/GeradorDeTreino), para a tela abrir preenchida
    /** Dias de treino por semana, de 2 a 6. */
    private Integer treinoDias;
    /** INICIANTE, INTERMEDIARIO ou AVANCADO. */
    @Column(length = 20)
    private String treinoExperiencia;
    /** ACADEMIA, CASA_HALTERES ou CASA (sem equipamento). */
    @Column(length = 20)
    private String treinoLocal;
    /** Minutos por treino. */
    private Integer treinoMinutos;

    // Perfil público do profissional (treinador ou nutricionista)
    private String especialidade;

    @Column(columnDefinition = "TEXT")
    private String bio;

    /** Mensalidade que o profissional cobra, em reais. Sem preço ele não recebe pedidos. */
    @Column(precision = 10, scale = 2)
    private java.math.BigDecimal precoMensal;

    /** CREF do treinador ou CRN do nutricionista, informado no cadastro. */
    private String registroProfissional;

    /** Situação do cadastro do profissional: PENDENTE, APROVADO ou RECUSADO. Nulo para aluno. */
    private String aprovacao;

    /** Pode aprovar profissionais. Definido só pela configuração lifefit.admins, nunca pela API. */
    private Boolean admin;

    /** Conta Google ligada (o "sub" do OpenID Connect, que não muda); nula se a pessoa não entra pelo Google. */
    @Column(length = 64)
    private String googleId;

    /**
     * A conta nasceu pelo Google e ainda não tem senha do Life Fit: a coluna senha guarda um valor aleatório que
     * ninguém conhece. Em Conta, "Criar senha" não pede a atual, e apagar a conta pede o email no lugar da senha.
     */
    private Boolean semSenha;

    public boolean temSenha() {
        return !Boolean.TRUE.equals(semSenha);
    }

    /**
     * Quando a pessoa provou que o email é dela: pelo link do cadastro, por uma senha nova pedida por email ou pelo
     * Google (que só devolve email confirmado). Nulo: ainda não provou. Não bloqueia nada; o app só avisa, e a equipe
     * vê em Aprovações se o email do profissional foi confirmado.
     */
    private LocalDateTime emailConfirmadoEm;

    public boolean emailConfirmado() {
        return emailConfirmadoEm != null;
    }

    /**
     * Versão em vigor dos Termos de uso e da Política de privacidade (pages/Termos.tsx e pages/Privacidade.tsx).
     * Mudou o texto de uma delas? Troque esta data e a data escrita na página: todos aceitam de novo ao entrar.
     */
    public static final String VERSAO_DOS_TERMOS = "2026-12-06";

    /** Versão dos termos que a pessoa aceitou; nula se nunca aceitou. */
    @Column(length = 20)
    private String termosVersao;

    /** Quando aceitou essa versão dos termos. */
    private LocalDateTime termosAceitosEm;

    /** Quando o aluno autorizou o uso dos dados de saúde (LGPD, art. 11). Nulo para profissional. */
    private LocalDateTime dadosSaudeAceitosEm;

    /** Falta aceitar os termos em vigor, ou (aluno) autorizar o uso dos dados de saúde. */
    public boolean termosPendentes() {
        return !VERSAO_DOS_TERMOS.equals(termosVersao) || ("aluno".equals(tipo) && dadosSaudeAceitosEm == null);
    }

    /** Grava o aceite dos termos em vigor e, para aluno, a autorização dos dados de saúde. */
    public void aceitarTermos(LocalDateTime agora) {
        termosVersao = VERSAO_DOS_TERMOS;
        termosAceitosEm = agora;
        if ("aluno".equals(tipo)) dadosSaudeAceitosEm = agora;
    }

    public boolean ehProfissional() {
        return "treinador".equals(tipo) || "nutricionista".equals(tipo);
    }

    public boolean ehProfissionalAprovado() {
        return ehProfissional() && "APROVADO".equals(aprovacao);
    }

    /**
     * Aparece para os alunos (lista de profissionais e "Perto de você") e recebe pedidos: aprovado e com mensalidade
     * (decidido pelo dono em 30/11/2026; sem mensalidade, só o perfil continua abrindo pelo endereço).
     */
    public boolean apareceParaAlunos() {
        return ehProfissionalAprovado() && precoMensal != null;
    }
}