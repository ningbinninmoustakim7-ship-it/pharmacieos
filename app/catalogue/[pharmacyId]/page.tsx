'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'ESSENTIAL_MEDICINES', label: 'Médicaments essentiels / génériques' },
  { value: 'SPECIALTIES', label: 'Spécialités' },
  { value: 'ANTIMALARIALS', label: 'Antipaludéens' },
  { value: 'ANTIBIOTICS', label: 'Antibiotiques' },
  { value: 'PEDIATRICS', label: 'Pédiatrie' },
  { value: 'PARAPHARMACY', label: 'Parapharmacie & Hygiène' },
  { value: 'MEDICAL_DEVICES', label: 'Dispositifs médicaux' },
  { value: 'OTHER', label: 'Autres' },
]

const STOCK_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'Tous les stocks' },
  { value: 'IN_STOCK', label: 'En stock (vert forest)' },
  { value: 'LOW_STOCK', label: 'Stock faible (orange)' },
  { value: 'OUT_OF_STOCK', label: 'Rupture (rouge)' },
]

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'name_asc', label: 'Nom A → Z' },
  { value: 'price_asc', label: 'Prix croissant' },
  { value: 'price_desc', label: 'Prix décroissant' },
]

type Product = {
  id: string
  commercialName: string
  dci: string | null
  dosage: string | null
  form: string | null
  gtin: string | null
  category: string
  prescriptionRequired: boolean
  indicativePriceXof: number | null
  abmedTraceable: boolean
  sobapsTraceable: boolean
  stockStatus: string
  lastUpdatedAt: string
  stockBatches: Array<{ quantityAvailable: number; status: string }>
}

type Pharmacy = {
  id: string
  name: string
  city: string | null
  status: string
  phone: string | null
}

function prixXof(value: number | null): string {
  if (value === null || value === undefined) return 'Prix sur demande'
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

function badgeStock(status: string): { label: string; color: string; bg: string; border: string } {
  switch (status) {
    case 'IN_STOCK':
      return { label: 'En stock', color: 'text-forest-green', bg: 'bg-forest-green/20', border: 'border-forest-green/30' }
    case 'LOW_STOCK':
      return { label: 'Stock faible', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-600' }
    case 'OUT_OF_STOCK':
      return { label: 'Rupture', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-600' }
    default:
      return { label: 'Non renseigné', color: 'text-muted-foreground', bg: 'bg-muted/50', border: 'border-border' }
  }
}

export default function CataloguePage({
  params,
  searchParams,
}: {
  params: { pharmacyId: string }
  searchParams: { category?: string; stock?: string; prescription?: string; sort?: string }
}) {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const controller = new AbortController()

    async function charger() {
      try {
        const { pharmacyId } = params
        const { category, stock, prescription, sort } = searchParams

        const qs = new URLSearchParams()
        if (category) qs.set('category', category)
        if (stock) qs.set('stock', stock)
        if (prescription) qs.set('prescription', prescription)
        if (sort) qs.set('sort', sort)

        const [resPharmacy, resProducts] = await Promise.all([
          fetch(`/api/pharmacies/${pharmacyId}`, { signal: controller.signal }),
          fetch(`/api/catalogue?pharmacyId=${pharmacyId}&${qs.toString()}`, { signal: controller.signal }),
        ])

        if (!resPharmacy.ok) throw new Error(`Pharmacie introuvable (${resPharmacy.status})`)
        if (!resProducts.ok) throw new Error(`Erreur chargement catalogue (${resProducts.status})`)

        const dataPharmacy = await resPharmacy.json()
        const dataProducts = await resProducts.json()

        if (!mounted) return
        setPharmacy(dataPharmacy)
        setProducts(dataProducts ?? [])
        setLoading(false)
      } catch (err) {
        if (!mounted) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        console.error('Erreur chargement catalogue:', err)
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

  const { category, stock, prescription, sort } = (() => {
    try {
      return JSON.parse(JSON.stringify({})) // placeholder, remplacé ci-dessous
    } catch { return {} }
  })()

  // lecture des params via une seconde lecture synchrone n'étant pas possible dans un client component
  // on les récupère depuis l'URL au rendu
  let categoryFilter = ''
  let stockFilter = ''
  let prescriptionFilter = ''
  let sortFilter = ''
  try {
    const url = new URL(window.location.href)
    categoryFilter = url.searchParams.get('category') ?? ''
    stockFilter = url.searchParams.get('stock') ?? ''
    prescriptionFilter = url.searchParams.get('prescription') ?? ''
    sortFilter = url.searchParams.get('sort') ?? ''
  } catch { /* ignore */ }

  const produitsFiltres = [...products].sort((a, b) => {
    if (sortFilter === 'price_asc') {
      const pa = a.indicativePriceXof ?? Infinity
      const pb = b.indicativePriceXof ?? Infinity
      return pa - pb
    }
    if (sortFilter === 'price_desc') {
      const pa = a.indicativePriceXof ?? -Infinity
      const pb = b.indicativePriceXof ?? -Infinity
      return pb - pa
    }
    if (sortFilter === 'name_desc') return b.commercialName.localeCompare(a.commercialName, 'fr')
    return a.commercialName.localeCompare(b.commercialName, 'fr') // name_asc par défaut
  })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Chargement du catalogue…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6">
        <h2 className="text-lg font-semibold text-foreground mb-2">Catalogue indisponible</h2>
        <p className="text-sm text-muted-foreground mb-4">{error}</p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-xl border border-forest-green text-sm font-medium text-forest-green transition-colors hover:bg-forest-green hover:text-white"
        >
          Retour à l'accueil
        </Link>
      </div>
    )
  }

  if (!pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Pharmacie introuvable.</p>
      </div>
    )
  }

  const enStock = produitsFiltres.filter((p) => p.stockStatus === 'IN_STOCK').length
  const stockFaible = produitsFiltres.filter((p) => p.stockStatus === 'LOW_STOCK').length
  const rupture = produitsFiltres.filter((p) => p.stockStatus === 'OUT_OF_STOCK').length

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border/30 bg-background/80 backdrop-blur sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3 lg:px-8 lg:py-4">
          <Link href="/" className="font-bold text-xl tracking-tight text-forest-green">
            PharmacieOS
          </Link>
          <Link
            href="/connexion"
            className="rounded-full border border-forest-green px-4 py-1.5 text-sm font-medium text-forest-green transition-colors hover:bg-forest-green hover:text-white"
          >
            Se connecter
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 lg:px-8 lg:py-12">
        <div className="max-w-4xl mx-auto">
          {/* En-tête pharmacie */}
          <div className="mb-6 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
                {pharmacy.name}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {pharmacy.city ?? 'Bénin'} • {pharmacy.status === 'ON_DUTY' ? 'De garde' : pharmacy.status === 'OPEN' ? 'Ouverte' : 'Fermée'}
                {pharmacy.phone ? ` • ${pharmacy.phone}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded text-xs font-bold border ${badgeStock(pharmacy.status === 'OPEN' ? 'IN_STOCK' : 'OUT_OF_STOCK').border} ${badgeStock(pharmacy.status === 'OPEN' ? 'IN_STOCK' : 'OUT_OF_STOCK').bg} ${badgeStock(pharmacy.status === 'OPEN' ? 'IN_STOCK' : 'OUT_OF_STOCK').color}`}>
                {pharmacy.status === 'ON_DUTY' ? 'De garde' : pharmacy.status === 'OPEN' ? 'Ouverte' : 'Fermée'}
              </span>
            </div>
          </div>

          {/* Résumé stock */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            <div className="rounded-xl border border-forest-green/30 p-3 bg-forest-green/20 text-forest-green">
              <p className="text-xs font-semibold uppercase tracking-wider text-forest-green mb-1">En stock</p>
              <p className="text-lg font-bold text-forest-green">{enStock}</p>
            </div>
            <div className="rounded-xl border border-amber-600 p-3 bg-amber-50 text-amber-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 mb-1">Stock faible</p>
              <p className="text-lg font-bold text-amber-800">{stockFaible}</p>
            </div>
            <div className="rounded-xl border border-red-600 p-3 bg-red-50 text-red-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-1">Rupture</p>
              <p className="text-lg font-bold text-red-800">{rupture}</p>
            </div>
          </div>

          {/* Filtres et tri */}
          <div className="mb-6 rounded-xl border border-border/40 p-4 bg-background">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="flex flex-wrap gap-3">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-2">
                  Catégorie
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    const url = new URL(window.location.href)
                    url.searchParams.set('category', e.target.value)
                    window.history.pushState({}, '', url)
                    window.location.reload()
                  }}
                  className="px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-electric-violet text-sm"
                >
                  <option value="">Toutes</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <select
                  value={stockFilter}
                  onChange={(e) => {
                    const url = new URL(window.location.href)
                    url.searchParams.set('stock', e.target.value)
                    window.history.pushState({}, '', url)
                    window.location.reload()
                  }}
                  className="px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-electric-violet text-sm"
                >
                  {STOCK_FILTERS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <select
                  value={prescriptionFilter}
                  onChange={(e) => {
                    const url = new URL(window.location.href)
                    url.searchParams.set('prescription', e.target.value)
                    window.history.pushState({}, '', url)
                    window.location.reload()
                  }}
                  className="px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-electric-violet text-sm"
                >
                  <option value="">Toutes ordonnances</option>
                  <option value="true">Avec ordonnance</option>
                  <option value="false">Sans ordonnance</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-2">
                  Trier par
                </label>
                <select
                  value={sortFilter}
                  onChange={(e) => {
                    const url = new URL(window.location.href)
                    url.searchParams.set('sort', e.target.value)
                    window.history.pushState({}, '', url)
                    window.location.reload()
                  }}
                  className="px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-electric-violet text-sm"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Grille de produits */}
          {produitsFiltres.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/50 p-12 text-center bg-sand-beige/40">
              <p className="text-sm text-muted-foreground">
                Aucun produit disponible pour ces filtres.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {produitsFiltres.map((produit) => {
                const statut = badgeStock(produit.stockStatus)
                return (
                  <Link
                    key={produit.id}
                    href={`/produit/${produit.id}`}
                    className="group block rounded-xl border border-border/40 p-4 bg-background hover:border-electric-violet hover:shadow-sm transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className={`text-xs font-bold uppercase tracking-wider ${statut.color}`}>
                        {statut.label}
                      </span>
                      {produit.prescriptionRequired && (
                        <span className="text-xs font-bold uppercase tracking-wider text-electric-violet bg-electric-violet/20 border border-electric-violet/30 px-2 py-0.5 rounded">
                          Ordonnance requise
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-foreground leading-tight mb-1">
                      {produit.commercialName}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      {produit.dci ? `${produit.dci}${produit.dosage ? ` • ${produit.dosage}` : ''}` : ''}
                      {produit.form ? ` • ${produit.form}` : ''}
                    </p>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-lg font-bold text-foreground">{prixXof(produit.indicativePriceXof)}</span>
                      {produit.gtin && (
                        <span className="text-xs text-muted-foreground">GTIN {produit.gtin}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs mb-3">
                      {produit.abmedTraceable && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-forest-green/20 text-forest-green border border-forest-green/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-forest-green"></span>
                          ABMed
                        </span>
                      )}
                      {produit.sobapsTraceable && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-electric-violet/20 text-electric-violet border border-electric-violet/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-electric-violet"></span>
                          SoBAPS
                        </span>
                      )}
                      <span className="text-muted-foreground">
                        MAJ {new Date(produit.lastUpdatedAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <button
                      className={`w-full py-2 px-3 rounded-xl border border-forest-green/40 text-sm font-medium text-forest-green transition-colors hover:bg-forest-green/20 ${produit.stockStatus === 'OUT_OF_STOCK' ? 'opacity-60 cursor-not-allowed' : ''}`}
                      disabled={produit.stockStatus === 'OUT_OF_STOCK'}
                      onClick={(e) => {
                        e.preventDefault()
                        if (produit.stockStatus === 'OUT_OF_STOCK') return
                        window.alert(`Ajout au panier : ${produit.commercialName} (panier à venir dans la prochaine étape du Module 2)`)
                      }}
                    >
                      {produit.stockStatus === 'OUT_OF_STOCK' ? 'Rupture' : 'Ajouter au panier'}
                    </button>
                  </Link>
                )
              })}
            </div>
          )}

          <p className="mt-4 text-xs text-muted-foreground text-center">
            Stock affiché anonymisé côté patient : « En stock », « Stock faible », « Rupture ».
          </p>
        </div>
      </main>

      <footer className="border-t border-border/30 bg-background py-6 mt-auto">
        <p className="text-center text-xs text-muted-foreground px-4">
          PharmacieOS — SYSCOHADA • XOF • ABMed / SoBAPS • ARCH • MTN MoMo • Moov Money • Celtiis Cash
        </p>
      </footer>
    </div>
  )
}
