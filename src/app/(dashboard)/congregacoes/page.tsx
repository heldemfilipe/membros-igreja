"use client"

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/ui/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Loader2, Plus, Pencil, Trash2, Church, Users, ChevronDown, ChevronUp, MapPin, MessageCircle, Clock, X, Cake, Link2, Building2 } from 'lucide-react'
import Link from 'next/link'
import { calcularIdade } from '@/lib/utils'
import { getCargoStyle, DIAS_SEMANA } from '@/lib/constants'
import type { Culto } from '@/types'
import { FaixasModal, type AlvoFaixas } from '@/components/congregacoes/FaixasModal'
import { FormularioPublicoModal, type AlvoFormulario } from '@/components/congregacoes/FormularioPublicoModal'

type Congregacao = {
  id: number
  nome: string
  nome_oficial?: string | null
  slug?: string | null
  cultos?: Culto[]
  cidade?: string
  estado?: string
  observacoes?: string
  total_membros: number
  dirigente_membro_id?: number | null
  dirigente_nome?: string | null
  dirigente_telefone?: string | null
  dirigente_telefone_efetivo?: string | null
  notificar_whatsapp?: boolean
  mensagem_boas_vindas?: string | null
}

type MembroCong = {
  id: number
  nome: string
  cargo?: string
  sexo?: string
  tipo_participante: string
  telefone_principal?: string
  data_nascimento?: string
}

const TIPO_STYLE: Record<string, { card: string; avatar: string }> = {
  Membro:     { card: 'border-l-4 border-l-blue-500',    avatar: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
  Congregado: { card: 'border-l-4 border-l-emerald-500', avatar: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
  Visitante:  { card: 'border-l-4 border-l-amber-500',   avatar: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' },
}

function NovoCulto({ onAdd }: { onAdd: (c: Culto) => void }) {
  const [dia, setDia] = useState(0)
  const [horario, setHorario] = useState('')
  const [nome, setNome] = useState('')

  const add = () => {
    if (!horario || !nome.trim()) return
    onAdd({ nome: nome.trim(), dia_semana: dia, horario })
    setNome(''); setHorario('')
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <select
          value={dia}
          onChange={e => setDia(Number(e.target.value))}
          className="h-9 px-2 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {DIAS_SEMANA.map((d, i) => <option key={i} value={i}>{d}</option>)}
        </select>
        <Input type="time" value={horario} onChange={e => setHorario(e.target.value)} className="h-9" />
      </div>
      <div className="flex gap-2">
        <Input
          value={nome}
          onChange={e => setNome(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
          placeholder="Ex.: Culto de Celebração"
          className="h-9 flex-1 min-w-0"
        />
        <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </Button>
      </div>
    </div>
  )
}

export default function CongregacoesPage() {
  const { token, isAdmin, permissoes, temPermissao } = useAuth()
  const podeFaixas = isAdmin || permissoes.faixas_editar === true
  const [faixasAlvo, setFaixasAlvo] = useState<AlvoFaixas | null>(null)
  // Formulário público (antiga tela "Cadastro Público") — mesma regra da API
  const podeFormulario = temPermissao('cadastro_publico')
  const [formularioAlvo, setFormularioAlvo] = useState<AlvoFormulario | null>(null)
  // Quantos departamentos cada congregação tem (link para a tela Departamentos)
  const podeVerDepartamentos = temPermissao('departamentos_ver')
  const [deptsPorCong, setDeptsPorCong] = useState<Record<number, number>>({})
  const { toast } = useToast()
  const [congregacoes, setCongregacoes] = useState<Congregacao[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [membrosCong, setMembrosCong] = useState<Record<number, MembroCong[]>>({})
  const [loadingMembros, setLoadingMembros] = useState<number | null>(null)

  // Modal CRUD
  const [modal, setModal] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState({
    nome: '', nome_oficial: '', cidade: '', estado: '', observacoes: '',
    dirigente_membro_id: '' as string | number,
    dirigente_telefone: '',
    notificar_whatsapp: true,
    cultos: [] as Culto[],
  })
  const [saving, setSaving] = useState(false)
  // Membros da congregação em edição (para escolher o dirigente)
  const [membrosDoModal, setMembrosDoModal] = useState<MembroCong[]>([])

  const loadCongregacoes = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const res = await fetch('/api/congregacoes', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) setCongregacoes(await res.json())
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { loadCongregacoes() }, [loadCongregacoes])

  useEffect(() => {
    if (!token || !podeVerDepartamentos) return
    fetch('/api/departamentos', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then((depts: { congregacao_id?: number | null }[]) => {
        const cont: Record<number, number> = {}
        for (const d of depts || []) if (d.congregacao_id) cont[d.congregacao_id] = (cont[d.congregacao_id] || 0) + 1
        setDeptsPorCong(cont)
      })
      .catch(() => {})
  }, [token, podeVerDepartamentos])

  const toggleExpand = async (id: number) => {
    if (expandedId === id) { setExpandedId(null); return }
    setExpandedId(id)
    if (membrosCong[id]) return
    setLoadingMembros(id)
    try {
      const res = await fetch(`/api/congregacoes/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setMembrosCong(prev => ({ ...prev, [id]: data }))
      }
    } finally {
      setLoadingMembros(null)
    }
  }

  const openNew = () => {
    setEditingId(null)
    setMembrosDoModal([])
    setForm({
      nome: '', nome_oficial: '', cidade: '', estado: '', observacoes: '',
      dirigente_membro_id: '', dirigente_telefone: '', notificar_whatsapp: true,
      cultos: [],
    })
    setModal(true)
  }

  const openEdit = async (c: Congregacao) => {
    setEditingId(c.id)
    setForm({
      nome: c.nome,
      nome_oficial: c.nome_oficial || '',
      cidade: c.cidade || '',
      estado: c.estado || '',
      observacoes: c.observacoes || '',
      dirigente_membro_id: c.dirigente_membro_id ?? '',
      dirigente_telefone: c.dirigente_telefone || '',
      notificar_whatsapp: c.notificar_whatsapp !== false,
      cultos: c.cultos || [],
    })
    setModal(true)
    // Carrega os membros para o seletor de dirigente
    setMembrosDoModal(membrosCong[c.id] || [])
    if (!membrosCong[c.id]) {
      try {
        const res = await fetch(`/api/congregacoes/${c.id}`, { headers: { Authorization: `Bearer ${token}` } })
        if (res.ok) {
          const data = await res.json()
          setMembrosDoModal(data)
          setMembrosCong(prev => ({ ...prev, [c.id]: data }))
        }
      } catch { /* ignore */ }
    }
  }

  const save = async () => {
    if (!form.nome.trim()) { toast({ title: 'Nome obrigatório.', variant: 'destructive' }); return }
    setSaving(true)
    try {
      const url = editingId ? `/api/congregacoes/${editingId}` : '/api/congregacoes'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          dirigente_membro_id: form.dirigente_membro_id === '' ? null : Number(form.dirigente_membro_id),
        }),
      })
      const data = await res.json()
      if (!res.ok) { toast({ title: data.error, variant: 'destructive' }); return }
      toast({ title: editingId ? 'Congregação atualizada!' : 'Congregação criada!' })
      setModal(false)
      // Limpa cache de membros se renomeou
      if (editingId) setMembrosCong(prev => { const c = { ...prev }; delete c[editingId]; return c })
      loadCongregacoes()
    } finally { setSaving(false) }
  }

  const deleteCong = async (id: number, nome: string) => {
    if (!confirm(`Excluir a congregação "${nome}"?\nOs membros vinculados perderão essa associação.`)) return
    const res = await fetch(`/api/congregacoes/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    if (!res.ok) { toast({ title: data.error, variant: 'destructive' }) }
    else { toast({ title: 'Congregação excluída.' }); loadCongregacoes() }
  }

  // Paleta de cores para congregações
  const CORES = [
    '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981',
    '#3b82f6', '#ef4444', '#14b8a6', '#f97316', '#84cc16',
  ]
  const getCor = (id: number) => CORES[(id - 1) % CORES.length]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Church className="h-6 w-6" />
            Congregações
          </h1>
          <p className="text-muted-foreground text-sm">
            {congregacoes.length} {congregacoes.length !== 1 ? 'congregações' : 'congregação'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isAdmin && (
            <Button variant="outline" onClick={() => setFaixasAlvo({ id: null, nome: 'padrão geral' })}>
              <Cake className="h-4 w-4" />
              Faixas etárias (padrão)
            </Button>
          )}
          {isAdmin && (
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" />
              Nova Congregação
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : congregacoes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma congregação cadastrada.
            {isAdmin && (
              <p className="text-sm mt-2">
                <button className="text-primary hover:underline" onClick={openNew}>
                  Cadastrar primeira congregação
                </button>
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {congregacoes.map(c => {
            const cor = getCor(c.id)
            return (
              <Card key={c.id} className="overflow-hidden">
                <CardContent className="p-0">
                  {/* Header */}
                  <div
                    className="flex items-center gap-4 p-4 cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => toggleExpand(c.id)}
                  >
                    <div
                      className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: cor + '22', borderLeft: `3px solid ${cor}` }}
                    >
                      <Church className="h-5 w-5" style={{ color: cor }} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold">{c.nome}</p>
                      {(c.cidade || c.estado) && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {[c.cidade, c.estado].filter(Boolean).join(', ')}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users className="h-3 w-3" />
                          {c.total_membros} membro{c.total_membros !== 1 ? 's' : ''}
                        </span>
                        {podeVerDepartamentos && (() => {
                          const n = deptsPorCong[c.id] || 0
                          return (
                            <Link
                              href={`/departamentos?congregacao=${c.id}`}
                              onClick={e => e.stopPropagation()}
                              className="flex items-center gap-1 text-xs text-primary hover:underline"
                              title={`Ver os departamentos de ${c.nome}`}
                            >
                              <Building2 className="h-3 w-3" />
                              {n} departamento{n !== 1 ? 's' : ''}
                            </Link>
                          )
                        })()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {podeFormulario && (
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Formulário público (link de cadastro)"
                          onClick={e => { e.stopPropagation(); setFormularioAlvo({ id: c.id, nome: c.nome, slug: c.slug }) }}>
                          <Link2 className="h-4 w-4" />
                        </Button>
                      )}
                      {podeFaixas && (
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Faixas etárias"
                          onClick={e => { e.stopPropagation(); setFaixasAlvo({ id: c.id, nome: c.nome }) }}>
                          <Cake className="h-4 w-4" />
                        </Button>
                      )}
                      {isAdmin && (
                        <>
                          <Button variant="ghost" size="icon" className="h-8 w-8"
                            onClick={e => { e.stopPropagation(); openEdit(c) }}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={e => { e.stopPropagation(); deleteCong(c.id, c.nome) }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {expandedId === c.id
                        ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        : <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      }
                    </div>
                  </div>

                  {/* Lista de membros */}
                  {expandedId === c.id && (
                    <div className="border-t px-4 pb-4">
                      {loadingMembros === c.id ? (
                        <div className="flex justify-center py-4">
                          <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        </div>
                      ) : (membrosCong[c.id] || []).length === 0 ? (
                        <p className="text-sm text-muted-foreground py-3">Nenhum membro nesta congregação.</p>
                      ) : (
                        <div className="space-y-1.5 pt-3">
                          {(membrosCong[c.id] || []).map(m => {
                            const tipoStyle = TIPO_STYLE[m.tipo_participante] || { card: '', avatar: 'bg-primary/10 text-primary' }
                            const idade = calcularIdade(m.data_nascimento || null)
                            return (
                              <div key={m.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent/30">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold select-none ${tipoStyle.avatar}`}>
                                  {m.nome.slice(0, 2).toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-baseline gap-1.5">
                                    <p className="text-sm font-medium">{m.nome}</p>
                                    {idade !== null && (
                                      <span className="text-xs font-medium" style={{ color: cor }}>· {idade}a</span>
                                    )}
                                  </div>
                                  <div className="flex gap-1 flex-wrap mt-0.5">
                                    {m.cargo && (
                                      <Badge className="text-xs h-4" style={getCargoStyle(m.cargo)}>
                                        {m.cargo}
                                      </Badge>
                                    )}
                                    {m.sexo && (
                                      <Badge variant="outline" className="text-xs h-4">{m.sexo[0]}</Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <FormularioPublicoModal
        alvo={formularioAlvo}
        token={token}
        onClose={() => setFormularioAlvo(null)}
      />

      <FaixasModal
        alvo={faixasAlvo}
        token={token}
        podeEditar={faixasAlvo?.id === null ? isAdmin : podeFaixas}
        onClose={() => setFaixasAlvo(null)}
      />

      {/* Modal CRUD */}
      <Dialog open={modal} onOpenChange={setModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Editar Congregação' : 'Nova Congregação'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome *</Label>
              <Input
                value={form.nome}
                onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                placeholder="Nome da congregação"
              />
            </div>
            <div className="space-y-2">
              <Label>Nome completo (para mensagens)</Label>
              <Input
                value={form.nome_oficial}
                onChange={e => setForm(f => ({ ...f, nome_oficial: e.target.value }))}
                placeholder="Ex.: Assembleia de Deus — Ministério Belém de Rio Claro"
              />
              <p className="text-xs text-muted-foreground">
                Usado no lugar do nome curto ao enviar mensagens de WhatsApp. Se deixar em branco, usa o Nome acima.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Cidade</Label>
                <Input
                  value={form.cidade}
                  onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))}
                  placeholder="Cidade"
                />
              </div>
              <div className="space-y-2">
                <Label>Estado (UF)</Label>
                <Input
                  value={form.estado}
                  onChange={e => setForm(f => ({ ...f, estado: e.target.value.toUpperCase().slice(0, 2) }))}
                  placeholder="SP"
                  maxLength={2}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Observações</Label>
              <Input
                value={form.observacoes}
                onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
                placeholder="Observações (opcional)"
              />
            </div>

            {/* Dirigente + aviso de visitante no WhatsApp */}
            {editingId ? (
              <div className="space-y-3 rounded-lg border p-3 bg-muted/20">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm font-semibold">Aviso de visitante no WhatsApp</span>
                </div>

                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.notificar_whatsapp}
                    onChange={e => setForm(f => ({ ...f, notificar_whatsapp: e.target.checked }))}
                    className="h-4 w-4 mt-0.5 accent-primary"
                  />
                  <span className="text-sm">Mostrar o botão de avisar ao cadastrar um visitante</span>
                </label>
                <p className="text-xs text-muted-foreground">
                  Ao clicar, o WhatsApp abre com a mensagem já pronta e quem cadastrou escolhe o
                  contato ou grupo na hora de enviar — não manda direto pra um número fixo.
                </p>

                <div className="space-y-2">
                  <Label>Dirigente (opcional)</Label>
                  <select
                    value={form.dirigente_membro_id}
                    onChange={e => setForm(f => ({ ...f, dirigente_membro_id: e.target.value }))}
                    className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">— Nenhum —</option>
                    {membrosDoModal.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.nome}{m.telefone_principal ? ` — ${m.telefone_principal}` : ' — (sem telefone)'}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Só aparece como lembrete na mensagem (ex.: &quot;dirigente: Fulano&quot;) — não define pra quem o aviso vai.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Salve a congregação e cadastre os membros; depois edite aqui para definir o dirigente e o aviso no WhatsApp.
              </p>
            )}

            {/* Cultos da semana */}
            {editingId && (
              <div className="space-y-3 rounded-lg border p-3 bg-muted/20">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold">Cultos da semana</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Usados no seletor &quot;Próximo culto&quot; e nos placeholders <code className="text-xs">{'{culto}'}</code> e{' '}
                  <code className="text-xs">{'{horarios}'}</code> das frases prontas.
                </p>

                {form.cultos.length > 0 && (
                  <div className="space-y-1.5">
                    {form.cultos.map((cu, i) => (
                      <div key={i} className="flex items-center gap-2 bg-background border rounded-md px-2.5 py-1.5">
                        <span className="text-sm flex-1 min-w-0 truncate">
                          <strong>{DIAS_SEMANA[cu.dia_semana]}</strong> às {cu.horario} — {cu.nome}
                        </span>
                        <button
                          type="button"
                          onClick={() => setForm(f => ({ ...f, cultos: f.cultos.filter((_, idx) => idx !== i) }))}
                          className="h-7 w-7 shrink-0 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <NovoCulto onAdd={cu => setForm(f => ({ ...f, cultos: [...f.cultos, cu] }))} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModal(false)}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? 'Salvar' : 'Criar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
