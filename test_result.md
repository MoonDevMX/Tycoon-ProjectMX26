#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Moon Cinema Tycoon — Iteration 4 ("Foundation Expansion"). Pre-existing V3 codebase
  upgraded to lift the world's scale and lay the social plumbing that streaming/IP-trade
  later snap into. Scope locked with user as option (a) of the proposed plan.
  Out-of-scope (deferred): streaming services, cinemas/distribution, marketing channels page,
  regional festivals, merchandising, external IP licensing, AI-to-AI trade deals.

frontend:
  - task: "15 studios world (player + 14 rivals)"
    implemented: true
    working: "NA"
    file: "src/game/sim.ts, src/game/data.ts"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "newGame now spawns 14 rivals from RIVAL_NAMES (was 5). STUDIO_LOGOS expanded to 15 distinct entries to give each studio a unique logo. Player picks one logo; rival assignment skips it."

  - task: "Color set fix (gold → yellow) with backward compatible save migration"
    implemented: true
    working: "NA"
    file: "src/game/types.ts, src/game/data.ts, src/game/state.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "ColorTrait yellow replaces gold. STORAGE_KEY bumped to v4; migrate() rewrites legacy 'gold' colorTrait + audience preferredColor → 'yellow' on load. COLOR_HEX keeps a 'gold' alias for safety."

  - task: "~600-talent balanced pool (≥100 per color) with gender + age cohorts + filters"
    implemented: true
    working: "NA"
    file: "src/game/data.ts, src/game/sim.ts, app/talent.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "generateBalancedTalentPool() emits 17 per role × 6 roles × 6 colors ≈ 612 talents balanced across young/mid/veteran age cohorts. genTalent now writes a Gender field. talent.tsx rewritten with a filter strip (role, gender, color, age band, star band, name search) plus sort (skill/fame/salary/age) and a count badge."

  - task: "Yearly pool top-up keeps ≥100 active per color"
    implemented: true
    working: "NA"
    file: "src/game/sim.ts"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "Annual refresh now computes the active deficit per color and tops up to 100, plus injects 1 young + 1 mid per role for fresh-blood feel."

  - task: "Unified studio detail page (player + every rival)"
    implemented: true
    working: "NA"
    file: "app/studio/[id].tsx, app/studio-stats.tsx, app/rivals.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "New /studio/[id] page renders header (logo, name, ★, reputation), career stats, relationship pill+meter (when not the player), allies & rivals lists (when player), franchises owned, and chronology. Old /studio-stats redirects to /studio/[player.id]. Rivals screen now links to studio detail and shows a relationship pill on each card."

  - task: "Pairwise studio relationship system (Friendship/Neutralship/Rivalship)"
    implemented: true
    working: "NA"
    file: "src/game/types.ts, src/game/data.ts, src/game/sim.ts"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "GameState.relationships maps relKey(idA,idB)→score in [-100,100]. Initialized at randInt(-12,12) per pair. Crossover releases nudge releasing studio↔franchise owner: +8 critic≥80, +5 ≥65, +2 ≥50, -3 below. relLabel() returns Friendship/Neutralship/Rivalship + descriptor color."

  - task: "Global Movie Database — search & sort across all studios"
    implemented: true
    working: "NA"
    file: "app/movies.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "Movies screen rewritten. Scope chip (My Studio / All Studios), filters: status, brand, genre, studio (when scope=all). Sort: BO ↓ / Newest / Critic ↓ / Title A-Z. Free-text search matches title, franchise name, writer, director, and any cast member name."

backend:
  - task: "(unchanged) FastAPI + Mongo template — no backend changes this iteration"
    implemented: true
    working: true
    file: "backend/server.py"
    stuck_count: 0
    priority: "low"
    needs_retesting: false
    status_history:
        -working: true
        -agent: "main"
        -comment: "Game state lives entirely client-side in AsyncStorage; backend kept identical to V3."

metadata:
  created_by: "main_agent"
  version: "4.0"
  test_sequence: 1
  run_ui: false

test_plan:
  current_focus:
    - "15 studios world (player + 14 rivals)"
    - "Color set fix (gold → yellow) with backward compatible save migration"
    - "~600-talent balanced pool (≥100 per color) with gender + age cohorts + filters"
    - "Unified studio detail page (player + every rival)"
    - "Pairwise studio relationship system (Friendship/Neutralship/Rivalship)"
    - "Global Movie Database — search & sort across all studios"
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
    -agent: "main"
    -message: |
      Iteration 4 ("Foundation Expansion") landed. World scale lifted from 5→15 studios,
      talent pool from ~120→~600 with proper color/role/gender/age balance, and the
      relationship plumbing (Friendship/Neutralship/Rivalship) is in place and reacting
      to crossover releases. Studio detail is now a single shared page reachable from
      both the player and any rival. Movies became a true global database with rich
      filters, search and sort. Color naming spec-compliant (yellow). All edits are
      backwards-compatible with v3 saves through migrate(). Out-of-scope features
      (streaming, cinemas, festivals, marketing channels, merch, IP licensing,
      AI-to-AI trade) are deferred to subsequent iterations as agreed.
