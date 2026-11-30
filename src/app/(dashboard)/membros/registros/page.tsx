"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

// A "Lista de Aniversários" virou a aba "Completar datas" da tela Aniversariantes.
// Mantém o endereço antigo funcionando (favoritos, links salvos).
export default function RegistrosRedirect() {
  const router = useRouter()
  useEffect(() => { router.replace('/aniversariantes?aba=completar') }, [router])
  return (
    <div className="flex justify-center py-24">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  )
}
