# Frontend Architecture

## 1. Framework & Build Tools
- React 18+ (Vite)
- Single Page Application (SPA) structure

## 2. UI/UX Design System
- **Styling:** Tailwind CSS + Vanilla CSS (index.css)
- **Aesthetic:** Dark-Glass / Modern SaaS
- **Animations:** Framer Motion (Transitions) + GSAP (Micro-interactions)

## 3. State Management
- **Auth State:** React Context API (`AuthContext`)
- **UI State:** Local `useState`/`useRef` for form handling and generation.
- **Persistence:** LocalStorage for profile caching and generation history.

## 4. Component Strategy
- Atomic design (UI primitives in `src/components/ui`)
- Layout-driven pages in `src/pages`
