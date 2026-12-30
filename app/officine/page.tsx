'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

const JOURS = [
  { key: 'lun', label: 'Lundi', dayOfWeek: 1 },
  { key: 'mar', label: 'Mardi', dayOfWeek: 2 },
  { key: 'mer', label: 'Mercredi', dayOfWeek: 3 },
  { key: 'jeu', label: 'Jeudi', dayOfWeek: 4 },
  { key: 'ven', label: 'Vendredi', dayOfWeek: 5 },
  { key: 'sam', label: 'Samedi', dayOfWeek: 6 },
  { key: 'dim', label: 'Dimanche', dayOfWeek: 7 },
]

type StatutUI = 'OUVERTE' | 'GARDE' | 'FERMEE_TEMPORAIREMENT' | 'FERMEE'

const STATUT_DB: Record<StatutUI, string> = {
  OUVERTE: 'OPEN',
  GARDE: 'ON_DUTY',
  FERMEE_TEMPORAIREMENT: 'TEMPORARILY_CLOSED',
  FERMEE: 'CLOSED',
}

const STATUT_LABEL: Record<StatutUI, string> = {
  OUVERTE: 'Ouverte',
  GARDE: 'De garde',
  FERMEE_TEMPORAIREMENT: 'Fermée temporairement',
  FERMEE: 'Fermée',
}

const STATUTS: Record<StatutUI, { label: string; color: string; bg: string; border: string }> = {
  OUVERTE: { label: 'Ouverte', color: 'text-forest-green', bg: 'bg-forest-green/20', border: 'border-forest-green' },
  GARDE: { label: 'De garde', color: 'text-electric-violet', bg: 'bg-electric-violet/20', border: 'border-electric-violet' },
  FERMEE_TEMPORAIREMENT: { label: 'Fermée temporairement', color: 'text-foreground', bg: 'bg-sand-beige', border: 'border-border' },
  FERMEE: { label: 'Fermée', color: 'text-foreground', bg: 'bg-foreground/10', border: 'border-foreground' },
}

type PharmacyHour = {
  dayOfWeek: number
  openTime: string | null
  closeTime: string | null
  isClosed: boolean
}

type PharmacyException = {
  title: string
  startDate: string | null
  endDate: string | null
  isClosed: boolean
}

function dbStatutToUI(status: string | null | undefined): StatutUI {
  switch (status) {
    case 'OPEN': return 'OUVERTE'
    case 'ON_DUTY': return 'GARDE'
    case 'TEMPORARILY_CLOSED': return 'FERMEE_TEMPORAIREMENT'
    case 'CLOSED': return 'FERMEE'
    default: return 'OUVERTE'
  }
}

function toDateTimeLocal(value: string | null | undefined): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function OfficinePage() {
  const [loading, setLoading] = useState(true)
  const [statut, setStatut] = useState<StatutUI>('OUVERTE')
  const [reouverture, setReouverture] = useState<string>('')
  const [messagePatient, setMessagePatient] = useState<string>('')
  const [gardeActive, setGardeActive] = useState(false)
  const [gardeDebut, setGardeDebut] = useState<string>('')
  const [gardeFin, setGardeFin] = useState<string>('')
  const [heures, setHeures] = useState<PharmacyHour[]>(
    JOURS.map(() => ({ dayOfWeek: 0, openTime: null, closeTime: null, isClosed: false }))
  )
  const [exceptions, setExceptions] = useState<PharmacyException[]>([])
  const [derniereMaj, setDerniereMaj] = useState<Date>(new Date())
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'ok' | 'error'>('idle')

  const montrerReouverture =
    statut === 'FERMEE_TEMPORAIREMENT' || statut === 'FERMEE'

  const minutesDepuisMaj = Math.floor(
    (Date.now() - derniereMaj.getTime()) / 60000
  )
  const alerte24h = minutesDepuisMaj >= 24 * 60

  useEffect(() => {
    let mounted = true
    fetch('/api/officine/statut')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data: any) => {
        if (!mounted) return
        setStatut(dbStatutToUI(data?.status))
        setReouverture(toDateTimeLocal(data?.reopeningAt ?? null))
        setMessagePatient(data?.statusMessage ?? '')
        setGardeActive(data?.status === 'ON_DUTY')
        setGardeDebut(toDateTimeLocal(data?.gardeStartAt ?? null))
        setGardeFin(toDateTimeLocal(data?.gardeEndAt ?? null))

        const heuresParJour: Record<number, PharmacyHour> = {}
        ;(data?.pharmacyHours ?? []).forEach((h: PharmacyHour) => {
          heuresParJour[h.dayOfWeek] = h
        })
        setHeures(
          JOURS.map((j) => heuresParJour[j.dayOfWeek] ?? { dayOfWeek: j.dayOfWeek, openTime: null, closeTime: null, isClosed: false })
        )

        setExceptions(data?.pharmacyExceptions ?? [])

        const updatedAt = data?.statusUpdatedAt
        setDerniereMaj(updatedAt ? new Date(updatedAt) : new Date())
        setLoading(false)
      })
      .catch((error) => {
        console.error('Erreur chargement statut officine:', error)
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const confirmerStatut = (s: StatutUI) => {
    setStatut(s)
    setDerniereMaj(new Date())
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveStatus('saving')

    const payload: Record<string, unknown> = {
      status: STATUT_DB[statut],
      statusMessage: messagePatient || null,
      reopeningAt: montrerReouverture && reouverture ? reouverture : null,
      gardeStartAt: gardeActive && gardeDebut ? gardeDebut : null,
      gardeEndAt: gardeActive && gardeFin ? gardeFin : null,
      pharmacyHours: JOURS.map((j, i) => ({
        dayOfWeek: j.dayOfWeek,
        openTime: heures[i]?.openTime ?? null,
        closeTime: heures[i]?.closeTime ?? null,
        isClosed: !!heures[i]?.isClosed,
      })),
    }

    try {
      const res = await fetch('/api/officine/statut', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.status === 401) {
        setSaveStatus('error')
        window.location.href = '/connexion'
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      await res.json()
      setDerniereMaj(new Date())
      setSaveStatus('ok')
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch (error) {
      console.error('Erreur enregistrement statut officine:', error)
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 2000)
    }
  }

  const heureAffichee = (h: PharmacyHour) => {
    if (h.isClosed) return 'Fermé'
    if (!h.openTime || !h.closeTime) return 'Non défini'
    return `${h.openTime} — ${h.closeTime}`
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Chargement de l'officine…</p>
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
          <Link
            href="/connexion"
            className="rounded-full border border-forest-green px-4 py-1.5 text-sm font-medium text-forest-green transition-colors hover:bg-forest-green hover:text-white"
          >
            Se connecter
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 lg:px-8 lg:py-12">
        <div className="max-w-2xl mx-auto">
          {/* En-tête */}
          <div className="mb-8">
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
              Statut de l'officine
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Modifiez le statut en temps réel. Les patients le voient sur la
              carte et la fiche publique.
            </p>
          </div>

          {/* Indicateur de fraîcheur */}
          <div className="mb-6 rounded-xl border p-4 bg-forest-green/10 text-forest-green text-sm border-forest-green/30 flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-forest-green animate-pulse"></span>
            <span>
              Mis à jour il y a {minutesDepuisMaj} min
            </span>
            {alerte24h && (
              <>
                <span className="font-semibold"> — </span>
                <span>Rappel : statut non confirmé depuis 24h</span>
              </>
            )}
          </div>

          {/* Statuts : 4 boutons larges */}
          <section className="mb-8">
            <h2 className="text-lg font-semibold text-foreground mb-4">
              Statut actuel
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(STATUTS).map(([key, style]) => {
                const actif = statut === (key as StatutUI)
                const estGarde = key === 'GARDE'
                return (
                  <button
                    key={key}
                    onClick={() => confirmerStatut(key as StatutUI)}
                    className={`flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 ${
                      actif
                        ? `${style.border} ${style.bg} ${style.color} shadow-sm`
                        : 'border-border/30 bg-sand-beige/30 text-foreground hover:bg-sand-beige/50 transition-colors'
                    }`}
                  >
                    {estGarde && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-electric-violet text-white mb-1">
                        URGENCE
                      </span>
                    )}
                    <span className="text-sm font-semibold">{style.label}</span>
                    {actif && (
                      <span className="w-3 h-3 rounded-full bg-current"></span>
                    )}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Champ réouverture prévue (affiché si fermée temporairement ou fermée) */}
          {montrerReouverture && (
            <section className="mb-8">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-forest-green font-semibold">Réouverture prévue</span>
                <span className="text-xs text-muted-foreground">date et heure</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="date"
                  value={reouverture.split('T')[0]}
                  onChange={(e) => {
                    const date = e.target.value
                    setReouverture(date ? `${date}T${reouverture.split('T')[1] || ''}` : '')
                  }}
                  className="px-3 py-2.5 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Date"
                />
                <input
                  type="time"
                  value={reouverture.split('T')[1] || ''}
                  onChange={(e) => {
                    const date = reouverture.split('T')[0]
                    setReouverture(date ? `${date}T${e.target.value}` : '')
                  }}
                  className="px-3 py-2.5 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Heure"
                  disabled={!reouverture.split('T')[0]}
                />
              </div>
            </section>
          )}

          {/* Message court patient (max 140 caractères) */}
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-semibold text-foreground">Message aux patients</span>
              <span className="text-xs text-muted-foreground">
                (max 140 caractères)
              </span>
            </div>
            <textarea
              value={messagePatient}
              onChange={(e) => setMessagePatient(e.target.value.slice(0, 140))}
              rows={3}
              className="w-full px-3 py-2.5 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Ex. : Fermée pour inventaire, réouverture demain matin à 8h30."
              maxLength={140}
            />
            <div className="mt-1 text-xs text-muted-foreground">
              {messagePatient.length}/140
            </div>
          </section>

          {/* Mode Garde */}
          <section className="mb-8 rounded-2xl border border-border p-5 bg-sand-beige/30">
            <div className="flex items-center gap-2 mb-4">
              <input
                id="mode-garde"
                type="checkbox"
                checked={gardeActive}
                onChange={() => setGardeActive(!gardeActive)}
                className="w-5 h-5 rounded border-input text-forest-green focus:ring-forest-green"
              />
              <label htmlFor="mode-garde" className="font-semibold text-foreground cursor-pointer">
                Mode Garde
              </label>
              <span className="ml-auto text-xs text-muted-foreground">
                affichée en priorité sur la carte patient
              </span>
            </div>
            {gardeActive && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Début de la garde
                  </label>
                  <input
                    type="datetime-local"
                    value={gardeDebut}
                    onChange={(e) => setGardeDebut(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Fin de la garde
                  </label>
                  <input
                    type="datetime-local"
                    value={gardeFin}
                    onChange={(e) => setGardeFin(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Grille hebdomadaire (heures réelles depuis la base) */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-foreground">
                Horaires de la semaine
              </h2>
              <button
                className="text-xs font-medium text-forest-green hover:underline px-2 py-1"
              >
                Gérer les exceptions
              </button>
            </div>
            <div className="space-y-2">
              {JOURS.map((jour, i) => {
                const h = heures[i]
                return (
                  <div
                    key={jour.key}
                    className="flex items-center justify-between px-4 py-3 rounded-xl border border-border/30 bg-background"
                  >
                    <span className="text-sm font-medium text-foreground">{jour.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">
                        {heureAffichee(h)}
                      </span>
                      <button
                        className="text-xs font-medium text-forest-green hover:text-forest-green/90 underline decoration-forest-green/30 hover:decoration-forest-green px-2 py-1 rounded"
                        onClick={() => {
                          const prochaine = [...heures]
                          prochaine[i] = {
                            ...prochaine[i],
                            isClosed: !prochaine[i].isClosed,
                          }
                          setHeures(prochaine)
                        }}
                      >
                        {h.isClosed ? 'Ouvert ce jour' : 'Fermé ce jour'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            {exceptions.length > 0 && (
              <div className="mt-4 rounded-xl border border-border/30 bg-sand-beige/30 p-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Exceptions à venir
                </h3>
                <ul className="text-sm space-y-1">
                  {exceptions.map((exc, i) => (
                    <li key={i} className="text-muted-foreground">
                      {exc.title} ({exc.startDate ?? '—'} → {exc.endDate ?? '—'}){' '}
                      {exc.isClosed ? '(fermé)' : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <form onSubmit={handleSave} className="mt-2">
            <button
              type="submit"
              disabled={saveStatus === 'saving'}
              className={`inline-block w-full sm:w-auto py-3 px-6 rounded-xl border text-sm font-semibold text-center transition-colors ${
                saveStatus === 'saving'
                  ? 'border-forest-green/40 bg-forest-green/20 text-forest-green/50 cursor-not-allowed'
                  : 'border-forest-green text-forest-green hover:bg-forest-green hover:text-white'
              }`}
            >
              {saveStatus === 'saving'
                ? 'Enregistrement…'
                : saveStatus === 'ok'
                ? 'Enregistré ✓'
                : 'Enregistrer le statut'}
            </button>
            {saveStatus === 'error' && (
              <p className="mt-2 text-xs text-red-600">
                Échec de l'enregistrement. Connectez-vous ou réessayez.
              </p>
            )}
          </form>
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
