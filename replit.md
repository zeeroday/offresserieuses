# AutoEvalSwiss

## Product Information
- **Product Name:** AutoEvalSwiss
- **Description:** Vehicle valuation & purchase service
- **Operator:** Operated by TED Automobile (Switzerland)

## Tech Stack
- **Framework:** Vite + React (TypeScript)
- **Routing:** wouter
- **Styling:** Tailwind CSS
- **Hosting:** Replit only (no Vercel)

## MVP Principle
1. **Intake** - Customer submits vehicle information
2. **Admin Review** - Staff evaluates submission
3. **Offer** - Customer receives valuation offer

## Project Structure
```
client/
├── src/
│   ├── pages/          # Page components
│   ├── components/     # Reusable UI components
│   ├── App.tsx         # Main app with routing
│   └── index.css       # Global styles
server/
├── routes.ts           # API endpoints
└── storage.ts          # Data storage
shared/
└── schema.ts           # Shared types
```

## Development
- Run: `npm run dev`
- Frontend binds to port 5000
