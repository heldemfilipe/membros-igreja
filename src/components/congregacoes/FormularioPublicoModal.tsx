"use client"

import { useEffect, useState } from 'react'
import { useToast } from '@/components/ui/use-toast'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Loader2, Copy, ExternalLink, Check } from 'lucide-react'
import type { FormularioPublicoConfig } from '@/types'

export type AlvoFormulario = { id: number; nome: string; slug?: string | null }

const BLOCOS: { key: keyof FormularioPublicoConfig; titulo: string; descricao: string }[] = [
  { key: 'nascimento', titulo: 'Data de nascimento', descricao: 'Útil para aniversariantes.' },
  { key: 'endereco', titulo: 'Endereço', descricao: 'CEP, logradouro, número, bairro, cidade e estado — mesmo padrão do cadastro de membro.' },
  { key: 'documentos', titulo: 'Documentos', descricao: 'CPF, RG, tipo sanguíneo e naturalidade.' },
  { key: 'estado_civil', titulo: 'Estado civil', descricao: 'Estado civil e data de casamento.' },
  { key: 'escolaridade_area', titulo: 'Formação e área de atuação', descricao: 'Escolaridade e profissão/área de atuação.' },
  { key: 'dons_talentos', titulo: 'Dons e talentos', descricao: 'O que a pessoa já sabe fazer e o que gostaria de aprender.' },
  { key: 'vida_espiritual', titulo: 'Vida espiritual', descricao: 'Batismos (com data e local), dom espiritual, pregação, discipulado, ministério.' },
  { key: 'origem_religiosa', titulo: 'Religião anterior', descricao: 'Para quem nunca foi evangélico, e espaço opcional pra contar sobre pacto/ritual espiritual em outra religião.' },
  { key: 'convidado_por', titulo: 'Quem convidou', descricao: 'Quem convidou ou conhecidos na igreja.' },
  { key: 'observacoes', titulo: 'Observações gerais', descricao: 'Espaço livre para a pessoa contar mais.' },
  { key: 'desafios_pessoais', titulo: 'Espaço pessoal (sensível)', descricao: 'Lista de dificuldades pra marcar (finanças, casamento, emocional, vícios...) + espaço pra contar traumas e história de vida. Desligado por padrão.' },
]

/** Link e blocos do formulário de autocadastro de uma congregação. */
export function FormularioPublicoModal({
  alvo, token, onClose,
}: {
  alvo: AlvoFormulario | null
  token: string | null
  onClose: () => void
}) {
  const { toast } = useToast()
  const [config, setConfig] = useState<FormularioPublicoConfig | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!alvo || !token) { setConfig(null); return }
    setCarregando(true)
    fetch(`/api/formulario-publico/config?congregacao_id=${alvo.id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(setConfig)
      .catch(() => setConfig(null))
      .finally(() => setCarregando(false))
  }, [alvo, token])

  if (!alvo) return null

  const link = typeof window !== 'undefined'
    ? `${window.location.origin}/cadastro/${alvo.slug || alvo.id}`
    : ''

  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      toast({ title: 'Link copiado!' })
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      toast({ title: 'Não foi possível copiar. Selecione e copie manualmente.', variant: 'destructive' })
    }
  }

  const salvar = async () => {
    if (!config) return
    setSalvando(true)
    try {
      const res = await fetch('/api/formulario-publico/config', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, congregacao_id: alvo.id }),
      })
      if (!res.ok) throw new Error()
      toast({ title: 'Configuração salva!' })
      onClose()
    } catch {
      toast({ title: 'Erro ao salvar.', variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open onOpenChange={o => { if (!o) onClose() }}>
      <DialogContent className="flex flex-col gap-0 p-0 w-[calc(100vw-1.5rem)] sm:w-full sm:max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[88vh] overflow-hidden rounded-lg">
        <DialogHeader className="px-5 sm:px-6 pt-5 sm:pt-6 pb-3 text-left">
          <DialogTitle className="pr-8">Formulário público · {alvo.nome}</DialogTitle>
          <DialogDescription>
            Link para a pessoa preencher o próprio cadastro. Os envios ficam pendentes em Membros até alguém aprovar.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 pb-4 space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Link de cadastro</p>
            <div className="h-10 px-3 rounded-md border border-input bg-muted/40 flex items-center text-sm text-muted-foreground min-w-0">
              <span className="truncate select-all">{link}</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={copiarLink} className="gap-1.5">
                {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiado ? 'Copiado' : 'Copiar'}
              </Button>
              <a href={link} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <ExternalLink className="h-4 w-4" /> Abrir
                </Button>
              </a>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Quais blocos aparecem</p>
            <p className="text-xs text-muted-foreground pt-1 pb-1">
              Nome, telefone e e-mail sempre aparecem. Escolha o que mais faz sentido pedir de primeira.
            </p>
            {carregando ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : !config ? (
              <p className="text-sm text-muted-foreground py-4">Não foi possível carregar a configuração.</p>
            ) : (
              BLOCOS.map(b => (
                <label key={b.key} className="flex items-start gap-3 py-2.5 border-b last:border-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!config[b.key]}
                    onChange={() => setConfig(c => c ? { ...c, [b.key]: !c[b.key] } : c)}
                    className="h-4 w-4 mt-0.5 accent-primary shrink-0"
                  />
                  <span className="flex-1 min-w-0">
                    <span className="text-sm font-medium block">{b.titulo}</span>
                    <span className="text-xs text-muted-foreground">{b.descricao}</span>
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2 sm:space-x-0 border-t px-5 sm:px-6 py-3">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">Cancelar</Button>
          <Button onClick={salvar} disabled={salvando || !config} className="w-full sm:w-auto gap-2">
            {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar configuração
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
