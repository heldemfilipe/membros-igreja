"use client"

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { useAuth } from '@/contexts/AuthContext'
import { TrocaSenhaObrigatoria } from '@/components/auth/TrocaSenhaObrigatoria'
import { Loader2, HelpCircle } from 'lucide-react'
import { topicoDaRota } from '@/lib/ajuda'

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, precisaTrocarSenha } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const topicoAjuda = topicoDaRota(pathname)

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  // Bloqueia todo o sistema até o usuário definir uma nova senha.
  if (precisaTrocarSenha) return <TrocaSenhaObrigatoria />

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 lg:ml-64 min-w-0">
        <div className="max-w-7xl mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 pt-14 lg:pt-8 pb-20 sm:pb-20 lg:pb-20">
          {children}
        </div>
      </main>

      {/* Ajuda contextual: abre o guia já no assunto da tela atual */}
      {pathname !== '/ajuda' && (
        <Link
          href={topicoAjuda ? `/ajuda#${topicoAjuda}` : '/ajuda'}
          onClick={e => {
            // Considera também a aba aberta (?aba=...), que o pathname não mostra
            const id = topicoDaRota(pathname, window.location.search)
            if (id !== topicoAjuda) {
              e.preventDefault()
              router.push(id ? `/ajuda#${id}` : '/ajuda')
            }
          }}
          title="Ajuda desta tela"
          aria-label="Ajuda desta tela"
          className="fixed bottom-4 right-4 z-30 h-10 w-10 rounded-full border bg-card/90 backdrop-blur shadow-md flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 transition-colors print:hidden"
        >
          <HelpCircle className="h-5 w-5" />
        </Link>
      )}
    </div>
  )
}
