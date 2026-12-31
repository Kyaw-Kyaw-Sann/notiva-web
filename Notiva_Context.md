# Notiva Development Context

> Handoff guide for an AI assistant working on the Notiva frontend. Read this together with the repository's current `AGENTS.md`, `API_DOCUMENTATION.md`, and `README.md` before making changes. Those files and the live source code take precedence over this snapshot if they disagree.

## 1. Product overview

Notiva is a focused note-taking and AI-assisted productivity web app. It is a portfolio-quality full-stack project, not a full Notion clone. Users can manage rich-text notes, organize them with categories, recover versions, and ask AI for help while keeping control of their content.

This repository is the frontend only. The Spring Boot backend owns authentication, authorization, persistence, email, image storage, and AI-provider calls. PostgreSQL is the backend database. The browser must never call Groq directly or contain provider/database/OAuth secrets.

```text
Browser -> Next.js frontend -> Spring Boot REST API -> PostgreSQL / email / image storage / AI provider
```

## 2. Instructions and source of truth

Before work, inspect the current files and follow this order when details conflict:

1. Current backend contract in `API_DOCUMENTATION.md` and actual backend behavior supplied by the user.
2. The user's explicit request in the current task.
3. Repository `AGENTS.md`.
4. User-provided Notiva screenshots and product references.
5. Existing implementation and conventions.

The user requires the exact phrase **“Build Now”** before project files are changed. Questions and discussion without that phrase must not modify the repository. Replies to the user should be in Myanmar, while code identifiers and technical terms can remain in English.

Keep work scoped to the requested task or phase. Do not invent endpoints or fields, fake backend functionality, or opportunistically implement later phases. Preserve unrelated user changes and inspect `git status` before edits. Do not create commits unless asked.

`CLAUDE.md` was not present at the repository root when this context was written. Recheck if an AI-specific instruction file is added later.

## 3. Current stack and project setup

- Next.js 16 App Router, React 19, strict TypeScript.
- Tailwind CSS 4 and shadcn/Radix-style UI primitives.
- TanStack Query 5 for server state.
- React Hook Form, Zod, and `@hookform/resolvers` for forms.
- Axios for the centralized API client.
- Tiptap for the note editor, including image/list/table extensions.
- Lucide React, `next-themes`, and Sonner.
- npm is the package manager. Do not switch package managers without instruction.
- TypeScript alias: `@/*` maps to `src/*`.

Current npm scripts:

```bash
npm run dev       # local development server
npm run lint      # ESLint
npm run typecheck # Next route type generation and tsc
npm run build     # production build
npm run start     # serve the production build
npm run check     # lint + typecheck + build
```

Local services:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- Backend CORS must allow `http://localhost:3000`.

Required local `.env.local` values (copy from `.env.example`):

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

These are public configuration values, not secrets. `.env.local` must stay ignored by Git. Do not add credentials, tokens, database URLs, Groq keys, or other secrets to `NEXT_PUBLIC_*` variables.

## 4. Current frontend structure

The source is feature-oriented. Use existing folders and naming rather than introducing a parallel architecture.

```text
src/
├── app/                 # App Router pages, layouts, metadata, route groups
│   ├── (auth)/          # login, register, recovery, email verification
│   ├── (app)/           # protected workspace, notes, AI, recycle bin
│   ├── admin/           # admin dashboard and users
│   ├── oauth2/callback/ # Google OAuth callback
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── common/          # shared loading, error, empty states
│   ├── landing/         # public landing page sections
│   ├── layout/          # authenticated app shell/sidebar/header
│   └── ui/              # shared UI primitives
├── features/
│   ├── admin/
│   ├── ai/
│   ├── auth/
│   ├── categories/
│   ├── images/
│   ├── notes/
│   ├── profile/
│   └── settings/
├── lib/
│   ├── api/             # one Axios client, request helpers, errors/interceptors
│   ├── constants/       # environment configuration
│   └── utils.ts
└── providers/           # query, theme, root providers
```

Feature folders generally contain `api/`, `components/`, `hooks/`, `schemas/`, `types/`, or `utils/` only when needed. Filenames use kebab-case. Components use PascalCase; hooks use `use...`; API functions use clear verbs such as `getNote` and `updateNote`.

Default to Server Components. Use `"use client"` only for interactive state, forms, TanStack Query, theme controls, dialogs, Tiptap, or similar browser-only behavior. Keep client boundaries narrow.

## 5. Existing route map

Routes currently present in source include:

- `/` — public branding/landing page.
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` — authentication and recovery.
- `/oauth2/callback` — Google OAuth callback.
- `/notes`, `/notes/new`, `/notes/[noteId]` — dashboard and note workspace.
- `/pinned`, `/favorites`, `/trash`, `/ai`, `/protected` — authenticated views/placeholders as currently implemented.
- `/admin`, `/admin/users` — admin dashboard and user list.
- Generated metadata routes include sitemap, robots, and Open Graph image.

Check the current route source before changing navigation or claiming a route's exact behavior. `/protected` remains in the codebase and is part of the authenticated workspace structure; do not remove it without tracing current redirects and links.

## 6. Shared frontend architecture

- `src/lib/api/` owns a single Axios instance and typed request/error handling. Do not create a second HTTP client without a concrete reason.
- The backend uses a success envelope (`success`, `message`, `data`, `timestamp`) and a structured error envelope (`status`, `message`, optional `validationErrors`, etc.). Check `API_DOCUMENTATION.md` for endpoint-level shapes.
- UI code should receive normalized safe errors, never raw Axios errors or stack traces.
- TanStack Query owns server state. Query keys should remain consistent with existing feature patterns; invalidate only related data after mutations.
- React Hook Form + Zod own form validation. Backend validation is authoritative; map `validationErrors` to corresponding fields and show a useful form-level message when needed.
- URL search parameters own shareable dashboard search/filter/sort/page state. Preserve browser back/forward behavior.
- React local state owns temporary UI state. Do not add Redux or Zustand by default.
- `next-themes` owns theme preference.

## 7. Backend and API contract essentials

`API_DOCUMENTATION.md` is the source for exact request/response fields. Do not infer shapes from endpoint names alone. Backend ownership is derived from the authenticated principal; do not send `userId` or `ownerId` for user-owned records.

Common backend response conventions:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {},
  "timestamp": "..."
}
```

Errors can include `success`, `status`, `error`, `message`, `path`, `validationErrors`, and `timestamp`. Show safe `message` values and field errors when appropriate. Never display raw transport errors, provider diagnostics, stack traces, or secrets.

Handle relevant statuses intentionally: 400 validation/request error, 401 unauthenticated, 403 unauthorized, 404 unavailable resource, 409 conflict, 429 AI limit, and 502/503/504 AI upstream failures.

### Authentication and OAuth

- Login and registration use the documented `/api/auth` endpoints; current-user loading uses `GET /api/auth/me`.
- Access token is a short-lived JWT sent only as `Authorization: Bearer <accessToken>` on authenticated requests.
- Refresh token is opaque and used only for refresh/logout; never use it as a Bearer token.
- A successful refresh rotates and returns both tokens. Store both, retry the original request once, and prevent duplicate concurrent refresh calls. A failed refresh clears local session and returns to sign-in.
- Logout clears local auth state even when the backend request fails.
- Google OAuth begins with a browser navigation to `/oauth2/authorization/google`, not an AJAX login call.
- The backend redirects successful OAuth to `/oauth2/callback#access_token=...`. Read the fragment in the browser, remove it from history immediately, call `/api/auth/me`, and establish the user session.
- Current backend limitation: Google OAuth returns no refresh token. Do not try to refresh such a session; expired OAuth sessions become signed out.
- Client route guards improve UX only. Backend authorization is the security boundary.

### Notes and editor

Typical note fields include `id`, `title`, `contentJson`, `plainText`, `backgroundColor`, `category`, `pinned`, `favorite`, `deletedAt`, `createdAt`, and `updatedAt`.

- `contentJson` is a string containing the frontend's Tiptap JSON. Preserve valid existing content and serialize deliberately.
- `plainText` is derived from editor content for search.
- Do not send owner IDs.
- Note deletion first soft-deletes to the recycle bin. Permanent deletion is irreversible and requires clear confirmation.
- Search/filter/sort/pagination are server-side when supported by the API. Backend page numbers begin at zero.
- Supported sort enums: `UPDATED_DESC`, `UPDATED_ASC`, `CREATED_DESC`, `CREATED_ASC`, `TITLE_ASC`, `TITLE_DESC`.
- Supported background colors: `DEFAULT`, `YELLOW`, `GREEN`, `BLUE`, `PINK`, `PURPLE`, `GRAY`.
- Version history supports listing, previewing, and restoring. Refresh the active note and related caches after restore.
- Pin/favorite are reversible actions; use the existing mutation/cache patterns.

### Categories

Category CRUD is supported. Deleting a category does not delete its notes; the notes become uncategorized. Confirmation copy must say so accurately. Keep category counts and note filters refreshed after mutation.

### Images

- Note image upload: `POST /api/images/notes`, `multipart/form-data`, field name `file`.
- Image delete endpoint accepts a JSON `publicId` request, but do not delete a remote image just because its node is removed from the current editor: old note versions may still reference it.
- Do not manually set multipart boundaries or send JSON content type for upload requests.
- Persist returned `url` and `publicId` (and editor `alt`) in Tiptap content.
- Remote deletion is suitable only for safe orphan uploads that were never inserted/saved or were cancelled before entering note history.

### AI

- All AI calls go through the backend. There is no frontend Groq client or key.
- AI writing actions include generate title, summarize (`SHORT`, `MEDIUM`, `DETAILED`), improve, fix grammar, shorten, expand, professional tone, continue, custom instruction, and suggest category, according to the API contract.
- AI results are previews. Never automatically overwrite editor content; user acceptance is required.
- Chat is separate from note content and never edits notes automatically.
- Note-scoped and all-notes conversations support create/list/open/rename/delete and message history/send.
- Semantic search is user-facing as “Ask your notes”; avoid exposing embedding maintenance/diagnostic endpoints in normal navigation.
- Handle 429/502/503/504 with safe retry-friendly messages. Do not expose provider internals.

### Profile, settings, and admin

- Profile contract supports read/update display name, password change, avatar upload/removal, plan upgrade/downgrade, and self-account deletion. Verify exact endpoint/DTO details in API docs.
- Theme, grid/list, and editor width can be local preferences if no backend setting endpoint exists. Do not imply these sync across devices.
- AI usage shown in settings must come from backend data; do not fabricate reset countdowns.
- Admin endpoints are ADMIN-only. Unauthenticated users receive 401; authenticated USER receives 403. Client checks are UX only.
- Admin dashboard exposes total users, notes, and AI requests. Admin user rows contain only documented metadata. Never expose private note bodies, passwords, tokens, or AI conversation content.

## 8. Product and UI direction

Design direction: professional, minimal, calm productivity UI; desktop-first but usable on mobile; soft purple/indigo accent; light surfaces, low-contrast borders, restrained shadows, rounded controls, generous whitespace, and content focus. Avoid excessive gradients, glass effects, neon, oversized app typography, and needless animation.

The project references were supplied in chat and/or kept under `public/`. Current landing page screenshots are `public/DS1.png` through `public/DS5.png`, with `public/logo3.svg` for branding. Images currently present should be inspected before replacing or referring to older UX/ss assets; filenames can change. Intended usage:

- DS1: notes dashboard/card grid.
- DS2: note editor and note-specific AI chat.
- DS3: settings.
- DS4: AI conversations.
- DS5: mobile navigation.

Important UX preferences established by the user:

- Sidebar stays persistent on desktop, collapsible/hidden on laptop/tablet as appropriate, and drawer-based on mobile. The categories region should scroll independently from fixed navigation/profile controls.
- Notes dashboard should be clean; avoid over-engineered filter/sort controls. Mobile filters and AI tools should conserve screen space.
- Note editor should prioritize the title and writing area. Keep editor toolbar compact on one line where feasible; avoid wasting vertical space on redundant “Workspace / Your note” header chrome.
- AI should appear in a desktop side panel, tablet drawer, or mobile full-screen/sheet interaction so it does not crush the editor.
- Show note counts next to sidebar views where real backend counts are available; never invent counts.
- Admin entry should appear only for an ADMIN user.

Landing, auth, dashboard, and admin should feel like one professional product; avoid generic “AI-generated” visual styling.

## 9. Roadmap and known project status

The approved roadmap in `AGENTS.md` is:

1. Project Foundation
2. Design System
3. API Client Architecture
4. Public Landing Page
5. Core Authentication
6. Refresh Token & Session Reliability
7. Account Recovery & Email Verification
8. Main App Shell
9. Responsive Navigation
10. Notes Dashboard
11. Search, Filter, Sort & Pagination
12. Categories
13. Note CRUD
14. Rich Text Editor
15. Autosave & Editor UX
16. Recycle Bin & Version History
17. Note Images
18. AI Writing Assistant
19. AI Conversations & Semantic Search
20. Profile, Settings & Admin
21. Production Readiness, Testing & Deployment

Phases 1–20 have been implemented over the project history, including Phase 17 (it was deferred temporarily and later built). Phase 20 was split into 20A Profile & Settings and 20B Admin. Phase 21 frontend readiness work has included documentation, environment URL validation, baseline security headers, SEO metadata/robots/sitemap/Open Graph, error pages, and CI. Treat this as a handoff snapshot, not proof of every behavior: inspect source and run current checks. Backend deployment and production end-to-end validation were still pending in the latest project context. Do not claim production deployment or live Google OAuth verification without evidence.

## 10. Production/readiness notes

- Current security headers live in `next.config.ts`; do not add a strict Content Security Policy until actual API, OAuth, avatar/image, and storage hosts are known and tested.
- `.env.example` contains local placeholders. Production values belong in the eventual hosting provider's environment settings, not committed files.
- CI is configured at `.github/workflows/ci.yml`; inspect it before changing checks.
- The public landing page can render without the API, but auth, notes, categories, images, AI, profile, and admin depend on the backend.
- Backend production CORS, OAuth redirect URLs, email URLs, storage URLs, and API origin must be configured consistently before a real deployment.
- Keep screenshots and demo data safe for public portfolio use. Review images for real names, email addresses, private note content, tokens, or other personal information before publishing.
- No test runner is listed among current package dependencies. Do not claim automated feature/E2E verification unless it is added and run. Existing scripts provide lint, typecheck, and build.

## 11. Recommended workflow for the next AI

1. Read `AGENTS.md`, `API_DOCUMENTATION.md`, and `README.md` from the current checkout. Check for any new project instruction file.
2. Read the relevant source and API types before editing; verify backend contracts instead of guessing.
3. Check `git status --short` and preserve unrelated work.
4. Confirm the user asked for a change and said the exact phrase “Build Now”.
5. Implement only the agreed scope, using `@/*`, strict types, small components, and existing query/error patterns.
6. Keep accessibility and responsive behavior in scope for every UI change.
7. After meaningful changes, inspect the diff and run relevant checks (`npm run lint`, `npm run typecheck`, `npm run build`, or `npm run check`). Do not add tests unless requested or the applicable task requires them; if tests already exist, run relevant ones.
8. Report changed files, actual verification results, and remaining backend/browser limitations. Never claim an integration works end-to-end unless it was tested against the running backend/browser.

## 12. Useful local commands

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
npm run check
```

If Next.js/Turbopack panics, first capture the exact error and inspect the current runtime/process and generated cache state. Do not repeatedly delete project data or alter unrelated config without evidence.

## 13. Final guardrails

- Do not expose secrets or user-private data.
- Do not call AI providers directly from the browser.
- Do not use refresh tokens as Bearer tokens.
- Do not trust frontend role guards as authorization.
- Do not delete remote images that may be referenced by old note versions.
- Do not silently fake backend settings, usage, counters, or admin functionality.
- Do not overwrite user edits with AI output or stale autosave responses.
- Keep the project understandable enough for its owner to explain in a portfolio or interview.
