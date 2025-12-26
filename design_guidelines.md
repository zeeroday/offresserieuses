# AutoEvalSwiss Design Guidelines

## Design Approach
**Swiss Minimalism with Automotive Professionalism** - Drawing from Switzerland's design heritage of precision, clarity, and trustworthiness. Reference: Swiss typography tradition, Porsche Design minimalism, and modern Swiss banking interfaces.

## Core Design Principles
1. **Precision & Trust**: Clean layouts that communicate reliability
2. **Mobile-First Swiss Efficiency**: Information hierarchy optimized for Swiss mobile users
3. **Automotive Context**: Professional yet approachable for vehicle owners

## Typography
- **Primary Font**: System font stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`)
- **Hierarchy**:
  - H1 (Brand): 2.5rem (mobile), 4rem (desktop), font-weight: 700
  - H2 (Sections): 2rem (mobile), 3rem (desktop), font-weight: 600
  - Body: 1rem, font-weight: 400, line-height: 1.6
  - Small/Legal: 0.875rem, font-weight: 400

## Layout System
- **Spacing Units**: Tailwind scale of 4, 8, 12, 16, 24 (p-4, m-8, gap-12, py-16, py-24)
- **Container**: max-w-6xl mx-auto px-4 (mobile), px-8 (desktop)
- **Vertical Rhythm**: py-12 (mobile sections), py-20 (desktop sections)

## Homepage Structure

**Hero Section** (80vh minimum):
- Clean, professional automotive background image (luxury car detail or Swiss landscape with vehicle)
- Centered content with backdrop-blur-md on white/light container
- H1: "AutoEvalSwiss"
- Subtitle: "Vehicle Valuation & Purchase Service"
- Operator line: "Operated by TED Automobile (Switzerland)"
- No CTA buttons yet (foundation phase)

**Trust Indicators Section**:
- Single column on mobile, 3-column grid on desktop (grid-cols-1 md:grid-cols-3)
- Icons (use Heroicons): CheckCircle, ShieldCheck, Clock
- Headlines: "Swiss Precision", "Trusted Process", "Fast Evaluation"
- Brief descriptions under each (2-3 lines)

**Footer**:
- Centered layout
- Company info: TED Automobile
- Location: Switzerland
- Copyright notice
- Clean divider line above (border-t)

## Component Library

**Containers**:
- Section wrapper: w-full with inner max-w-6xl mx-auto
- Content blocks: max-w-prose for text-heavy areas

**Cards** (for trust indicators):
- Border: 1px solid (neutral border)
- Padding: p-6
- Rounded corners: rounded-lg
- Subtle shadow: shadow-sm
- Background: white

## Visual Treatment

**Backgrounds**:
- Primary: White (#FFFFFF)
- Sections: Subtle gray (#F9FAFB) for alternating sections
- No gradients

**Borders & Shadows**:
- Border color: Neutral gray (#E5E7EB)
- Shadow: Minimal, shadow-sm only
- Focus states: Subtle outline for accessibility

## Images

**Hero Image**:
- Full-width, professional automotive photography
- Options: Swiss Alps with luxury car, detailed shot of premium vehicle interior, or clean automotive showroom
- Treatment: Slight overlay (bg-black/20) for text legibility
- Positioning: object-cover, object-center

**Icon Library**: Heroicons (via CDN) for trust indicators and future UI elements

## Accessibility
- Semantic HTML throughout
- ARIA labels for all interactive elements (when added)
- Minimum touch targets: 44x44px
- High contrast ratios maintained
- Focus indicators on all interactive elements

## Animations
None in foundation phase. Future: Subtle fade-ins only (0.3s ease).