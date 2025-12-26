import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background border-b px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <span className="font-semibold text-foreground" data-testid="text-logo">
            AutoEvalSwiss
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/sell?lang=fr">
              <Button size="sm" data-testid="button-header-start">
                Start evaluation
              </Button>
            </Link>
            <Link href="/admin">
              <Button variant="ghost" size="sm" data-testid="button-header-admin">
                Admin
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="text-center max-w-md mx-auto">
          <h1 
            className="text-2xl sm:text-3xl font-bold text-foreground mb-3"
            data-testid="text-title"
          >
            Free vehicle valuation in Switzerland
          </h1>
          <p 
            className="text-base text-muted-foreground mb-6"
            data-testid="text-subtitle"
          >
            Get an indicative buyback offer from TED Automobile within 24 business hours.
          </p>
          <Link href="/sell?lang=fr">
            <Button size="lg" className="w-full sm:w-auto" data-testid="button-cta-start">
              Start evaluation
            </Button>
          </Link>
          <p 
            className="text-xs text-muted-foreground mt-4"
            data-testid="text-trust"
          >
            No obligation · Secure · Switzerland-based
          </p>
        </div>
      </main>

      <footer className="py-4 text-center">
        <p 
          className="text-xs text-muted-foreground"
          data-testid="text-operator"
        >
          Operated by TED Automobile (Switzerland)
        </p>
      </footer>
    </div>
  );
}
