"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

// "Cadastro Público" agora fica no card de cada congregação (botão de link).
// Mantém o endereço antigo funcionando.
export default function FormularioPublicoRedirect() {
  const router = useRouter()
  useEffect(() => { router.replace('/congregacoes') }, [router])
  return (
    <div className="flex justify-center py-24">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  )
}
