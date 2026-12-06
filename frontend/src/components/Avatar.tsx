import { iniciais } from '../navegacao'
import base from '../styles/base.module.css'

/** Foto de perfil ou, sem foto, as iniciais do nome. Decorativo: o nome sempre aparece ao lado. */
export function Avatar({ nome, foto, grande = false }: { nome: string; foto: string | null; grande?: boolean }) {
  const classe = grande ? `${base.avatar} ${base.avatarGrande}` : base.avatar
  return foto ? (
    <img className={classe} src={foto} alt="" />
  ) : (
    <span className={classe} aria-hidden="true">
      {iniciais(nome)}
    </span>
  )
}
