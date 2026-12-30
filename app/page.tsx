export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border/30 bg-background/80 backdrop-blur sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3 lg:px-8 lg:py-4">
          <span className="font-bold text-xl tracking-tight text-forest-green">PharmacieOS</span>
          <a
            href="/connexion"
            className="rounded-full border border-forest-green px-4 py-1.5 text-sm font-medium text-forest-green transition-colors hover:bg-forest-green hover:text-white"
          >
            Se connecter
          </a>
        </div>
      </header>

      <main className="flex-1 px-4 py-12 lg:px-8 lg:py-20">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="text-3xl lg:text-5xl font-bold text-foreground leading-tight mb-6">
            La pharmacie béninoise au creux de la main
          </h1>
          <p className="text-lg text-muted-foreground mb-10 lg:mb-12 max-w-lg mx-auto leading-relaxed">
            Catalogue de médicaments, gestion des stocks par lot, commandes avec
            livraison et bouton d'urgence SOS. Conçu pour les officines du Bénin,
            résilient aux coupures de courant et d'internet.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <a
              href="/officine"
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-forest-green text-white rounded-xl px-8 py-4 text-lg font-semibold shadow-lg transition-all hover:bg-forest-green/90 hover:scale-105 active:scale-95"
            >
              Je suis pharmacien ou préparateur
            </a>
            <a
              href="/patient"
              className="w-full sm:w-auto flex items-center justify-center gap-2 border border-electric-violet text-electric-violet rounded-xl px-8 py-4 text-lg font-semibold transition-all hover:bg-electric-violet/10 active:scale-95"
            >
              Je suis patient
            </a>
          </div>
        </div>

        <section className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-6 rounded-xl border border-border/30 bg-sand-beige/40"
            >
              <h3 className="font-semibold mb-2">Module {i}</h3>
              <p className="text-sm text-muted-foreground">
                Fonctionnalité officine / patient / urgence
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-border/30 bg-background py-8 mt-auto">
        <p className="text-center text-xs text-muted-foreground px-4">
          PharmacieOS — SYSCOHADA • XOF • ABMed / SoBAPS • ARCH • MTN MoMo •
          Moov Money • Celtiis Cash
        </p>
      </footer>
    </div>
  );
}
