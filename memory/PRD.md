# Tinseltown Tycoon — PRD

## Vision
A Box Office Sim-inspired movie studio simulator with deeper franchise mechanics (sequels, prequels, spinoffs, crossovers — including licensed crossovers with rival studios). Inspired by Box Office Sim (Jaco), The Movies (Lionhead), and Hollywood Animal.

## Platform
- Expo (React Native) mobile app, expo-router
- Single-player, AsyncStorage local save (no auth, no cloud)
- Backend currently minimal (FastAPI stub at /api) — game runs fully offline

## Core Loop
1. Create studio (name + logo) → start with 500M cash
2. Hire writer/director/cast → produce a movie (Original IP, Sequel, Prequel, Spinoff, or Crossover)
3. Choose Type, Genre, Plot Arc (Man in a Hole / Icarus / Cinderella / etc.), Rating, Runtime, Marketing budget
4. Simulate weeks → movies finish production, release, generate critic score + box office, decay over weeks
5. Build franchises, expand with sequels/prequels/spinoffs, license rival franchises for crossovers
6. Award seasons (week 50 each year) — top movies win awards
7. Studio star rating tracks total box office career

## Screens
- `/` — Title + Continue/New Game
- `/setup` — Studio name + logo picker
- `/dashboard` — Studio header (cash, BO, awards, releases, stars), General (Week/Year info, Search), Weekly Tasks (Simulate Week / Multiple), Create Movie, Talent, Movies, Franchises, Rivals, News feed
- `/movies` — Movie database with search
- `/movie/[id]` — Movie detail (matches Box Office Sim style: critic, BO, studio pill, plot, type/genre, plot arc, rating/runtime, brand/franchise, crossover list, writer/director/cast cards, Create Sequel button)
- `/create-movie` — Full creation flow with brand pre-fill via params, talent picker modal, crossover franchise picker, cost summary
- `/franchises` — Player's owned franchises
- `/franchise/[id]` — Franchise detail + Sequel/Prequel/Spinoff/Crossover buttons (or License Crossover for rival franchises)
- `/talent` — Talent database with role filter tabs
- `/talent/[id]` — Talent detail + filmography
- `/rivals` — Rival studios + their franchises (tap to license a crossover)

## Simulation Math (high level)
- Critic score = weighted writer/director/cast skill × plot-arc/genre fit × runtime fit + noise
- Opening BO = base × marketing × cast fame × critic curve × franchise multiplier × arc fit
- Franchise multiplier scales with franchise popularity; crossover adds extra per linked franchise
- Weekly decay 42–60% for ~12 weeks
- Franchise popularity grows with critic score (≥80 → +6, ≥65 → +3, else –2)

## Save System
- Single AsyncStorage key `tinseltown_save_v1`
- Auto-saves on every state change (new game, sim week, create movie)
- Reset Save button on home screen

## Future Enhancements (post-v1)
- LLM-generated dynamic plots/reviews/news
- Studio politics (talent loyalty, scandals, contracts)
- Production-stage minigame (script→shoot→post)
- Cloud save + leaderboards
- Theaters & distribution deals

## Smart Business Enhancement
- The licensed-crossover system creates an emergent meta-game: dominate by acquiring rivals' popular franchises into your crossover universe — creates strong replay value + viral shareability ("which studio assembled the biggest crossover?")
