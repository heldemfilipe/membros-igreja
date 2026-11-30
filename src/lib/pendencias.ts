import { useEffect, useState } from 'react'
import type { Membro } from '@/types'

export type PendenciaKey = 'cpf' | 'nascimento' | 'casamento'

export const PENDENCIA_LABEL: Record<PendenciaKey, string> = {
  cpf: 'CPF',
  nascimento: 'Nascimento',
  casamento: 'Data casamento',
}

const ESTADOS_CASADO = ['Casado(a)', 'União Estável']

/** Lista os dados importantes que faltam no cadastro. Visitantes não entram. */
export function pendenciasCadastro(m: Membro): PendenciaKey[] {
  if (m.tipo_participante === 'Visitante') return []
  const out: PendenciaKey[] = []
  if (!m.cpf?.trim()) out.push('cpf')
  if (!m.data_nascimento) out.push('nascimento')
  if (m.estado_civil && ESTADOS_CASADO.includes(m.estado_civil) && !m.data_casamento) out.push('casamento')
  return out
}

export function formatarCPF(cpf?: string | null): string {
  if (!cpf) return ''
  const d = cpf.replace(/\D/g, '')
  if (d.length !== 11) return cpf
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

/** Booleano salvo no localStorage (preferência por navegador). */
export function usePreferencia(chave: string, padrao: boolean): [boolean, (v: boolean) => void] {
  const [valor, setValor] = useState(padrao)
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(chave)
      if (salvo !== null) setValor(salvo === '1')
    } catch { /* ignore */ }
  }, [chave])
  const set = (v: boolean) => {
    setValor(v)
    try { localStorage.setItem(chave, v ? '1' : '0') } catch { /* ignore */ }
  }
  return [valor, set]
}
