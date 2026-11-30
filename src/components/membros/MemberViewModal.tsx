"use client"

import { useState, useEffect } from 'react'
import { Membro, VisitaRecente, Familiar, Historico, Formacao } from '@/types'
import { calcularIdade, formatarData, cn } from '@/lib/utils'
import { getCargoStyle, getDeptBadgeStyle } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import {
  Phone, MapPin, Calendar, Pencil, Mail, CalendarDays, Plus, Loader2, Users, BookOpen, Heart,
  Eye, EyeOff, Contact, AlertTriangle, UserCheck,
} from 'lucide-react'
import { pendenciasCadastro, PENDENCIA_LABEL, formatarCPF, usePreferencia } from '@/lib/pendencias'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/ui/use-toast'

const TIPO_BADGE_CLASS: Record<string, string> = {
  Membro:     'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700',
  Congregado: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
  Visitante:  'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700',
}

function hoje(): string {
  return new Date().toISOString().split('T')[0]
}

interface Props {
  membro: Membro | null
  open: boolean
  onClose: () => void
  onEdit?: (id: number) => void
  onVisitaRegistrada?: () => void
}

export function MemberViewModal({ membro, open, onClose, onEdit, onVisitaRegistrada }: Props) {
  const { token } = useAuth()
  const { toast } = useToast()
  const [visitas, setVisitas] = useState<VisitaRecente[]>([])
  const [familiares, setFamiliares] = useState<Familiar[]>([])
  const [historicos, setHistoricos] = useState<Historico[]>([])
  const [formacoes, setFormacoes] = useState<Formacao[]>([])
  const [showNovaVisita, setShowNovaVisita] = useState(false)
  const [dataVisita, setDataVisita] = useState(hoje())
  const [obsVisita, setObsVisita] = useState('')
  const [savingVisita, setSavingVisita] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [ocultarSensiveis, setOcultarSensiveis] = usePreferencia('membros:ocultarSensiveis', true)

  // Busca dados completos (familiares + historicos) ao abrir
  useEffect(() => {
    if (!membro || !open || !token) return
    setLoadingDetails(true)
    fetch(`/api/membros/${membro.id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) {
          setFamiliares(data.familiares || [])
          setHistoricos(data.historicos || [])
          setFormacoes(data.formacoes || [])
        }
      })
      .catch(() => {})
      .finally(() => setLoadingDetails(false))
  }, [membro, open, token])

  // Busca visitas (apenas para visitantes)
  useEffect(() => {
    if (!membro || membro.tipo_participante !== 'Visitante' || !open || !token) return
    fetch(`/api/visitas?membro_id=${membro.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : [])
      .then(setVisitas)
      .catch(() => {})
  }, [membro, open, token])

  useEffect(() => {
    if (!open) {
      setShowNovaVisita(false)
      setDataVisita(hoje())
      setObsVisita('')
      setVisitas([])
      setFamiliares([])
      setHistoricos([])
      setFormacoes([])
    }
  }, [open])

  const handleRegistrarVisita = async () => {
    if (!membro) return
    setSavingVisita(true)
    try {
      const res = await fetch('/api/visitas', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ membro_id: membro.id, data_visita: dataVisita, observacoes: obsVisita }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: data.error || 'Erro ao registrar.', variant: 'destructive' })
        return
      }
      toast({ title: '✓ Visita registrada!' })
      setShowNovaVisita(false)
      setObsVisita('')
      const r = await fetch(`/api/visitas?membro_id=${membro.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (r.ok) setVisitas(await r.json())
      onVisitaRegistrada?.()
    } finally {
      setSavingVisita(false)
    }
  }

  if (!membro) return null

  const idade = calcularIdade(membro.data_nascimento || null)
  const isVisitante = membro.tipo_participante === 'Visitante'

  const infoRows = [
    membro.data_nascimento && {
      icon: Calendar,
      label: 'Nascimento',
      value: `${formatarData(membro.data_nascimento)}${idade !== null ? ` (${idade} anos)` : ''}`,
    },
    membro.estado_civil && {
      icon: null,
      label: 'Estado Civil',
      value: membro.data_casamento
        ? `${membro.estado_civil} · casado(a) em ${formatarData(membro.data_casamento)}`
        : membro.estado_civil,
    },
    membro.data_entrada && !isVisitante && {
      icon: null,
      label: 'Na igreja desde',
      value: formatarData(membro.data_entrada),
    },
    membro.profissao && { icon: null, label: 'Profissão', value: membro.profissao },
    membro.grau_instrucao && { icon: null, label: 'Escolaridade', value: membro.grau_instrucao },
    (membro.naturalidade || membro.uf_naturalidade) && {
      icon: null,
      label: 'Naturalidade',
      value: [membro.naturalidade, membro.uf_naturalidade].filter(Boolean).join(' / '),
    },
    membro.nacionalidade && membro.nacionalidade !== 'Brasileira' && {
      icon: null,
      label: 'Nacionalidade',
      value: membro.nacionalidade,
    },
    membro.telefone_principal && {
      icon: Phone,
      label: 'Telefone',
      value: [membro.telefone_principal, membro.telefone_secundario].filter(Boolean).join(' / '),
      href: `tel:${membro.telefone_principal}`,
    },
    membro.email && {
      icon: Mail,
      label: 'E-mail',
      value: membro.email,
      href: `mailto:${membro.email}`,
    },
    (membro.cidade || membro.logradouro) && {
      icon: MapPin,
      label: 'Endereço',
      value: [
        membro.logradouro, membro.numero, membro.complemento,
        membro.bairro, membro.cidade, membro.estado,
      ].filter(Boolean).join(', '),
    },
    membro.igreja && { icon: null, label: 'Igreja', value: membro.igreja },
    membro.origem_religiosa && {
      icon: null,
      label: 'Origem Religiosa',
      value: membro.origem_religiosa === 'Outra' && membro.origem_religiosa_detalhe
        ? `Outra — ${membro.origem_religiosa_detalhe}`
        : membro.origem_religiosa,
    },
    membro.convidado_por && { icon: null, label: 'Convidado por', value: membro.convidado_por },
  ].filter(Boolean) as {
    icon: React.ElementType | null; label: string; value: string; href?: string
  }[]

  const pendencias = pendenciasCadastro(membro)

  // Documentos pessoais (valores sensíveis — podem ser borrados)
  const docRows: { label: string; value: string; obrigatorio?: boolean }[] = [
    { label: 'CPF', value: formatarCPF(membro.cpf), obrigatorio: !isVisitante },
    {
      label: 'RG',
      value: [
        membro.identidade,
        membro.orgao_expedidor,
        membro.data_expedicao && `exp. ${formatarData(membro.data_expedicao)}`,
      ].filter(Boolean).join(' · '),
    },
    {
      label: 'Título de eleitor',
      value: [
        membro.titulo_eleitor,
        membro.titulo_eleitor_zona && `Zona ${membro.titulo_eleitor_zona}`,
        membro.titulo_eleitor_secao && `Seção ${membro.titulo_eleitor_secao}`,
      ].filter(Boolean).join(' · '),
    },
    { label: 'CNH', value: membro.carteira_motorista || '' },
    { label: 'Reservista', value: membro.reservista || '' },
    { label: 'Certidão', value: membro.cert_nascimento_casamento || '' },
    { label: 'Tipo sanguíneo', value: membro.tipo_sanguineo || '' },
  ].filter(d => d.value || d.obrigatorio)

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="flex flex-col gap-0 p-0 w-[calc(100vw-1.5rem)] sm:w-full sm:max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[88vh] overflow-hidden rounded-lg">
        <DialogHeader className="px-5 sm:px-6 pt-5 sm:pt-6 pb-3 text-left">
          <DialogTitle className="pr-8 leading-snug break-words">{membro.nome}</DialogTitle>
          {membro.conhecido_como && (
            <DialogDescription>Conhecido como: &quot;{membro.conhecido_como}&quot;</DialogDescription>
          )}
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-5 sm:px-6 pb-4 space-y-4">
          {/* Badges */}
          <div className="flex flex-wrap gap-1.5">
            <span className={cn(
              'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold',
              TIPO_BADGE_CLASS[membro.tipo_participante]
            )}>
              {membro.tipo_participante}
            </span>
            {membro.cargo && (
              <Badge style={getCargoStyle(membro.cargo)}>{membro.cargo}</Badge>
            )}
            {membro.funcao_igreja && (
              <Badge variant="outline">{membro.funcao_igreja}</Badge>
            )}
            {membro.sexo && <Badge variant="outline">{membro.sexo}</Badge>}
          </div>

          {/* Info rows */}
          <div className="space-y-1.5">
            {infoRows.map((row, i) => {
              const Icon = row.icon
              if (row.href) {
                return (
                  <a key={i} href={row.href} className="flex items-start gap-2 text-sm hover:text-primary transition-colors">
                    {Icon ? <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" /> : <div className="w-4 shrink-0" />}
                    <div className="min-w-0 break-words">
                      <span className="text-muted-foreground text-xs">{row.label}: </span>
                      <span className="font-medium">{row.value}</span>
                    </div>
                  </a>
                )
              }
              return (
                <div key={i} className="flex items-start gap-2 text-sm">
                  {Icon ? <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" /> : <div className="w-4 shrink-0" />}
                  <div className="min-w-0 break-words">
                    <span className="text-muted-foreground text-xs">{row.label}: </span>
                    <span className="font-medium">{row.value}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pendências de cadastro */}
          {pendencias.length > 0 && (
            <div className="flex items-start gap-2 rounded-md border border-amber-400/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-px" />
              <span className="min-w-0">
                <span className="font-semibold">Falta cadastrar:</span>{' '}
                {pendencias.map(p => PENDENCIA_LABEL[p]).join(', ')}
              </span>
            </div>
          )}

          {/* Documentos pessoais */}
          {docRows.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                  <Contact className="h-3.5 w-3.5" /> Documentos
                </p>
                <button
                  type="button"
                  onClick={() => setOcultarSensiveis(!ocultarSensiveis)}
                  className="flex items-center gap-1 rounded-md px-2 h-7 text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  title={ocultarSensiveis ? 'Mostrar valores' : 'Ocultar valores'}
                  aria-pressed={!ocultarSensiveis}
                >
                  {ocultarSensiveis ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {ocultarSensiveis ? 'Mostrar' : 'Ocultar'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 rounded-lg border bg-muted/20 p-3">
                {docRows.map(d => (
                  <div key={d.label} className="min-w-0">
                    <span className="text-xs text-muted-foreground block">{d.label}</span>
                    {d.value ? (
                      <span
                        className={cn(
                          'text-sm font-medium break-words inline-block transition-[filter] duration-200',
                          ocultarSensiveis && 'blur-[6px] select-none',
                        )}
                        aria-hidden={ocultarSensiveis}
                      >
                        {d.value}
                      </span>
                    ) : (
                      <span className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> Não informado
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Departamentos */}
          {membro.departamentos_info && membro.departamentos_info.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Departamentos</p>
              <div className="flex flex-wrap gap-1.5">
                {membro.departamentos_info.map((d, i) => (
                  <Badge key={i} variant="outline" style={getDeptBadgeStyle(d.dept_id ?? d.dept_nome)}>
                    {d.dept_nome}{d.cargo_departamento ? ` · ${d.cargo_departamento}` : ''}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Familiares */}
          {loadingDetails ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Carregando...
            </div>
          ) : familiares.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Familiares
              </p>
              <div className="space-y-1">
                {familiares.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm min-w-0">
                    <Heart className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1" />
                    <span className="text-muted-foreground text-xs w-[4.75rem] shrink-0 mt-0.5">{f.parentesco}:</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-medium truncate">{f.nome}</span>
                        {f.membro_vinculado_id && (
                          <span title="Cadastrado no sistema" className="shrink-0">
                            <UserCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span className="sr-only">cadastrado</span>
                          </span>
                        )}
                      </div>
                      {f.data_nascimento && (() => {
                        const idadeFam = calcularIdade(f.data_nascimento!)
                        return (
                          <span className="text-xs text-muted-foreground block">
                            {formatarData(f.data_nascimento!)}{idadeFam !== null ? ` (${idadeFam} anos)` : ''}
                          </span>
                        )
                      })()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Histórico Eclesiástico */}
          {historicos.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" /> Histórico Eclesiástico
              </p>
              <div className="space-y-1.5">
                {historicos.map((h, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <div className="w-3.5 shrink-0" />
                    <div>
                      <span className="font-medium">{h.tipo}</span>
                      {h.data && <span className="text-muted-foreground text-xs"> · {formatarData(h.data)}</span>}
                      {h.localidade && <span className="text-muted-foreground text-xs"> · {h.localidade}</span>}
                      {h.observacoes && <p className="text-xs text-muted-foreground mt-0.5">{h.observacoes}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Formação Teológica / Cursos */}
          {formacoes.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" /> Formação Acadêmica / Cursos
              </p>
              <div className="space-y-1.5">
                {formacoes.map((fo, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <div className="w-3.5 shrink-0" />
                    <div>
                      <span className="font-medium">{fo.curso}</span>
                      {fo.instituicao && <span className="text-muted-foreground text-xs"> · {fo.instituicao}</span>}
                      {(fo.ano_inicio || fo.ano_conclusao) && (
                        <span className="text-muted-foreground text-xs"> · {[fo.ano_inicio, fo.ano_conclusao].filter(Boolean).join('–')}</span>
                      )}
                      {fo.situacao && <span className="text-muted-foreground text-xs"> · {fo.situacao}</span>}
                      {fo.observacoes && <p className="text-xs text-muted-foreground mt-0.5">{fo.observacoes}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Histórico de Visitas (só para Visitantes) */}
          {isVisitante && (
            <div className="border rounded-lg p-3 space-y-2.5 bg-muted/20">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Histórico de Visitas
                  {visitas.length > 0 && (
                    <span className="text-primary font-bold">{visitas.length}</span>
                  )}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1"
                  onClick={() => setShowNovaVisita(v => !v)}
                >
                  <Plus className="h-3 w-3" />
                  Registrar Visita
                </Button>
              </div>

              {showNovaVisita && (
                <div className="space-y-2 pt-1 border-t">
                  <div className="flex gap-2 items-end">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs">Data da Visita</Label>
                      <Input
                        type="date"
                        value={dataVisita}
                        onChange={e => setDataVisita(e.target.value)}
                        className="h-8 text-sm"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 shrink-0 text-xs gap-1"
                      onClick={() => setDataVisita(hoje())}
                    >
                      <CalendarDays className="h-3 w-3" />
                      Hoje
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Observação (opcional)</Label>
                    <Input
                      value={obsVisita}
                      onChange={e => setObsVisita(e.target.value)}
                      placeholder="Ex.: Culto de domingo..."
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowNovaVisita(false)}>
                      Cancelar
                    </Button>
                    <Button size="sm" className="h-7 text-xs" onClick={handleRegistrarVisita} disabled={savingVisita}>
                      {savingVisita && <Loader2 className="h-3 w-3 animate-spin" />}
                      Salvar
                    </Button>
                  </div>
                </div>
              )}

              {visitas.length === 0 && !showNovaVisita ? (
                <p className="text-xs text-muted-foreground">Nenhuma visita registrada.</p>
              ) : (
                <div className="space-y-1">
                  {visitas.map(v => (
                    <div key={v.id} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/60 flex-shrink-0" />
                        {new Date(v.data_visita + 'T12:00:00').toLocaleDateString('pt-BR')}
                      </span>
                      {v.observacoes && (
                        <span className="text-muted-foreground truncate max-w-[60%] text-right">
                          {v.observacoes}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Perfil espiritual */}
          {(membro.dons_talentos || membro.dons_desejados || membro.observacao_religiosa) && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Perfil Espiritual</p>
              {membro.dons_talentos && (
                <div className="flex flex-wrap gap-1.5">
                  {membro.dons_talentos.split(',').map(d => d.trim()).filter(Boolean).map((d, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">{d}</Badge>
                  ))}
                </div>
              )}
              {membro.dons_desejados && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium">Gostaria de ter: </span>
                  {membro.dons_desejados}
                </p>
              )}
              {membro.observacao_religiosa && (
                <p className="text-sm text-muted-foreground leading-relaxed">{membro.observacao_religiosa}</p>
              )}
            </div>
          )}

          {/* Informações complementares */}
          {membro.informacoes_complementares && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Observações</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {membro.informacoes_complementares}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2 sm:space-x-0 border-t px-5 sm:px-6 py-3 bg-background">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Fechar
          </Button>
          {onEdit && (
            <Button className="w-full sm:w-auto" onClick={() => { onClose(); onEdit(membro.id) }}>
              <Pencil className="h-4 w-4" />
              {isVisitante ? 'Completar Cadastro' : 'Editar Cadastro'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
