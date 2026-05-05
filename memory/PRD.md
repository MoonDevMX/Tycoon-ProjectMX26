# Tinseltown Tycoon — PRD

## Vision
A Box Office Sim-inspired movie studio simulator with deeper franchise mechanics, evolving talent, audience color compatibility, and AI rival studios that produce their own movies. Inspired by Box Office Sim (Jaco), The Movies (Lionhead), and Hollywood Animal.

## Platform
- Expo (React Native) + expo-router
- Single-player, AsyncStorage local save (key `tinseltown_save_v2`)
- Backend stub at /api (unused — game runs fully offline)

## Calendar System
- 48 weeks/year, 12 months × 4 weeks ("Jan W1" display)
- 7 holidays with BO multipliers: Valentines, Easter, Memorial Day, Summer, Halloween, Thanksgiving, Christmas
- Genre-specific holiday bonuses (e.g. Horror gets the Halloween boost)

## Studio Setup
- Choose name, logo (8 options), and starting treasury (500M / 1B / 2B / 5B / 10B with tier tags)

## Movie Creation Flow
- Brand: Original / Sequel / Prequel / Spinoff / Crossover
- Custom movie title + custom franchise name (or auto-generate)
- Type, Genre, Plot Arc (Vonnegut shapes), Rating, Runtime, Marketing budget
- Crew: Writer + Director + 4 Cast (Lead M/F + Support M/F)
- **Deal types per cast member:** Actor-favored (+40% pay, 6% BO) / Middle (1×, 2.5% BO) / Studio-favored (-30% pay, flat)
- Crossover franchise picker (own + license rivals'  franchises with fee = popularity × 0.5M)
- Live compatibility panel: Audience Color Match %, Holiday bonus preview, Fatigue Risk warning

## Color Compatibility System
- 5 colors: red, blue, gold, purple, green
- Each talent has a color trait
- 5 audience demographics: Male/Female 18-35, Male/Female 36-55, Family — each prefers a color + genre set
- Cast color match → +up to 45% opening BO bonus, weighted by demographic share
- Genre also has a natural color affinity (Action=red, Sci-Fi=blue, Comedy=gold, etc.)

## Franchise Mechanics
- Sequel multiplier 1+pop×0.7, Prequel ×0.55, Spinoff ×0.4, Crossover ×0.85
- Crossover stacks +0.35 per linked franchise's popularity
- **Fatigue penalty:** sequels/prequels/spinoffs released within 48 weeks of franchise's last release suffer up to -30% BO + critic hit
- Popularity grows with critic score (≥80 → +6, ≥65 → +3, else –2)

## Talent Lifecycle (Dynamic Evolution)
- Each talent has age, skill, fame, color trait, salary, growth log
- Performance-based growth: Critic ≥85 → fame +4 / skill +1; ≥70 → fame +2; <55 → fame –2
- Salary recalibrates upward with fame; franchise rehires bump asking price
- **Retirement**: between ages 70–80, increasing chance per year. Forced retirement at 80. Replacement (24-32yo) auto-generated.

## AI Rival Studios
- 5 AI studios with their own franchises
- ~16% chance per week to start a new production (sequel-biased if owns franchises)
- Use the same talent pool with deal-aware salaries
- Compete for box office; their releases appear in news feed

## Movie Detail Page
- Critic + total BO neon cards, studio pill
- Modifier badges: +X% Color, +Y% Holiday, -Z% Fatigue
- Full info grid (Plot, Type, Genre, Plot Arc, Rating, Runtime, Brand, Crossover list)
- **Box Office Performance**: Budget, Marketing, Total BO, Profit (with %)
- **Weekly Run** bar chart (W1..W12 with green opening + cyan tail)
- Writer/Director/Cast person cards with color dot, age, skill/fame, films, total BO
- CREATE SEQUEL button (own movies only)

## Save System
- Single AsyncStorage key `tinseltown_save_v2`
- Auto-saves on every state change
- Reset Save button on home screen (clears save)

## Smart Business Enhancement
- Color compatibility creates a unique meta-game: casting decisions become demographic strategy puzzles. Combined with licensed crossovers and franchise fatigue, the game rewards long-term planning over short-term hit-chasing — driving replay value and shareability ("which studio assembled the most demographic-perfect cast for the Christmas Marvel-style crossover?").

## Future v2 Enhancements
- AI-to-AI / AI-to-User trade deals (buy/sell franchises, distribution rights)
- Multi-movie packs and time-based contracts (e.g. 5-year talent deals)
- Detailed AI-generated actor portraits (LLM image gen)
- Audience trend evolution (genre cycles, color shifts)
- Marketing strategy variants (festivals, social campaigns)
