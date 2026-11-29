# Northern Ghana Innovation Hackathon 2026 — MIS & Selection Management System

A production-grade Management Information System (MIS) and Selection Management Dashboard built to streamline the entire application lifecycle, candidate evaluation, intelligent deduplication import from Google Forms Excel/CSV, team balancing, and reporting for the **Northern Ghana Innovation Hackathon 2026** (supported by the EU, UNCDF, and UDS).

---

## 🚀 Key Features

### 1. Smart Excel / CSV Import with Intelligent Deduplication
- **Duplicate Detection Engine**: Compares incoming spreadsheets against the active applicant database using a multi-key hierarchy:
  1. Primary Key: Normalized Email (case-insensitive)
  2. Secondary Key: Student ID / Index Number
  3. Tertiary Key: Phone Number (digits only)
  4. Composite Fallback: Timestamp + Applicant Full Name
- **Incremental Import Workflow**:
  - Automatically filters out rows that have already been imported previously.
  - Live pre-import preview showing `[+X New Candidates]`, `[Y Duplicates (Skipped)]`, and `[Z Ineligible/Disqualified]`.
  - Toggle option to update existing records with fresher data while preserving previously assigned evaluator scores.
  - Full audit history log of previous imports.

### 2. Executive MIS Dashboard
- **Top-level KPIs**: Total Applications, Total Participants Represented, Selection Rates, Female Inclusion %.
- **Thematic Challenge Track Allocation**:
  - Climate-Smart Agriculture & Food Systems
  - Digital Finance & Inclusive Markets
  - Circular Economy & Clean Energy
- **Pipeline Stage Funnel**: Tracks candidate progression from Received $\rightarrow$ Screened Eligible $\rightarrow$ Shortlisted $\rightarrow$ Selected Finalists.
- **Institutional Heatmap**: Distribution across UDS (Tamale, Nyankpala, City Campus), TaTU, UTAS Navrongo, SDD-UBIDS Wa, KNUST, UMaT, and other regional institutions.

### 3. Real-Time AI Intelligence & Insights Assistant
- **Live In-App Chat Interface**: Accessible from the top navigation bar and floating launcher on any screen.
- **Grounding on Live Application State**: Instant natural language queries for:
  - Top candidate and team rankings by rubric score.
  - Gender and Social Inclusion (GESI) breakdown (female participation %, female-led teams, rural representation).
  - Logistics and event planning (headcount for Tamale accommodation, travel grant requests by city, dietary requirements, laptop readiness).
  - Thematic track allocations and problem/solution highlights.
  - Candidate matching recommendations for teams needing developers or designers.
  - Audit and anomaly detection (duplicate entries, under-18 flags, incomplete consent).
- **Interactive Dossier Links**: Click any candidate pill in the chat to open their full evaluation profile and rubric.
- **Hybrid Intelligence**: 100% offline-ready local analytical engine + optional Google Gemini 2.5 Flash API mode for advanced generative synthesis and committee donor briefings.

### 4. Applicant & Team Directory
- Comprehensive database of Individual candidates and Multi-member teams.
- **Grouped Team Member Rosters**:
  - One-click accordion to expand and view all grouped members directly under any team row (for both original teams and custom-assembled teams).
  - Shows each member's role (Team Lead 👑 vs Member), gender, institution, programme, and contact details.
  - Distinct `Custom Assembled Team` badge for teams created by the selection committee.
  - Linked badge for individual applicants showing which team they have been assigned to.
  - Fast filter for `Custom Assembled Teams` and 1-click `Expand All Rosters`.
- **Filtering & Search**:
  - Search by Name, Team, Member names, Email, Phone, University, or problem/solution keywords.
  - Filter by Track, Status, Application Type, Gender / Female Leadership, Digital Skill Level, Logistics Needs (Travel, Tamale Accommodation, Disability Support).
- **Fast Status Triage**: One-click status dropdowns (`Eligible`, `Shortlisted`, `Selected / Finalist`, `Waitlisted`, `Rejected`, `Disqualified`).
- **Bulk Operations**: Bulk shortlist or select qualified applicants, or assemble them directly into new teams.

### 5. Selection Room & Evaluation Rubric (0 – 100 Points)
- **Multi-Criteria Scoring Rubric**:
  - Problem Clarity & Local Northern Ghana Relevance (0 – 25 pts)
  - Solution Innovation & Technical Feasibility (0 – 25 pts)
  - Team Capability, Skill Balance & Diversity (0 – 20 pts)
  - Regional Scalability & Impact (0 – 15 pts)
  - Track & UNCDF/EU Thematic Alignment (0 – 15 pts)
- **Cutoff Score Threshold Simulator**: Dynamically adjust passing thresholds (e.g., 70+ pts) and bulk-promote top performers to shortlisted or finalists.
- Committee notes and evaluation audit tracking.

### 6. Team Balancing, Matching Room & Team Assembly Studio
- **Assemble New Teams from Individual Applicants**:
  - Multi-select solo applicants directly from the **Applicant Directory** or **Team Balancing Room**.
  - Configure Team Name (with smart regional suggestions), designate the Team Lead, pick the challenge track, and draft unified solution synergy notes.
  - Live **Gender Balance & Skills Diversity Meter** (monitoring EU/UNCDF diversity criteria and multidisciplinary skills).
  - Automatically calculate blended rubric scores and team synergy bonus.
  - **1-Click "Create Team & Mark Selected Finalists"**: Immediately creates the new team entity, links the member dossiers (`assignedTeamId`), and sets their status to `Selected / Finalist`.
- **Match Individuals to Existing Teams**: Matches high-skill individual applicants (software developers, UI/UX designers, data analysts, or female leaders) with teams that requested additional members.

### 7. Executive Reports & Presentation Suite
- **Print / PDF-Ready Layout** (`window.print()` optimized) for steering committees, donors (EU/UNCDF), and university leadership.
- **Finalist Selection Operations Planning Matrix**:
  - Explicit breakdown between **Selected Teams Count** and **Total Selected Individual Headcount** (crucial for venue capacity, badges, chairs, tables, and meal orders).
  - Accommodations needed in Tamale specifically for selected finalists.
  - Travel grant subsidies required specifically for selected finalists.
  - Finalist catering breakdown (Halal, Vegetarian, Standard).
- **Selected Finalist Teams & Member Rosters (Section 6)**:
  - Official operational roster listing every selected finalist team with all members grouped neatly underneath.
- **1-Click Export to Excel (.xlsx)**:
  - Export filtered applicant list with all score rubrics and details.
  - Export executive summary report including full selected finalists roster sheet with member breakdowns.

---

### 8. Participant Check-in & Event Attendance Tracking
- **Multi-Day Check-in Tracker**:
  - Live status tracking across all hackathon days (Day 1: Arrival & Opening, Day 2: Hacking & Mentorship, Day 3: Pitching & Awards).
  - Real-time search by Participant Name, Team Name, Email, or Phone.
  - Track-by-track and Status-by-status check-in filtering.
  - Instant One-Click Check-in / Undo Check-in buttons with timestamp recording.
  - Per-participant notes (e.g. badge issued, swag bag received, laptop serial number, meal coupon).
- **Summary Operations Cards**:
  - Total Registered Participants vs Checked In Today vs Absent / Pending.
  - Checked-In Percentage progress gauge.
- **Excel Attendance Export**:
  - 1-Click Excel export (`Hackathon_Attendance_Log.xlsx`) with per-day timestamps, badge status, and team assignments for venue logistics and security.

### 9. Multi-Computer Cloud Synchronization & Online Database
- **Live Collaborative Access**: Multiple organizers, registration desks, judges, and committee members can use the system simultaneously from different computers, laptops, or mobile devices over the internet.
- **Real-Time Versioned Sync**:
  - Background delta polling checks for mutations every 12 seconds.
  - Instant optimistic updates on local UI with server synchronization.
  - Automatic reconciliation between client changes and cloud database.
- **Network Resilience & Offline Fallback**:
  - If venue Wi-Fi or internet connection drops, the application automatically falls back to local storage without interrupting operations.
  - Once connectivity is restored, the client reconnects to the cloud and syncs state.
  - Visual Cloud Sync indicator pill in the navigation bar displaying live connection status (`Connected`, `Syncing`, or `Offline Mode`) and manual sync trigger.
- **Atomic Multi-Client Database**:
  - High-performance, concurrent, file-backed JSON database engine (`database.json`) with version tagging and write locking.
  - Pre-seeded with official applicant datasets, evaluation rubrics, teams, and check-in records.

---

## 🛠️ How to Run

### Option A: Full-Stack Multi-Device Server (Recommended)
This runs the production Express backend + React frontend on a single port (`http://localhost:5000`), allowing other devices on the same Wi-Fi or local network to connect via your IP (e.g., `http://192.168.1.50:5000`):

```bash
# 1. Install root, server, and client dependencies
npm run install:all

# 2. Build the client frontend
npm run build

# 3. Start the cloud-ready server
npm start
```
The server will start at `http://localhost:5000`.

### Option B: Local Client Development Mode
For quick frontend UI development with hot module reloading:

```bash
cd client
npm install
npm run dev
```
The Vite development server will be available at `http://localhost:5173`.

---

## ☁️ How to Host in the Cloud (Free & Easy)

### 1. Deploy on Render.com (Recommended — 100% Free & Automatic)
Render automatically detects the included `render.yaml` blueprint:
1. Push your repository to **GitHub** (or fork it).
2. Go to [render.com](https://render.com) and sign in.
3. Click **New +** $\rightarrow$ **Web Service** (or **Blueprint**).
4. Connect your GitHub repository `hackaton mis`.
5. Configure the service settings (or let `render.yaml` set them automatically):
   - **Environment**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Plan**: `Free`
6. Click **Deploy Web Service**.
7. Render will provide a public URL like `https://hackathon-mis-2026.onrender.com` that you and your team can open from any laptop, tablet, or phone anywhere in the world!

### 2. Deploy on Railway.app
1. Go to [railway.app](https://railway.app) and click **New Project** $\rightarrow$ **Deploy from GitHub repo**.
2. Select your repository. Railway automatically reads the included `Dockerfile` or `Procfile`.
3. In the project settings, generate a domain (e.g., `hackathon-mis.up.railway.app`).

### 3. Deploy with Docker
You can build and deploy the application container to any cloud provider (Google Cloud Run, AWS App Runner, DigitalOcean, Fly.io):

```bash
# Build the Docker image
docker build -t hackathon-mis .

# Run the container locally or in production
docker run -p 5000:5000 hackathon-mis
```
Navigate to `http://localhost:5000`.
