'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

const ETAPES: { key: string; label: string }[] = [
  { key: 'RECEIVED', label: 'Reçue' },
  { key: 'VALIDATED', label: 'Validée par le pharmacien' },
  { key: 'IN_PREPARATION', label: 'En préparation' },
  { key: 'IN_DELIVERY', label: 'En cours de livraison' },
  { key: 'DELIVERED', label: 'Livrée' },
]

type Order = {
  id: string
  status: string
  paymentStatus: string
  pickupMode: string
  totalXof: number
  deliveryFeeXof: number | null
  estimatedDeliveryAt: string | null
  otpCode: string | null
  createdAt: string
  orderLineItems: Array<{
    product: { commercialName: string; dosage: string | null }
    quantity: number
    unitPriceXof: number
  }>
}

function prixXof(value: number | null): string {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

function etapeIndex(status: string): number {
  const index = ETAPES.findIndex((e) => e.key === status)
  return index >= 0 ? index : 0
}

export default function CommandePage({
  params,
}: {
  params: { orderId: string }
}) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const controller = new AbortController()

    async function charger() {
      try {
        const { orderId } = params
        const res = await fetch(`/api/orders?pharmacyId=demo&orderId=${orderId}`, {
          signal: controller.signal,
        })

        if (!res.ok) {
          if (res.status === 404) throw new Error('Commande introuvable')
          throw new Error(`Erreur chargement commande (${res.status})`)
        }

        const data = await res.json()
        if (!mounted) return
        setOrder(data.order ?? null)
        setLoading(false)
      } catch (err) {
        if (!mounted) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        console.error('Erreur chargement commande:', err)
        setError(err instanceof Error ? err.message : 'Erreur inconnue')
        setLoading(false)
      }
    }

    charger()
    return () => {
      mounted = false
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Chargement de la commande…</p>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6">
        <h2 className="text-lg font-semibold text-foreground mb-2">{error || 'Commande introuvable'}</h2>
        <Link
          href="/"
          className="mt-4 inline-block px-4 py-2 rounded-xl border border-electric-violet text-sm font-medium text-electric-violet transition-colors hover:bg-electric-violet hover:text-white"
        >
          Retour à l'accueil
        </Link>
      </div>
    )
  }

  const currentIndex = etapeIndex(order.status)

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border/30 bg-background/80 backdrop-blur sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3 lg:px-8 lg:py-4">
          <Link href="/" className="font-bold text-xl tracking-tight text-forest-green">
            PharmacieOS
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 lg:px-8 lg:py-12">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Suivi de commande</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Numéro de commande : <span className="font-mono text-sm">{order.id.slice(-8).toUpperCase()}</span>
          </p>

          {/* Timeline des 5 étapes */}
          <div className="relative mb-8">
            <div className="absolute left-3 top-3 bottom-3 w-px bg-border/50 sm:left-[12%]"></div>
            {ETAPES.map((etape, i) => {
              const active = i <= currentIndex
              const completed = i < currentIndex
              return (
                <div key={etape.key} className="flex items-center gap-4 mb-6 last:mb-0 relative z-10">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shadow-sm border-2 transition-all ${completed
                      ? 'bg-forest-green border-forest-green text-white'
                      : active
                        ? 'bg-electric-violet border-electric-violet text-electric-violet'
                        : 'bg-background border-border text-muted-foreground'}`}
                  >
                    {completed ? '✓' : i + 1}
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-sm font-semibold ${active ? 'text-electric-violet' : 'text-foreground'}`}>
                      {etape.label}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {completed
                        ? 'Terminé'
                        : active
                          ? 'Étape actuelle'
                          : 'En attente'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Statuts actuels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div className="rounded-xl border border-border/40 p-4 bg-background">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Statut de la commande</p>
              <p className={`text-sm font-medium ${currentIndex >= 1 ? 'text-forest-green' : 'text-muted-foreground'}`}>
                {ETAPES.find((e) => e.key === order.status)?.label || order.status}
              </p>
            </div>
            <div className="rounded-xl border border-border/40 p-4 bg-background">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Paiement</p>
              <p className={`text-sm font-medium ${order.paymentStatus === 'COMPLETED' ? 'text-forest-green' : 'text-amber-700'}`}>
                {order.paymentStatus === 'PENDING' ? 'En attente' : order.paymentStatus === 'COMPLETED' ? 'Payé' : order.paymentStatus}
              </p>
            </div>
          </div>

          {/* Détails de la commande */}
          <div className="rounded-xl border border-border/40 p-5 bg-background mb-6">
            <h2 className="text-lg font-bold text-foreground mb-4">Détails</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Mode de récupération</span>
                <span className="font-medium">
                  {order.pickupMode === 'CLICK_COLLECT' ? 'Click & Collect (retrait au comptoir)' : 'Livraison à domicile'}
                </span>
              </div>
              {order.otpCode && (
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Code de retrait</span>
                  <span className="font-mono font-bold text-electric-violet">{order.otpCode}</span>
                </div>
              )}
              {order.pickupMode === 'HOME_DELIVERY' && order.estimatedDeliveryAt && (
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Livraison estimée</span>
                  <span className="font-medium">{new Date(order.estimatedDeliveryAt).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              )}
              {order.deliveryFeeXof && order.deliveryFeeXof > 0 && (
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Frais de livraison</span>
                  <span className="font-medium">{prixXof(order.deliveryFeeXof)}</span>
                </div>
              )}
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Date de commande</span>
                <span className="font-medium">{new Date(order.createdAt).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          </div>

          {/* Articles */}
          <div className="rounded-xl border border-border/40 p-5 bg-background">
            <h2 className="text-lg font-bold text-foreground mb-4">Articles ({order.orderLineItems.length})</h2>
            <div className="space-y-3">
              {order.orderLineItems.map((item) => (
                <div key={item.product.commercialName} className="flex justify-between items-start py-2 border-b border-border/50 last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {item.product.commercialName} {item.product.dosage ? ` • ${item.product.dosage}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">Quantité : {item.quantity}</p>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {prixXof(item.quantity * item.unitPriceXof)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border/50 pt-3 mt-2">
                <span className="text-sm font-semibold text-foreground">Total</span>
                <span className="text-sm font-bold text-foreground">{prixXof(order.totalXof)}</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border/30 bg-background py-6 mt-auto">
        <p className="text-center text-xs text-muted-foreground px-4">
          PharmacieOS — Suivi temps réel • XOF • Click & Collect / Livraison
        </p>
      </footer>
    </div>
  )
}
