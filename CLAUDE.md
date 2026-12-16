# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Frontend for **Rio AI** (repo dir `cognix/frontend`), an AI knowledge-management and chat app (RAG over uploaded documents). It is a React 19 + TypeScript + Vite 8 SPA with Tailwind CSS v4 and shadcn/ui on top of `@base-ui/react`, using React Router v8. The FastAPI backend is in the sibling `../backend` directory.

## Commands

```bash
npm run dev       # Vite dev server on http://localhost:5173 (needs the backend on :8000)
npm run build     # tsc -b type-check, then vite build to dist/
npm run lint      # eslint .
npm run preview   # serve the production build
npx shadcn@latest add <component>   # generates into src/components/ui/
```

There is no test runner or test suite. To verify a change, run `npm run build` (strict TS: `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) and `npm run lint`.

## Environment and API base URL

- `VITE_API_URL` defaults to `http://localhost:8000/api/v1`.
- `VITE_CHAT_STREAMING` defaults to `true`. Set it to `false` to receive complete chat replies as JSON.
- **Dev proxy:** in `vite.config.ts`, when running `vite serve`, an absolute `VITE_API_URL` is rewritten to just its path (`/api/v1`), and the dev server proxies that path to the backend origin. In dev, browser requests therefore go same-origin, which avoids CORS. This does not happen in builds or `preview`.
- Production: the `Dockerfile` builds with `VITE_API_URL=/api/v1` and serves `dist/` through nginx. It expects an `nginx.conf` that is not in this directory. `vercel.json` rewrites every route to `index.html` for SPA routing.
- The `@/` alias maps to `src/`. Most existing code uses relative imports. shadcn components use `@/`.

## Architecture

### API layer (`src/api/`)
- `client.ts` is the single fetch wrapper. Its header comment says to never call raw `fetch()` from components. Use `apiGet`/`apiPost`/`apiPatch`/`apiDelete`/`apiUpload` (FormData), plus typed helpers for auth, team members and invitations.
  - JWT access and refresh tokens are kept in `localStorage` (`access_token`, `refresh_token`). On a 401 it calls `refreshTokens()` once, sharing a single in-flight refresh promise, and retries. If that still fails, it clears the tokens and does `window.location.href = '/login'`.
  - Errors are thrown as `ApiError(status, message)`. The message is taken from `error.message`, then the legacy FastAPI `detail`, then `message`. Network failures become `GENERIC_API_ERROR_MESSAGE`.
- `stream.ts` (`streamChat`) uses the authenticated client to read SSE from `/chat/ask`. `ChatContext` uses it for streaming and switches to JSON via `apiPost` when `VITE_CHAT_STREAMING=false`.
- Login is an exception to "use the client": `AuthContext.login` posts `application/x-www-form-urlencoded` (`username`/`password`) directly to `/auth/login`, because the backend uses FastAPI OAuth2.

### Routing and layout
- Routes are defined inline in `src/App.tsx` with `createBrowserRouter`. `src/routes.ts` is empty.
- Under `AppLayout` (sidebar + header + `<Outlet/>`): `/chat/conversations[/:id]`, `/documents`, `/documents/:id`, `/documents/collection(s)/:id`, `/team`. Outside the layout: `/login`, `/register`, `/accept-invite?token=…`.
- There is no route guard. Being unauthenticated is handled by the 401 redirect in `client.ts`.

### State
- `ThemeProvider` wraps the whole app. `index.html` has an anti-FOUC inline theme script.
- `ChatProvider` (`context/ChatContext.tsx`) is mounted **inside `ChatPage`**, not globally. It reads `:id` from the URL, loads `/chat/conversations/:id`, and navigates to the new conversation after the first question.
- `AuthProvider`/`useAuth` exist but are **not mounted** anywhere. The sidebar and header get the current user from `/auth/me` and cache it in `localStorage.current_user`. Clear that key whenever the user changes, as `clearTokens` and `AcceptInvitePage` do.
- Data fetching uses plain hooks, not a query library. `hooks/use-api-get.ts` (`useApiGet(endpoint | null, refreshVersion)`) is the reusable GET hook: pass `null` to skip the request, and bump `refreshVersion` to refetch. `use-document-detail.ts` holds the document-detail fetching and mutations.

### Domain
- Documents belong to collections. Document detail has tabs for preview, chunks, metadata, versions and ingestion jobs (`types/job.types.ts`, `doc-jobs-tab`, `doc-job-picker`).
- Team management (`TeamPage`) is admin-only: the sidebar shows it when `role === "admin"`. It covers members, role updates and invitations. Accepting an invitation returns tokens and logs the user in.
- Shared types are in `src/types/` (`index.ts` for auth, chat and team; plus `document`, `collection` and `job` type files).

### UI conventions
- `src/components/ui/` holds shadcn-generated primitives (style `base-rhea`, base color `mist`, lucide icons). Feature components are in `components/<feature>/` with an `index.ts` barrel.
- Tailwind v4 is configured in CSS: design tokens and theme variables live in `src/index.css`, and there is no `tailwind.config`. Use `cn()` from `src/lib/utils.ts` to merge classes.
- Chat markdown rendering uses `components/ui/markdown.tsx` (react-markdown + remark-gfm + react-syntax-highlighter).
