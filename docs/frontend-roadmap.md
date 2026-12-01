# JobTrail frontend roadmap

A step-by-step plan for building the JobTrail frontend yourself, from an empty folder
to a deployed full-stack app.

A finished reference version lives in `frontend/`. **Don't copy from it.** Build each
step first, then open the matching reference file to compare. If you're stuck after a
real try, read only the part you need, close it, and write it again from memory.

Rebuild in a separate folder (for example `web/`) or on a branch, so the reference
stays untouched.

**Time:** about 3 to 4 weeks at 20 hours a week. Each phase ends with something you can
run and see working.

## How each step works

Every step follows the same pattern you used for the backend:

1. **Goal:** what you're building and why.
2. **Build:** what it does, in plain words. No code.
3. **Look up:** the functions and APIs to read about.
4. **Edge cases:** what your code has to handle.
5. **Predict, then check:** write down what you expect before you run it. Then break
   something on purpose and confirm it fails the way you said it would.
6. **Explain:** concepts you should be able to explain in an interview.
7. **Reference:** where it lives in `frontend/`.

---

## Phase 0: The big picture (read before coding)

### What changes when you add a frontend

So far, you used JobTrail through Swagger at `/docs` and pytest. A frontend is
just another client of the same API, like Swagger, but built for people.

There are three programs involved during development:

- **FastAPI** on port 8000, the same API you built.
- **Vite** on port 5173. It serves your React code to the browser, rebuilds on every
  save, and forwards `/api/...` requests to FastAPI.
- **The browser.** It downloads the JavaScript once, and from then on React draws
  every page itself. Clicking a link doesn't load a new HTML page from a server. React
  swaps what's on screen and fetches JSON from the API. This is a **single-page app (SPA)**.

Mental model: FastAPI is the kitchen, the browser is the dining room, and Vite is the
waiter who carries orders between them during development. In production there's no
waiter: the browser talks to the API directly, which is why CORS shows up in Phase 9.

### How React thinks

- A **component** is a function that returns what the screen should look like.
- **Props** are a component's inputs, like function arguments.
- **State** is data that a component remembers between renders. When state changes,
  React calls the component again and updates the screen to match.
- You never change the page directly (no `document.getElementById(...).innerText = ...`).
  You change state, and React redraws.

### JavaScript and TypeScript to brush up on first (1 to 2 days)

You know Python, so most of this will map to something you already know. Make sure
you're comfortable with:

- `const` and `let`, arrow functions, template strings.
- Destructuring objects and arrays, and spread (`...`). These are everywhere in React.
- `array.map`, `filter`, `find`. `map` is how React renders lists.
- Promises, `async`/`await`, `try`/`catch`. This is the same idea as Python's asyncio.
- ES modules: `import` and `export`.
- TypeScript: `interface` and `type`, union types (`'applied' | 'offer'`), optional
  fields (`?`), generics (`Promise<User>`), and `as const`.

Good sources: the MDN JavaScript Guide and the TypeScript Handbook ("Everyday Types").

---

## Phase 1: Scaffold and first screen

### 1.1 Create the project

- **Goal:** get a React + TypeScript app running.
- **Build:** use Vite's `react-ts` template in a new folder. Install dependencies, start
  the dev server, open it in the browser, and change some text in `App.tsx` to see it
  update without a reload (hot module replacement).
- **Look up:** `npm create vite@latest`, what `package.json` scripts are, what
  `node_modules` is (like `.venv`), and what `package-lock.json` is (like `uv.lock`).
- **Edge cases:** WSL needs Node 20.19 or newer. Install it with nvm, not apt, because
  apt's Node is usually too old.
- **Predict, then check:** what happens if you make a TypeScript type error and save?
  Does the page still update? (Vite's dev server skips type checking for speed. Run
  `npx tsc -b` to see the error.)
- **Explain:** what Vite does, and dev server versus production build.
- **Reference:** `frontend/package.json`, `frontend/vite.config.ts`.

### 1.2 Add Tailwind

- **Goal:** style with utility classes, which is what most job postings list.
- **Build:** install Tailwind v4 with its Vite plugin, and import it at the top of your
  CSS file. Give `body` a background and text color.
- **Look up:** Tailwind's Vite install guide, `@theme` (custom design tokens),
  and the utility classes for spacing, color, `flex`, and `grid`.
- **Explain:** utility-first CSS and its trade-offs compared with plain CSS files.
- **Reference:** `frontend/src/index.css`.

---

## Phase 2: React basics with fake data

Build the main screen with fake data first, so you learn React without the API
getting in the way.

### 2.1 Status badge component

- **Goal:** your first component with props.
- **Build:** a component that takes a status (`applied`, `interview`, `offer`,
  `rejected`) and shows a small colored dot plus the label. Keep a map from status to
  label, and another from status to dot color.
- **Look up:** function components, props, and TypeScript `Record<K, V>`.
- **Edge cases:** the status must be one of the four values. Make TypeScript enforce
  this with a union type, not `string`.
- **Predict, then check:** pass `"pending"` as a status. What does TypeScript say?
- **Explain:** props versus state.
- **Reference:** `frontend/src/components/StatusBadge.tsx`, `frontend/src/lib/format.ts`.

### 2.2 Applications table with a hard-coded array

- **Goal:** render a list.
- **Build:** write the `Application` type (it mirrors `ApplicationRead` in
  `app/schemas.py`). Make an array of three fake applications and render them as table
  rows: company, role, status badge, and applied date.
- **Look up:** rendering lists with `map`, the `key` prop, and conditional rendering
  with `&&` and the ternary operator.
- **Edge cases:** `source` and `location` can be `null`. Show a dash, not the word
  "null". Dates: `new Date("2026-11-30")` is read as UTC midnight and can show the
  wrong day in some time zones. Split the string yourself.
- **Predict, then check:** remove the `key` prop. What does the browser console say?
  Why does React need it?
- **Explain:** why keys must be stable and unique (use the database `id`, not the
  array index).
- **Reference:** `frontend/src/api/types.ts`, the table in
  `frontend/src/pages/ApplicationsPage.tsx`, `formatDate` in `frontend/src/lib/format.ts`.

### 2.3 Your first state: a status filter

- **Goal:** make the screen respond to clicks.
- **Build:** a row of filter buttons (All, Applied, Interview, Offer, Rejected).
  Clicking one stores the chosen status in state, and the table shows only the
  matching rows of your fake array.
- **Look up:** `useState`, event handlers (`onClick`), and `aria-pressed` for
  toggle buttons.
- **Predict, then check:** add a `console.log` at the top of the component. How many
  times does it print when you click a filter? Why?
- **Explain:** what a re-render is, and why you call the setter instead of changing a
  variable.

---

## Phase 3: Talking to the API

### 3.1 The dev proxy

- **Goal:** let the browser reach FastAPI without CORS errors during development.
- **Build:** in `vite.config.ts`, forward every request starting with `/api` to
  `http://localhost:8000`, and strip the `/api` prefix.
- **Look up:** Vite `server.proxy`, and what the "same-origin policy" is.
- **Predict, then check:** with the backend running, open
  `http://localhost:5173/api/health`. Then stop the backend and open it again.
  What status do you get?
- **Explain:** what an origin is (scheme + host + port), and why
  `localhost:5173` and `localhost:8000` count as different origins.
- **Reference:** `frontend/vite.config.ts`.

### 3.2 The fetch wrapper

- **Goal:** one function that every API call goes through.
- **Build:** a function `apiFetch(path, options)` that:
  1. Prefixes the path with the API base URL from an env variable (default `/api`).
  2. Adds `Authorization: Bearer <token>` if a token is saved.
  3. Sends plain objects as JSON with the right `Content-Type`.
  4. Returns nothing for `204 No Content` (delete).
  5. For a non-2xx response, throws a custom `ApiError` with the status and a readable
     message taken from FastAPI's `detail`.
  6. If `fetch` itself throws (server down), throws an `ApiError` with status 0 and a
     friendly message.
- **Look up:** the `fetch` API, `Response.ok`, `Headers`, `URLSearchParams`,
  `import.meta.env`, and extending `Error` in a class.
- **Edge cases:** FastAPI's `detail` is a string for `HTTPException`, but a list of
  `{loc, msg}` objects for a 422 validation error. Handle both. Also handle a body
  that isn't JSON.
- **Predict, then check:** call `GET /applications` without logging in. What status
  and message do you expect? Then try `GET /applications/999999` with a token.
- **Explain:** why `fetch` doesn't throw on 404 or 500 (it only throws when there's
  no response at all).
- **Reference:** `frontend/src/api/client.ts`.

### 3.3 First real data, the hard way

- **Goal:** feel the problem before learning the tool that solves it.
- **Build:** for now, paste a token from Swagger into localStorage by hand. Load the
  list with `useEffect` + `useState`, and track `loading`, `error`, and `data`
  yourself.
- **Look up:** `useEffect` and its dependency array.
- **Predict, then check:** with `<StrictMode>` on, how many requests show in the
  Network tab when the page loads? Why?
- **Explain:** what's annoying here: caching, refetching after a change, race
  conditions when filters change quickly, and repeated loading and error code.

### 3.4 Replace it with TanStack Query

- **Goal:** let a library handle server data.
- **Build:** wrap the app in `QueryClientProvider`. Write `listApplications(params)`
  in an API module, and a `useApplicationList(params)` hook that calls it with
  `useQuery`. Delete your `useEffect` code.
- **Look up:** `useQuery`, query keys, `isPending`, `isError`, `data`, `staleTime`,
  and `retry`.
- **Edge cases:** don't retry 4xx errors, because a 404 won't fix itself.
- **Predict, then check:** go to another page and come back within 30 seconds. Is
  there a new request? What about after 30 seconds?
- **Explain:** server state versus client state, and what a query key is for.
- **Reference:** `frontend/src/hooks/useApplications.ts`, `frontend/src/lib/queryClient.ts`.

---

## Phase 4: Routing and auth

### 4.1 Routes

- **Goal:** several pages with real URLs.
- **Build:** set up React Router with `/login`, `/register`, `/applications`,
  `/applications/new`, `/applications/:id`, `/applications/:id/edit`, and a catch-all
  404 page. Make a `Layout` component with the top bar and an `<Outlet />` for the
  page.
- **Look up:** `BrowserRouter`, `Routes`, `Route`, nested routes, `Outlet`, `Link`
  versus `<a>`, `NavLink`, `useParams`, and `useNavigate`.
- **Edge cases:** `useParams()` always gives strings. Convert `id` to a number.
- **Predict, then check:** use a plain `<a href>` instead of `<Link>` and watch the
  Network tab. What gets reloaded?
- **Explain:** client-side routing, and why a deployed SPA needs the host to send
  `index.html` for every path.
- **Reference:** `frontend/src/App.tsx`, `frontend/src/components/Layout.tsx`.

### 4.2 Log in

- **Goal:** get a real token from the API.
- **Build:** `login(email, password)` posts to `/auth/login` as a **form body**
  (`username` and `password`), not JSON, because the backend uses
  `OAuth2PasswordRequestForm`. Save the token in localStorage. Build a login page with
  a simple form and show the API's error message when login fails.
- **Look up:** `URLSearchParams` as a fetch body, `localStorage`, and form
  `onSubmit` with `preventDefault`.
- **Edge cases:** wrong password (401 with a message). Server down. Double-clicking
  the submit button (disable it while sending).
- **Predict, then check:** send JSON instead of a form body. What status does FastAPI
  return, and why?
- **Explain:** where the token lives, and the XSS trade-off of localStorage versus
  httpOnly cookies.
- **Reference:** `frontend/src/api/auth.ts`, `frontend/src/auth/token.ts`.

### 4.3 Auth context

- **Goal:** let every component know whether you're logged in.
- **Build:** an `AuthProvider` that keeps the token in state (starting from
  localStorage) and offers `login()` and `logout()`. It also loads the current user
  from `/auth/me`. A `useAuth()` hook reads it and throws a clear error when used
  outside the provider. Logging out clears the token **and** the whole query cache.
- **Look up:** `createContext`, `useContext`, `useCallback`, and `useMemo`.
- **Edge cases:** after logout, the next user must not see cached data from the
  previous one. `/auth/me` should only run when a token exists (`enabled`).
- **Predict, then check:** remove the cache clearing. Log in as user A, log out, log
  in as user B. What shows for a moment?
- **Explain:** what context solves (prop drilling) and when not to use it.
- **Reference:** `frontend/src/auth/AuthContext.ts`, `frontend/src/auth/AuthProvider.tsx`.

### 4.4 Protected routes

- **Goal:** send logged-out users to the login page, and send them back afterwards.
- **Build:** a `RequireAuth` route wrapper. Without a token, it redirects to `/login`
  and remembers the page the user wanted in the router state. A `GuestOnly` wrapper
  does the opposite for login and register, and redirects to the remembered page once
  a token appears.
- **Look up:** `Navigate`, `useLocation`, and the `state` option.
- **Edge cases:** an expired token. When any request gets a 401 while sending a
  token, log out. A 401 from the login form itself only means a wrong password, so
  don't log out for that.
- **Predict, then check:** put `garbage` in localStorage as the token and reload.
  Walk through every step that happens.
- **Explain:** why the frontend guard is only for UX, and the backend is the real
  security (authentication versus authorization, as in your 404-not-403 decision).
- **Reference:** `frontend/src/auth/RequireAuth.tsx`, `setUnauthorizedHandler` in
  `frontend/src/api/client.ts`.

### 4.5 Register

- **Build:** a register page with email, password, and confirm password. After
  success, log in automatically, because register returns a user, not a token.
- **Edge cases:** a 409 for an existing email should show under the email field.
  Passwords must be 8 to 128 characters, matching `UserCreate`.
- **Reference:** `frontend/src/pages/RegisterPage.tsx`.

---

## Phase 5: Forms with React Hook Form and Zod

### 5.1 Move login to React Hook Form

- **Goal:** less form boilerplate, and validation in one place.
- **Build:** describe the login fields with a Zod schema. Connect it with
  `zodResolver`. Show each field's error under it, and API errors at the top with
  `setError('root', ...)`.
- **Look up:** `useForm`, `register`, `handleSubmit`, `formState.errors`,
  `isSubmitting`, `z.object`, `z.email`, and `refine` (for confirm password).
- **Edge cases:** connect each error to its input with `aria-invalid` and
  `aria-describedby`, so screen readers announce it.
- **Explain:** controlled versus uncontrolled inputs, and why React Hook Form is fast.
- **Reference:** `frontend/src/pages/LoginPage.tsx`, `frontend/src/components/ui.tsx` (`Field`).

### 5.2 The application form schema

- **Goal:** one schema that validates **and** converts form strings into the API's shape.
- **Build:** a Zod schema matching `ApplicationCreate`: company and title are trimmed,
  required, and at most 100 characters. Date is required. Status is one of four.
  Source is one of the platforms or empty. Link is empty or a full http(s) URL.
  Location and notes are optional. Every empty optional field becomes `null`. Add two
  helpers: empty defaults for "new" (today's date, status applied), and "API object
  to form values" for "edit" (nulls become empty strings).
- **Look up:** `z.enum`, `z.union`, `z.literal`, `.transform`, `z.input` versus
  `z.output`, and `z.iso.date`.
- **Edge cases:** `"linkedin.com/jobs"` without `https://` (the backend's `HttpUrl`
  would reject it). A company name of only spaces.
- **Predict, then check:** write unit tests first (Phase 8.1), then implement until
  they pass.
- **Explain:** why validate on both sides (instant feedback versus never trusting the
  client).
- **Reference:** `frontend/src/lib/applicationSchema.ts`.

### 5.3 One form for create and edit

- **Build:** an `ApplicationForm` component that takes default values, a submit
  label, `onSubmit`, `onCancel`, and an optional server error. The "new" page passes
  empty defaults and creates. The "edit" page loads the application first, then passes
  its values and updates.
- **Edge cases:** the edit page must wait for the data before rendering the form,
  because default values are only read once.
- **Reference:** `frontend/src/components/ApplicationForm.tsx`,
  `frontend/src/pages/NewApplicationPage.tsx`, `frontend/src/pages/EditApplicationPage.tsx`.

---

## Phase 6: Changing data (mutations)

### 6.1 Create, update, delete

- **Goal:** keep the screen in sync after a change.
- **Build:** mutation hooks for create, update, and delete. After success, invalidate
  the cached lists so they refetch. After an update, also put the returned object
  straight into the detail cache. After a delete, remove the detail from the cache
  and go back to the list.
- **Look up:** `useMutation`, `mutate` versus `mutateAsync`, `invalidateQueries`,
  `setQueryData`, and `removeQueries`.
- **Edge cases:** delete needs a confirmation that isn't a browser popup (a two-step
  button). Show mutation errors next to the button that caused them.
- **Predict, then check:** remove the invalidation, edit an application, and go back
  to the list. What do you see, and when does it fix itself?
- **Explain:** cache invalidation, and why query keys are arrays from general to
  specific.
- **Reference:** `frontend/src/hooks/useApplications.ts`.

### 6.2 Detail page

- **Build:** show every field. Add a one-click status switcher that sends
  `PATCH {"status": ...}` with only that field (your PATCH only changes the fields you
  send). Open the job link in a new tab safely.
- **Edge cases:** a 404 (deleted, or someone else's application) gets a friendly
  "not found" message, not an error.
- **Explain:** `rel="noopener noreferrer"`.
- **Reference:** `frontend/src/pages/ApplicationDetailPage.tsx`.

### 6.3 Reminders

- **Build:** a small form that posts `{days}` to `/applications/{id}/reminders` and
  shows the returned `remind_at` time in the user's time zone. Add quick 3, 7, and 14
  day buttons.
- **Edge cases:** 1 to 100 days, matching `ReminderCreate`. The input gives a string,
  so convert it with `z.coerce.number()`.
- **Reference:** `frontend/src/components/ReminderForm.tsx`.

---

## Phase 7: List features

### 7.1 Filters in the URL

- **Goal:** refresh, the back button, and shared links keep the same view.
- **Build:** read `status`, `q`, and `offset` from the URL instead of `useState`.
  Changing a filter updates the URL, which updates the query. Any filter change resets
  to the first page.
- **Look up:** `useSearchParams` and the `replace` option.
- **Edge cases:** an invalid `?status=banana` in the URL should be ignored, not sent
  to the API, which would return 422.
- **Explain:** the URL as state.
- **Reference:** `frontend/src/pages/ApplicationsPage.tsx`.

### 7.2 Debounced search

- **Build:** a `useDebouncedValue(value, ms)` hook. The search box updates on every
  key press, but the URL and the request only change after 300 ms of no typing.
- **Look up:** `setTimeout`, `clearTimeout`, and the `useEffect` cleanup function.
- **Predict, then check:** type "shopee" quickly. How many requests do you expect in
  the Network tab? Remove the debounce and count again.
- **Reference:** `frontend/src/hooks/useDebouncedValue.ts`.

### 7.3 Pagination

- **Build:** "21–40 of 57" with Previous and Next, using `limit` and `offset` from
  the response. Keep showing the old rows, slightly faded, while the next page loads.
- **Look up:** `placeholderData: keepPreviousData` and `isPlaceholderData`.
- **Edge cases:** hide it when everything fits on one page, and disable buttons at
  either end.
- **Explain:** offset versus keyset pagination (you made this choice on the backend).
- **Reference:** `frontend/src/components/Pagination.tsx`.

### 7.4 Status counts

- **Build:** show a count on each filter tab. There's no stats endpoint, so ask the
  list endpoint with `limit=1` for each status in parallel and read `total`.
- **Look up:** `useQueries` with `combine`.
- **Explain:** the trade-off (five small requests), and the backend endpoint you'd
  add instead.

---

## Phase 8: Testing

### 8.1 Unit tests for pure logic

- **Goal:** the frontend version of your pytest habit.
- **Build:** Vitest tests for the Zod schema: empty optional fields become null, text
  is trimmed, required fields fail, long names fail, and bad URLs fail. Use
  `it.each` (like `parametrize`).
- **Look up:** Vitest `describe`, `it`, `expect`, `it.each`, and `safeParse`.
- **Fail-first:** remove the empty-to-null transform. Which tests go red?
- **Reference:** `frontend/src/lib/applicationSchema.test.ts`.

### 8.2 A fake API with MSW

- **Goal:** test pages without a running backend.
- **Build:** MSW handlers that answer `/api/auth/me` and `/api/applications` (with
  filtering and slicing like the real one). Start the server before the tests, reset
  overrides after each test, and fail on any request that has no handler.
- **Look up:** MSW `http`, `HttpResponse`, `setupServer`, and `server.use` for
  per-test overrides.
- **Explain:** why mocking the network beats mocking your own functions (the code
  under test is exactly what runs in the browser). This is like `dependency_overrides`.
- **Reference:** `frontend/src/test/server.ts`, `frontend/src/test/setup.ts`.

### 8.3 Page tests with React Testing Library

- **Build:** a `renderApp(path)` helper with the same providers as `main.tsx`, but a
  `MemoryRouter` and a fresh `QueryClient` with no retries. Then test like a user:
  - Logged out, you're sent to sign in.
  - Empty login shows validation errors and sends nothing.
  - A wrong password shows the API message.
  - A successful login sends a form body with `username`, and shows the list.
  - After login, you land on the page you first asked for.
  - The list shows rows, the status filter works, and counts appear.
  - A new user sees the empty state.
  - An expired token (401) signs you out.
  - Creating an application sends nulls for empty fields and opens the new detail page.
- **Look up:** `screen.findByRole`, `getByLabelText`, `userEvent`, and `within`.
  Prefer queries by role and label, which is also an accessibility check.
- **Fail-first:** for each test, break the matching code and watch it fail. For
  example: drop the `Authorization` header, send login as JSON, skip the 401 handler,
  or forget `queryClient.clear()`.
- **Reference:** `frontend/src/pages/*.test.tsx`, `frontend/src/api/client.test.ts`.

---

## Phase 9: Polish and ship

### 9.1 Loading, empty, and error states

- **Build:** every data screen handles four states: skeleton rows while loading, an
  error box with "Try again", an empty state with a next action, and the data. Two
  different empty states: "no applications yet" and "no matches for these filters".
- **Reference:** `frontend/src/components/States.tsx`.

### 9.2 Accessibility and responsive layout

- **Build:** visible focus styles; labels on every input; errors announced with
  `role="alert"`; status never shown by color alone. On phones, hide less important
  table columns and show the role under the company name.
- **Check:** use the whole app with only the keyboard. Then check it at 390 px wide in
  the browser's device toolbar.

### 9.3 Deploy (backend change needed)

- **Goal:** a live link for your resume.
- **Build:**
  1. Backend: add FastAPI's `CORSMiddleware` in `app/main.py`. Read the allowed
     frontend origin from an env variable (for example `FRONTEND_ORIGIN`), and allow
     the `Authorization` and `Content-Type` headers. Don't use `"*"`.
  2. Frontend: build with `VITE_API_URL` set to the deployed API URL. Host `dist/`
     on a static host (Vercel, Netlify, or Cloudflare Pages) with a rewrite that sends
     every path to `index.html`.
  3. Add a frontend job to your GitHub Actions CI: `npm ci`, `npm run lint`,
     `npm run typecheck`, `npm run test:run`, and `npm run build`.
- **Predict, then check:** before adding CORS, open the deployed frontend. What error
  appears in the console, and is it the browser or the server that blocks it?
- **Explain:** CORS, including the preflight `OPTIONS` request and why it isn't a
  security feature for the server itself.

---

## Concepts to explain in interviews

- SPA versus server-rendered pages, and what Next.js adds on top of React.
- Components, props, state, re-renders, and keys.
- `useEffect`: when it runs, the dependency array, and cleanup.
- Server state versus client state, and what TanStack Query caches and when it refetches.
- Controlled versus uncontrolled forms, and validating on both client and server.
- JWT flow end to end: login, storage, the `Authorization` header, a 401, and logout.
- localStorage versus httpOnly cookies for tokens.
- CORS and the same-origin policy.
- URL as state (filters and pagination).
- Testing by user behavior (Testing Library), and mocking the network (MSW).
- Accessibility basics: labels, roles, focus, and not relying on color alone.

## Resume bullets (once deployed)

- Built a React + TypeScript frontend for a FastAPI job-application tracker, with JWT
  auth, protected routes, and automatic sign-out on token expiry.
- Used TanStack Query for caching and cache invalidation, with URL-synced filters,
  debounced search, and offset pagination.
- Validated forms with React Hook Form and Zod schemas that mirror the backend's
  Pydantic models.
- Wrote 25 component and unit tests with Vitest, React Testing Library, and MSW.
