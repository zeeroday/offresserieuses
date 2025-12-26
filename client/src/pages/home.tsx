export default function Home() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="text-center max-w-md mx-auto">
        <h1 
          className="text-3xl font-bold text-gray-900 mb-2"
          data-testid="text-title"
        >
          AutoEvalSwiss
        </h1>
        <p 
          className="text-lg text-gray-600 mb-4"
          data-testid="text-subtitle"
        >
          Vehicle valuation & purchase service
        </p>
        <p 
          className="text-sm text-gray-400"
          data-testid="text-operator"
        >
          Operated by TED Automobile (Switzerland)
        </p>
      </div>
    </div>
  );
}
