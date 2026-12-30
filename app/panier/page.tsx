'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type CartItem = {
  productId: string
  productName: string
  dosage: string | null
  form: string | null
  gtin: string | null
  quantity: number
  unitPriceXof: number
  stockStatus: string
}

const PAYMENT_METHODS: { value: string; label: string }[] = [
  { value: 'CASH', label: 'Espèces' },
  { value: 'MTN_MOMO', label: 'MTN MoMo' },
  { value: 'MOOV_MONEY', label: 'Moov Money' },
  { value: 'CELTIIS_CASH', label: 'Celtiis Cash' },
  { value: 'CARD', label: 'Carte bancaire' },
  { value: 'INSURANCE_THIRD_PARTY', label: 'Assurance privée / ARCH (tiers payant)' },
  { value: 'PAYMENT_ON_DELIVERY', label: 'Paiement à la livraison' },
]

const PICKUP_MODES: { value: string; label: string }[] = [
  { value: 'CLICK_COLLECT', label: 'Click & Collect (retrait comptoir)' },
  { value: 'HOME_DELIVERY', label: 'Livraison à domicile' },
]

function prixXof(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export default function PanierPage() {
  const [pharmacyId, setPharmacyId] = useState<string>('')
  const [pharmacyName, setPharmacyName] = useState<string>('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [pickupMode, setPickupMode] = useState<'CLICK_COLLECT' | 'HOME_DELIVERY'>('CLICK_COLLECT')
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'MTN_MOMO' | 'MOOV_MONEY' | 'CELTIIS_CASH' | 'CARD' | 'INSURANCE_THIRD_PARTY' | 'PAYMENT_ON_DELIVERY'>('CASH')
  const [deliveryAddress, setDeliveryAddress] = useState<string>('')
  const [estimatedFee, setEstimatedFee] = useState<number>(0)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [messageType, setMessageType] = useState<'success' | 'error'>('success')

  useEffect(() => {
    const saved = localStorage.getItem('pharmacieos_cart')
    if (saved) {
      try {
        setCart(JSON.parse(saved))
      } catch { /* ignore */ }
    }
    const savedPharmacy = localStorage.getItem('pharmacieos_pharmacy')
    if (savedPharmacy) {
      try {
        const p = JSON.parse(savedPharmacy)
        setPharmacyId(p.id)
        setPharmacyName(p.name)
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ajouterProduit = (produit: CartItem) => {
    setCart((prev) => {
      const exists = prev.find((item) => item.productId === produit.productId)
      const next = exists
        ? prev.map((item) =>
            item.productId === produit.productId
              ? { ...item, quantity: item.quantity + produit.quantity }
              : item
          )
        : [...prev, produit]
      localStorage.setItem('pharmacieos_cart', JSON.stringify(next))
      return next
    })
    setMessage(`Ajouté : ${produit.productName}`)
    setMessageType('success')
    setTimeout(() => setMessage(null), 3000)
  }

  const retirerProduit = (productId: string) => {
    setCart((prev) => {
      const next = prev.filter((item) => item.productId !== productId)
      localStorage.setItem('pharmacieos_cart', JSON.stringify(next))
      return next
    })
  }

  const modifierQuantite = (productId: string, delta: number) => {
    setCart((prev) => {
      const next = prev.map((item) => {
        if (item.productId !== productId) return item
        const q = Math.max(0, item.quantity + delta)
        return { ...item, quantity: q }
      }).filter((item) => item.quantity > 0)
      localStorage.setItem('pharmacieos_cart', JSON.stringify(next))
      return next
    })
  }

  const total = cart.reduce((acc, item) => acc + item.quantity * item.unitPriceXof, 0)
  const totalAvecFrais = total + estimatedFee

  const validerCommande = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pharmacyId) {
      setMessage('Aucune pharmacie sélectionnée')
      setMessageType('error')
      setTimeout(() => setMessage(null), 3000)
      return
    }
    if (cart.length === 0) {
      setMessage('Votre panier est vide')
      setMessageType('error')
      setTimeout(() => setMessage(null), 3000)
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pharmacyId,
          userId: localStorage.getItem('pharmacieos_userId') || 'patient-demo',
          pickupMode,
          paymentMethod,
          deliveryAddress: pickupMode === 'HOME_DELIVERY' ? deliveryAddress : undefined,
          deliveryFeeXof: pickupMode === 'HOME_DELIVERY' ? estimatedFee : undefined,
          otpCode: pickupMode === 'HOME_DELIVERY' ? Math.floor(100000 + Math.random() * 900000).toString() : undefined,
          lineItems: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPriceXof: item.unitPriceXof,
          })),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la validation')
      }

      localStorage.removeItem('pharmacieos_cart')
      setMessage(`Commande enregistrée avec succès (OTP : ${data.orderId.slice(-6)})`)
      setMessageType('success')
      setCart([])
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erreur inconnue')
      setMessageType('error')
    } finally {
      setLoading(false)
      setTimeout(() => setMessage(null), 4000)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Validation de la commande en cours…</p>
      </div>
    )
  }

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
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Panier de commande</h1>
          {pharmacyName && (
            <p className="text-sm text-muted-foreground mb-6">Pharmacie : {pharmacyName}</p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Résumé du panier */}
            <div className="lg:col-span-8">
              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/50 p-12 text-center bg-sand-beige/40">
                  <p className="text-sm text-muted-foreground">Votre panier est vide.</p>
                  <Link
                    href="/catalogue/demo-pharmacy-1"
                    className="mt-4 inline-block px-4 py-2 rounded-xl border border-forest-green text-sm font-medium text-forest-green transition-colors hover:bg-forest-green hover:text-white"
                  >
                    Voir les catalogues
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/40 bg-background hover:bg-sand-beige/60 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-semibold text-foreground truncate">
                            {item.productName}
                          </span>
                          <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${item.stockStatus === 'IN_STOCK' ? 'text-forest-green bg-forest-green/20 border border-forest-green/30' : item.stockStatus === 'LOW_STOCK' ? 'text-amber-700 bg-amber-50 border border-amber-200' : 'text-red-700 bg-red-50 border border-red-200'}`}>
                            {item.stockStatus === 'IN_STOCK' ? 'En stock' : item.stockStatus === 'LOW_STOCK' ? 'Stock faible' : 'Rupture'}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">
                          {item.dci ? `${item.dci}${item.dosage ? ` • ${item.dosage}` : ''}` : ''}
                          {item.form ? ` • ${item.form}` : ''}
                          {item.gtin ? ` • GTIN ${item.gtin}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => modifierQuantite(item.productId, -1)}
                          disabled={item.quantity <= 1}
                          className="w-8 h-8 rounded-xl border border-border/50 flex items-center justify-center text-sm font-bold hover:bg-sand-beige/60 transition-colors"
                          aria-label="Diminuer"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                        <button
                          onClick={() => modifierQuantite(item.productId, 1)}
                          className="w-8 h-8 rounded-xl border border-border/50 flex items-center justify-center text-sm font-bold hover:bg-sand-beige/60 transition-colors"
                          aria-label="Augmenter"
                        >
                          +
                        </button>
                        <button
                          onClick={() => retirerProduit(item.productId)}
                          className="text-xs text-muted-foreground hover:text-electric-violet transition-colors"
                          aria-label="Retirer"
                        >
                          Retirer
                        </button>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-foreground">
                          {prixXof(item.quantity * item.unitPriceXof)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Résumé & validation */}
            <div className="lg:col-span-4">
              <div className="rounded-xl border border-border/40 p-5 bg-background sticky top-24 lg:sticky">
                <h2 className="text-lg font-bold text-foreground mb-4">Récapitulatif</h2>

                <div className="space-y-3 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Sous-total</span>
                    <span className="font-medium">{prixXof(total)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Frais de livraison</span>
                    <span className="font-medium">
                      {pickupMode === 'HOME_DELIVERY' ? prixXof(estimatedFee) : 'Gratuit'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t border-border/50 pt-2">
                    <span className="text-foreground">Total</span>
                    <span className="text-foreground">{prixXof(totalAvecFrais)}</span>
                  </div>
                </div>

                <div className="space-y-3 mb-4">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Mode de récupération
                  </label>
                  <div className="space-y-2">
                    {PICKUP_MODES.map((mode) => (
                      <label key={mode.value} className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-colors ${pickupMode === mode.value ? 'border-electric-violet bg-electric-violet/10 text-electric-violet' : 'border-border/50 bg-background hover:bg-sand-beige/60'}`}>
                        <input
                          type="radio"
                          value={mode.value}
                          checked={pickupMode === mode.value}
                          onChange={(e) => setPickupMode(e.target.value as any)}
                          className="w-4 h-4 text-electric-violet"
                        />
                        <span className="text-sm">{mode.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {pickupMode === 'HOME_DELIVERY' && (
                  <div className="space-y-3 mb-4">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Adresse de livraison
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 15 Rue de la Paix, Cotonou ou point de repère"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-electric-violet text-sm"
                    />
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="text-xs font-bold text-electric-violet">Info</span>
                      <span>Frais estimés : {prixXof(estimatedFee)}</span>
                    </div>
                  </div>
                )}

                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Mode de paiement
                </label>
                <div className="space-y-2">
                  {PAYMENT_METHODS.map((method) => (
                    <label key={method.value} className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-colors ${paymentMethod === method.value ? 'border-electric-violet bg-electric-violet/10 text-electric-violet' : 'border-border/50 bg-background hover:bg-sand-beige/60'}`}>
                      <input
                        type="radio"
                        value={method.value}
                        checked={paymentMethod === method.value}
                        onChange={(e) => setPaymentMethod(e.target.value as any)}
                        className="w-4 h-4 text-electric-violet"
                      />
                      <span className="text-sm">{method.label}</span>
                    </label>
                  ))}
                </div>

                <div className="mt-6">
                  <button
                    onClick={validerCommande}
                    disabled={cart.length === 0}
                    className="w-full py-3 px-4 rounded-xl border border-forest-green text-sm font-bold text-white bg-forest-green transition-colors hover:bg-forest-green/90 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Validation en cours…' : 'Valider la commande'}
                  </button>
                </div>

                <p className="mt-3 text-xs text-muted-foreground text-center">
                  Après validation, votre commande passe en statut « Reçue ». Vous recevrez un code de retrait (Click & Collect) ou un suivi de livraison.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {message && (
        <div className={`fixed bottom-4 right-4 px-4 py-3 rounded-xl border text-sm font-medium shadow-lg z-50 ${messageType === 'success' ? 'bg-forest-green/20 border-forest-green/30 text-forest-green' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {message}
        </div>
      )}
    </div>
  )
}
