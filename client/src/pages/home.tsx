import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import TopBar from "@/components/TopBar";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar variant="public" lang="fr" />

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
