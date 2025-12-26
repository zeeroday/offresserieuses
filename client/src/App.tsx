import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/home";
import Sell from "@/pages/sell";
import Admin from "@/pages/admin";
import NotFound from "@/pages/not-found";

function AdminDetailPlaceholder({ params }: { params: { id: string } }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">Submission Detail</h1>
        <p className="text-muted-foreground">ID: {params.id}</p>
        <p className="text-muted-foreground mt-2">(Detail view coming soon)</p>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/sell" component={Sell} />
      <Route path="/admin/:id" component={AdminDetailPlaceholder} />
      <Route path="/admin" component={Admin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
