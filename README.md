# SkillForge

SkillForge is a browser-local career mentor for 52 computing roles and 212 skills. Start at **Build my roadmap**, choose a career and a weekly time budget, then follow the prerequisites, practice tasks, assessments, and course suggestions. The résumé studio can be used independently.

## Run locally

Use Node.js 22.13 or newer and npm. From this directory, run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. No environment variables or accounts are required.

```sh
npm test           # Vitest engine and taxonomy checks
npm run lint       # TypeScript ESLint
npm run build      # strict type check, Vite production bundle, offline cache
npm run preview    # serve the production build locally
```

For a production host, serve `dist/` over HTTPS and rewrite application routes to `/index.html`. Serve existing assets, `sw.js`, the manifest, and icons directly. Service workers also work on localhost. The development server intentionally leaves offline caching to production builds.

On Vercel, set **Root Directory** to the directory containing this `package.json` and `vercel.json`. Use `.` if the repository starts here, or `skillforge` if the repository contains the enclosing workspace. The checked-in configuration builds with Vite, serves `dist`, and routes page URLs to the application shell. Fonts and styles ship in the same deployment.

## Architecture

| Area | Implementation |
| --- | --- |
| Application shell | React 18, React Router, lazy page bundles, contextual titles, native modal dialogs, keyboard search, theme and navigation-language settings in `src/app` and `src/components`. |
| Visual system | Local font assets, Tailwind, CSS custom properties, a parametric canvas mesh, SVG charts, GSAP SplitText and ScrollTrigger, and Lenis. Motion respects the reduced-motion preference. |
| Catalog | Typed projections in `src/data/index.ts` combine role and skill JSON with explicit core questions, derived recall questions, and English/Hindi resource links. |
| Learning | `src/engine/learning.ts` resolves aliases with token boundaries, applies inverse-frequency role weights, traverses prerequisites, schedules weekly effort, exports iCalendar events, and selects adaptive quiz questions. |
| Career practice | `src/engine/interviewEngine.ts` creates role- and skill-specific interview prompts and project briefs. `src/engine/mentor.ts` routes supported intents to the same catalog and learning engines. |
| Résumé studio | `resumeParser.ts` extracts sections, contacts, evidence, and dates. `resumeScorer.ts` applies the seven-category rubric. `resumeTools.ts` generates targeted text. `resumeFiles.ts` loads PDF.js, Mammoth, and JSZip when needed. |
| Persistence | Three versioned Zustand stores hold the profile and activity ledger, assessments and spaced reviews, and résumé drafts. Dashboard backup/restore covers all three. Imports validate before writing and offer confirmation before replacement. |
| Offline | `scripts/offline.mjs` hashes the output and emits a same-origin service worker that caches the app shell, local fonts, page bundles, and document readers. |

## Workspace

- **Career atlas, skills, and courses** support domain and level filters, skill aliases, saved resources, watched history, quizzes, flashcards, and ordered learning playlists.
- **Roadmap and dashboard** show milestone status, weekly effort, a calendar download, XP, study-day streaks, proficiency coverage, badges, and a skill-linked focus timer.
- **Résumé builder** keeps named versions on this device. Choose one of five single-column templates and export ATS text, JSON, DOCX, or a selectable-text PDF through the browser print dialog. Use the editor’s Export step for the paper selector and downloads.
- **Résumé analyzer and job match** accept pasted text. The analyzer also reads PDF, DOCX, and TXT locally, supports corrections before scoring, and compares consecutive analyses of the same target.
- **Interview prep, projects, and guides** cover timed practice, self-rating, STAR, DSA checklists, system design, portfolio briefs, README preparation, certifications, and sustainable study habits.
- **Command/Ctrl + K** searches pages, careers, and skills. **Escape** dismisses search and mentor dialogs. Navigation language and theme controls are in the footer and dashboard.

## Extend the taxonomy

1. Add a stable kebab-case ID in `src/data/skills.json`. Provide a name, aliases, domain, explanation, three ordered learning topics, a concrete practice task, prerequisites, and estimated hours. Existing IDs are used in saved profiles and calendar events.
2. Add technical questions to `src/data/questions.json`, keyed by skill ID. Each row contains the question, correct answer, and three distractors. The loader rotates answer positions deterministically. Skills without custom questions receive five recall prompts derived from their learning material.
3. Add known documentation URLs and educator channels in `src/data/index.ts`. The catalog generates topic-specific YouTube searches with `youtubeSearch`. Search entries carry `verified: false` and display a search-link tag. Channel and documentation entries link to their source directly.
4. Add new roles in `src/data/roles.json` with a domain, career levels, descriptions, practice projects, tools, interview topics, annual India/US pay bands, demand index, illustrative trend, and related role IDs. Assign each role skill a weight between 1 and 5 and an explicit required flag.
5. Run the tests and production build. Test the new role from the explorer, onboarding flow, and résumé studio. The catalog checks cover IDs, prerequisites, quiz answers, and resource counts.

## Data and interpretation

The 2025–26 pay bands are broad editorial planning estimates. US and Indian figures describe separate labor markets. The relative demand index and sparklines express editorial scenarios. Skill rankings sum the weights in the selected local role taxonomy. The site has no live job-feed integration. Market context comes from the [US Bureau of Labor Statistics](https://www.bls.gov/ooh/computer-and-information-technology/) and the [Adecco India Salary Guide 2025](https://www.adecco.com/en-in/-/jssmedia/project/adecco/adeccoin/pdf/india_salary_guide2025.pdf).

## Known limitations

- The mentor supports defined intents and the supplied taxonomy. Unrecognized requests return a list of supported tasks. Certifications, salary bands, and links need periodic editorial review.
- Search and channel durations represent recommended study sessions. Individual video lengths, results, and availability vary. External lessons require a connection.
- Scoring uses extracted text and limited document-layout signals. Scanned PDFs require text to be supplied separately. Multi-column documents may require corrections in the parsed-text editor. Scores and simulated improvements are local rubric estimates.
- PDF export uses the system print dialog. Printer settings can affect margins and pagination. Choose A4 or Letter, select Save as PDF, and disable browser headers and footers if shown.
- Data is specific to the browser profile and origin. Private browsing, clearing site data, and storage eviction can remove progress. Keep a dashboard JSON backup to transfer or recover a workspace.
- Hindi covers key navigation labels. Technical curricula, interview material, and résumé feedback are in English. Timed practice and focus timers use elapsed wall time. They do not send device notifications.

