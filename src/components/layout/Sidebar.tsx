"use client"

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Users, Building2, UserCog, Cake, DoorOpen,
  Menu, X, Church, LogOut, Shield, Loader2, Lock, Filter, ChevronRight, Link2,
  CalendarCheck, TrendingUp, HandCoins, HelpCircle,
} from 'lucide-react'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { ThemeToggle } from '@/components/ui/theme-toggle'

type MenuItem = {
  title: string
  icon: typeof LayoutDashboard
  href: string
  permissao: string
  /** Permissões que NÃO valem pela retrocompat "sem perfil = tudo" (ex.: ofertas). */
  estritas?: string[]
}

const menuItems: MenuItem[] = [
  { title: 'Dashboard',       icon: LayoutDashboard, href: '/dashboard',       permissao: 'dashboard' },
  { title: 'Membros',         icon: Users,            href: '/membros',         permissao: 'membros_ver' },
  { title: 'Recepção',        icon: DoorOpen,         href: '/recepcao',        permissao: 'recepcao' },
  { title: 'Pauta da Semana', icon: CalendarCheck,    href: '/pauta',           permissao: 'pauta_ver' },
  { title: 'Crescimento',     icon: TrendingUp,       href: '/crescimento',     permissao: 'crescimento_ver' },
  { title: 'Ofertas',         icon: HandCoins,        href: '/ofertas',         permissao: 'ofertas_lancar',
    estritas: ['ofertas_lancar', 'ofertas_ver', 'ofertas_editar'] },
  { title: 'Aniversariantes', icon: Cake,             href: '/aniversariantes', permissao: 'aniversariantes_ver' },
  { title: 'Departamentos',   icon: Building2,        href: '/departamentos',   permissao: 'departamentos_ver' },
  { title: 'Congregações',    icon: Church,           href: '/congregacoes',    permissao: 'congregacoes_ver' },
]

const adminItems = [
  { title: 'Usuários',          icon: UserCog,       href: '/usuarios' },
  { title: 'Cadastro Público',  icon: Link2,         href: '/formulario-publico' },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const { user, token, isAdmin, loading, logout, temPermissao, permissoes, filtroCongregacao, setFiltroCongregacao } = useAuth()
  const [congregacoesDisponiveis, setCongregacoesDisponiveis] = useState<{ id: number; nome: string }[]>([])

  // Carrega lista de congregações disponíveis para o seletor
  useEffect(() => {
    if (!token) return
    fetch('/api/congregacoes', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then((data: { id: number; nome: string }[]) => setCongregacoesDisponiveis(data || []))
      .catch(() => {})
  }, [token])

  const handleSignOut = async () => {
    setSigningOut(true)
    await logout()
    router.replace('/login')
  }

  const iniciais = user?.nome
    ? user.nome.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
    : '?'

  const perfilNome = user && !isAdmin && user.perfil_id
    ? 'Acesso restrito'
    : null

  const mostraSeletor = congregacoesDisponiveis.length > 1

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-3 left-3 z-50 p-2 rounded-lg bg-primary text-primary-foreground shadow-lg"
        aria-label="Menu"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-full w-64 bg-card border-r border-border flex flex-col",
          "transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <Link
          href="/dashboard"
          className="flex items-center gap-3 px-5 py-5 border-b border-border hover:bg-accent/50 transition-colors shrink-0"
          onClick={() => setIsOpen(false)}
        >
          <div className="bg-primary p-2 rounded-xl shrink-0">
            <Church className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-bold leading-tight">Igreja</h2>
            <p className="text-[11px] text-muted-foreground leading-tight">Sistema de Membros</p>
          </div>
        </Link>

        {/* Seletor de congregação (visível quando há 2+ disponíveis) */}
        {mostraSeletor && !loading && (
          <div className="px-3 pt-3 pb-1 shrink-0">
            <div className="flex items-center gap-1.5 px-2 pb-1">
              <Filter className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Visualizando
              </span>
            </div>
            <select
              value={filtroCongregacao ?? ''}
              onChange={e => {
                const val = e.target.value
                if (!val) {
                  setFiltroCongregacao(null, null)
                } else {
                  const cong = congregacoesDisponiveis.find(c => c.id === parseInt(val))
                  setFiltroCongregacao(parseInt(val), cong?.nome ?? null)
                }
              }}
              className={cn(
                "w-full h-9 px-3 rounded-lg border text-sm font-medium transition-colors",
                "focus:outline-none focus:ring-2 focus:ring-ring",
                filtroCongregacao
                  ? "bg-primary/10 border-primary/40 text-primary"
                  : "bg-accent/50 border-border text-foreground"
              )}
            >
              <option value="">Todas as Congregações</option>
              {congregacoesDisponiveis.map(c => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </div>
        )}

        {/* Navegação */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {menuItems
                .filter(item => {
                  if (item.estritas) return isAdmin || item.estritas.some(k => permissoes[k] === true)
                  // Aniversariantes também abriga a aba "Completar datas" (antiga Lista de Aniversários)
                  if (item.href === '/aniversariantes') {
                    return temPermissao(item.permissao) || permissoes.registros_ver === true || permissoes.registros_editar === true
                  }
                  return temPermissao(item.permissao)
                })
                .map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.title}</span>
                    </Link>
                  )
                })}

              {(() => {
                const podeUsuarios = isAdmin || permissoes.usuarios_gerenciar === true
                const podeCadastroPublico = isAdmin || permissoes.cadastro_publico === true
                if (!podeUsuarios && !podeCadastroPublico) return null
                const itensAdmin = adminItems.filter(item => {
                  if (item.href === '/formulario-publico') return podeCadastroPublico
                  return podeUsuarios
                })
                return (
                  <>
                    <div className="pt-4 pb-1 px-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Administração
                      </p>
                    </div>
                    {itensAdmin.map((item) => {
                      const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                      const Icon = item.icon
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                            isActive
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.title}</span>
                        </Link>
                      )
                    })}
                  </>
                )
              })()}
            </>
          )}
        </nav>

        {/* Footer — bloco de conta do usuário */}
        <div className="px-3 py-3 border-t border-border space-y-1 shrink-0">
          {!loading && (
            <Link
              href="/ajuda"
              onClick={() => setIsOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                pathname === '/ajuda'
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span>Ajuda</span>
            </Link>
          )}
          {user && (
            <div className="flex items-center gap-1">
              <Link
                href="/minha-conta"
                onClick={() => setIsOpen(false)}
                title="Minha Conta"
                className={cn(
                  "group flex items-center gap-2.5 flex-1 min-w-0 rounded-lg px-2 py-2 transition-colors",
                  pathname === '/minha-conta'
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent/60"
                )}
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-xs font-bold text-primary">
                  {iniciais}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate leading-tight">{user.nome}</p>
                  <div className="flex items-center gap-1">
                    {isAdmin
                      ? <Shield className="h-3 w-3 text-primary shrink-0" />
                      : perfilNome
                        ? <Lock className="h-3 w-3 text-muted-foreground shrink-0" />
                        : null
                    }
                    <p className="text-[11px] text-muted-foreground truncate">
                      {isAdmin ? 'Administrador' : perfilNome || 'Usuário'}
                    </p>
                  </div>
                </div>
                <ChevronRight className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  pathname === '/minha-conta'
                    ? "text-accent-foreground"
                    : "text-muted-foreground/40 group-hover:text-muted-foreground"
                )} />
              </Link>
              <ThemeToggle />
            </div>
          )}

          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-50"
          >
            {signingOut
              ? <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              : <LogOut className="h-4 w-4 shrink-0" />
            }
            <span>{signingOut ? 'Saindo...' : 'Sair'}</span>
          </button>
        </div>
      </aside>
    </>
  )
}
