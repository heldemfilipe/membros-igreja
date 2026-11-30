"use client"

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { TOPICOS_AJUDA, type AcessoAjuda } from '@/lib/ajuda'
import { cn, normalizar } from '@/lib/utils'
import {
  Compass, LayoutDashboard, Users, UserPlus, DoorOpen, CalendarCheck, TrendingUp, HandCoins,
  Cake, Building2, Church, ClipboardList, Link2, UserCog, KeyRound, HelpCircle, Search,
  ChevronDown, ArrowRight, Lightbulb,
} from 'lucide-react'

const ICONES: Record<string, typeof Compass> = {
  Compass, LayoutDashboard, Users, UserPlus, DoorOpen, CalendarCheck, TrendingUp, HandCoins,
  Cake, Building2, Church, ClipboardList, Link2, UserCog, KeyRound,
}

export default function AjudaPage() {
  const { isAdmin, temPermissao, permissoes } = useAuth()
  const [busca, setBusca] = useState('')
  const [abertos, setAbertos] = useState<Set<string>>(new Set())

  const acesso: AcessoAjuda = { isAdmin, temPermissao, permissoes }

  // Tópicos e passos que este usuário pode usar
  const topicos = useMemo(() => TOPICOS_AJUDA
    .filter(t => t.visivel(acesso))
    .map(t => ({
      ...t,
      passos: t.passos.filter(p => !p.se || p.se(acesso)),
      dicas: (t.dicas ?? []).filter(d => !d.se || d.se(acesso)),
    })),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [isAdmin, temPermissao, permissoes])

  const termo = normalizar(busca.trim())
  const filtrados = termo
    ? topicos.filter(t => normalizar(
        [t.titulo, t.resumo, ...t.passos.map(p => p.texto), ...t.dicas.map(d => d.texto)].join(' '),
      ).includes(termo))
    : topicos

  // Abre o tópico indicado no endereço (#membros) — usado pelo botão "?" das telas
  useEffect(() => {
    const abrirHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (!id) return
      setAbertos(prev => new Set(prev).add(id))
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
    abrirHash()
    window.addEventListener('hashchange', abrirHash)
    return () => window.removeEventListener('hashchange', abrirHash)
  }, [])

  const alternar = (id: string) => setAbertos(prev => {
    const n = new Set(prev)
    if (n.has(id)) n.delete(id); else n.add(id)
    return n
  })

  const todosAbertos = filtrados.length > 0 && filtrados.every(t => abertos.has(t.id))

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <HelpCircle className="h-6 w-6 text-primary" /> Ajuda
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Guia de cada tela do sistema. Aparecem aqui só as telas e ações que o seu acesso permite.
        </p>
      </div>

      {/* Atalhos */}
      <div className="flex flex-wrap gap-1.5">
        {topicos.map(t => (
          <a
            key={t.id}
            href={`#${t.id}`}
            className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            {t.titulo}
          </a>
        ))}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            placeholder="O que você quer fazer? Ex.: cadastrar, CPF, WhatsApp..."
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="w-full h-9 pl-9 pr-4 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground"
          />
        </div>
        <button
          type="button"
          onClick={() => setAbertos(todosAbertos ? new Set() : new Set(filtrados.map(t => t.id)))}
          className="shrink-0 h-9 px-3 rounded-md border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          {todosAbertos ? 'Recolher tudo' : 'Abrir tudo'}
        </button>
      </div>

      {filtrados.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          Nada encontrado para &quot;{busca}&quot;. Tente outra palavra.
        </p>
      ) : (
        <div className="space-y-2">
          {filtrados.map(t => {
            const Icone = ICONES[t.icone] ?? HelpCircle
            const aberto = abertos.has(t.id) || !!termo
            return (
              <section key={t.id} id={t.id} className="scroll-mt-16 lg:scroll-mt-6 rounded-lg border bg-card">
                <button
                  type="button"
                  onClick={() => alternar(t.id)}
                  aria-expanded={aberto}
                  className="w-full flex items-center gap-3 p-3 sm:p-4 text-left hover:bg-accent/40 transition-colors rounded-lg"
                >
                  <div className="shrink-0 h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <Icone className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-semibold text-sm sm:text-base leading-tight">{t.titulo}</h2>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{t.resumo}</p>
                  </div>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', aberto && 'rotate-180')} />
                </button>

                {aberto && (
                  <div className="border-t px-3 sm:px-4 py-3 space-y-3">
                    <ol className="space-y-2">
                      {t.passos.map((p, i) => (
                        <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                          <span className="shrink-0 h-5 w-5 mt-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-bold flex items-center justify-center">
                            {i + 1}
                          </span>
                          <span className="min-w-0">{p.texto}</span>
                        </li>
                      ))}
                    </ol>

                    {t.dicas.length > 0 && (
                      <div className="rounded-md bg-amber-500/10 border border-amber-500/30 px-3 py-2 space-y-1">
                        {t.dicas.map((d, i) => (
                          <p key={i} className="flex gap-2 text-xs sm:text-sm text-amber-900 dark:text-amber-100">
                            <Lightbulb className="h-4 w-4 shrink-0 mt-px text-amber-500" />
                            <span className="min-w-0">{d.texto}</span>
                          </p>
                        ))}
                      </div>
                    )}

                    {t.href && (
                      <Link
                        href={t.href}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                      >
                        Abrir a tela <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground pt-2">
        Não encontrou o que precisava? Fale com o administrador do sistema da sua igreja.
      </p>
    </div>
  )
}
