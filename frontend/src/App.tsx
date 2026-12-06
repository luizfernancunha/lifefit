import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { Casca } from './components/Casca'
import { casaDe } from './navegacao'
import { RotaDePapel } from './routes/RotaDePapel'
import { RotaProtegida } from './routes/RotaProtegida'
import { carregarTela } from './carregarTela'
import { EsperaDeTela } from './components/EsperaDeTela'

// Cada tela é baixada só quando alguém abre a rota (carregarTela.ts).
const Alunos = carregarTela(() => import('./pages/Alunos').then((m) => m.Alunos))
const Aprovacoes = carregarTela(() => import('./pages/Aprovacoes').then((m) => m.Aprovacoes))
const ConfirmarEmail = carregarTela(() => import('./pages/PeloEmail').then((m) => m.ConfirmarEmail))
const Conta = carregarTela(() => import('./pages/Conta').then((m) => m.Conta))
const Conversa = carregarTela(() => import('./pages/Conversa').then((m) => m.Conversa))
const Conversas = carregarTela(() => import('./pages/Conversas').then((m) => m.Conversas))
const Dieta = carregarTela(() => import('./pages/Dieta').then((m) => m.Dieta))
const DietaDoAluno = carregarTela(() => import('./pages/DietaDoAluno').then((m) => m.DietaDoAluno))
const EditarFichaDoAluno = carregarTela(() => import('./pages/EditarFicha').then((m) => m.EditarFichaDoAluno))
const EditarMinhaFicha = carregarTela(() => import('./pages/EditarFicha').then((m) => m.EditarMinhaFicha))
const EsqueciSenha = carregarTela(() => import('./pages/PeloEmail').then((m) => m.EsqueciSenha))
const Evolucao = carregarTela(() => import('./pages/Evolucao').then((m) => m.Evolucao))
const EvolucaoDoAluno = carregarTela(() => import('./pages/EvolucaoDoAluno').then((m) => m.EvolucaoDoAluno))
const FichasDoAluno = carregarTela(() => import('./pages/FichasDoAluno').then((m) => m.FichasDoAluno))
const GerarTreino = carregarTela(() => import('./pages/GerarTreino').then((m) => m.GerarTreino))
const Inicio = carregarTela(() => import('./pages/Inicio').then((m) => m.Inicio))
const Login = carregarTela(() => import('./pages/Login').then((m) => m.Login))
const PaginaInicial = carregarTela(() => import('./pages/PaginaInicial').then((m) => m.PaginaInicial))
const PerfilDoProfissional = carregarTela(() => import('./pages/PerfilDoProfissional').then((m) => m.PerfilDoProfissional))
const PertoDeVoce = carregarTela(() => import('./pages/PertoDeVoce').then((m) => m.PertoDeVoce))
const PerfilPublico = carregarTela(() => import('./pages/PerfilPublico').then((m) => m.PerfilPublico))
const Privacidade = carregarTela(() => import('./pages/Privacidade').then((m) => m.Privacidade))
const Profissionais = carregarTela(() => import('./pages/Profissionais').then((m) => m.Profissionais))
const RedefinirSenha = carregarTela(() => import('./pages/PeloEmail').then((m) => m.RedefinirSenha))
const Termos = carregarTela(() => import('./pages/Termos').then((m) => m.Termos))
const Treino = carregarTela(() => import('./pages/Treino').then((m) => m.Treino))

export default function App() {
  const { carregando, usuario } = useAuth()

  // Espera saber se há sessão aberta antes de decidir entre login e painel.
  if (carregando) {
    return (
      <p className="tela-carregando" role="status">
        Carregando…
      </p>
    )
  }

  return (
    <EsperaDeTela cheia>
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* "/" é a página pública; quem já entrou segue para a sua tela inicial. */}
        <Route path="/" element={usuario ? <Navigate to={casaDe(usuario.tipo)} replace /> : <PaginaInicial />} />
        {/* Visitante vê o perfil público; logado, a mesma rota abre a tela do aluno, dentro da casca. */}
        {!usuario && <Route path="/profissionais/:id" element={<PerfilPublico />} />}
        {/* Textos públicos, para todos, com ou sem login (e também antes de aceitar os termos). */}
        <Route path="/termos" element={<Termos />} />
        <Route path="/privacidade" element={<Privacidade />} />
        {/* Os links dos emails, também públicos: podem ser abertos em outro aparelho, sem login. */}
        <Route path="/esqueci-senha" element={<EsqueciSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route path="/confirmar-email" element={<ConfirmarEmail />} />

        {/* Tudo daqui para baixo exige login e aparece dentro da casca (que tem a sua própria espera). */}
        <Route element={<RotaProtegida />}>
          <Route element={<Casca />}>
            <Route element={<RotaDePapel papeis={['aluno']} />}>
              <Route path="/inicio" element={<Inicio />} />
              <Route path="/profissionais" element={<Profissionais />} />
              <Route path="/profissionais/:id" element={<PerfilDoProfissional />} />
              <Route path="/perto" element={<PertoDeVoce />} />
              <Route path="/treino" element={<Treino />} />
              <Route path="/treino/fichas/nova" element={<EditarMinhaFicha />} />
              <Route path="/treino/fichas/:fichaId" element={<EditarMinhaFicha />} />
              <Route path="/treino/gerar" element={<GerarTreino />} />
              <Route path="/dieta" element={<Dieta />} />
              <Route path="/evolucao" element={<Evolucao />} />
            </Route>
            <Route element={<RotaDePapel papeis={['treinador', 'nutricionista']} />}>
              <Route path="/alunos" element={<Alunos />} />
              <Route path="/alunos/:alunoId/fichas" element={<FichasDoAluno />} />
              <Route path="/alunos/:alunoId/fichas/nova" element={<EditarFichaDoAluno />} />
              <Route path="/alunos/:alunoId/fichas/:fichaId" element={<EditarFichaDoAluno />} />
              <Route path="/alunos/:alunoId/dieta" element={<DietaDoAluno />} />
              <Route path="/alunos/:alunoId/evolucao" element={<EvolucaoDoAluno />} />
            </Route>
            <Route path="/conversas" element={<Conversas />} />
            <Route path="/conversas/:contatoId" element={<Conversa />} />
            <Route path="/conta" element={<Conta />} />
            <Route path="/aprovacoes" element={<Aprovacoes />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </EsperaDeTela>
  )
}
