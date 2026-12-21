# Codex project notes: CodeGo LMS

Read this file at the start of future work in this workspace, then read `PRODUCT_NOTES.md` for planned product decisions. Treat source code as authoritative if a note and the code disagree. Do not implement future plans unless the user asks.

## Workspace map

- This working directory is the React client (`client/`). It uses React 19, Vite, React Router, Bootstrap, and Oxlint.
- The sibling `../server/` directory is the Express 5 + Mongoose API. It connects to MongoDB Atlas using `MONGODB_STRING`.
- Client API calls live in `src/services/api.js`; pages are in `src/pages/`; shared UI is in `src/components/`.
- `CLAUDE.md` in the client workspace contains older project context that describes a backend repo and says the frontend is future work. Do not rely on those statements as current architecture. `../server/CLAUDE.md` is separate server context.
- The root `README.md` is still the stock Vite template and is not a useful product overview.

## Product and current client state

- Product name is **CodeGo LMS** (formerly Kodigo). Keep user-visible branding as CodeGo.
- The client has trainee and trainer dashboards, sessions and activities, GitHub submissions, an auto-checker status flow, and trainer grading/submission views.
- Trainer dashboard consumes `GET /dashboard/batch/:batchId/trainer`. The API items have shape `{ session, activity, stats }`; the client normalizes them before rendering sortable session rows.
- Trainer session metrics and summary cards are dynamic. The `+ New Session & Activity` button uses one plus icon only.
- Sessions can be saved as drafts, scheduled for automatic publication, or published immediately. Drafts and scheduled sessions stay hidden from trainees; trainers can publish them manually. Scheduled publication runs server-side, and the activity's configured due date is retained.
- Trainee activity counters are scoped to activities in the selected batch; passed count is capped at total activities and pending is clamped at zero. Overall grade was removed and Attendance moved to the last stats card. Attendance is still a hardcoded `92%` placeholder.
- Trainee session rows are laid out as four desktop columns: status/results; session/activity title; GitHub URL, edit/resubmit, and graded-by line; discussed date and activity-feedback link. Responsive CSS stacks/reflows these columns at narrower widths.
- Feedback UI says **How was the activity?** / **Activity Feedback**. The current API operation remains session feedback; change its backend semantics only if explicitly requested.
- Dashboard top-right has a Google-photo avatar fallback and a GitHub-inspired dropdown with name/email, My dashboard, and Sign out.
- Admins land on `/admin`, which provides batch creation/editing, batch archiving, manual trainee enrollment/reactivation, and a roster for selected non-archived batches. Archiving preserves enrollment history. Admins can enroll by email before first login; the server provisions a trainee record that Google OAuth links by email. Archived batches and trainees actively enrolled in a different batch are excluded from enrollment choices.
- Vercel serves the React SPA with a `vercel.json` rewrite to `/index.html`, so React Router paths such as `/auth/callback` work when opened directly or used as OAuth return paths.

## Google sign-in status

See `PRODUCT_NOTES.md` for the approved design. Current flow:

- Client goes to `GET /users/google`, then Passport returns to `/auth/callback` on Vite.
- Client exchanges the Passport session at `GET /users/google/session`, receives an access JWT and LMS user record, and stores the JWT through `AuthContext`.
- Google accounts are matched/created in MongoDB; `picture` and `googleId` are stored. New Google accounts are trainees by default; existing `isAdmin` status is preserved when linking by Google email.
- Google sign-in does not enroll a trainee into a batch. The admin manually assigns trainees to the correct batch.
- The user wants `jronquillo@joysistvi.edu.ph` designated as the CodeGo admin through explicit one-time provisioning. Never grant admin to everyone based only on the school email domain.
- Completed batches should be archived with enrollment history retained. Check for an existing admin enrollment UI before planning new work; if absent, admin needs a safe way to enroll and review trainees.
- Client sign-out calls `POST /users/logout`, then clears the local JWT.
- The UI and server bridge build and pass syntax checks, but the complete browser OAuth flow still needs manual verification.

## Deployment discussion and known checks

- The user expects about 25 students. Vercel for the static Vite client plus Render for the Express server may be adequate for a prototype or light pilot, but Render Free is not reliable for a real class and may struggle with concurrent auto-checks. Re-check current vendor terms/limits before making a new recommendation.
- Server CORS now uses `CLIENT_URL` (defaults to `http://localhost:5173`). Production needs `CLIENT_URL`, `GOOGLE_CALLBACK_URL`, and a suitable session secret configured, plus matching Google OAuth redirect configuration.
- `../server/services/checkerService.js` clones trainee repositories and runs `mvn test` via a child process in `../server/temp/submissions`. A production runtime needs Java and Maven installed, and the checker needs a safe isolated execution design and capacity/queue planning. Do not imply the current checker is production-safe.
- The server repo now has a Dockerfile based on Node 24 Bookworm with OpenJDK 17, Maven, and Git; `.dockerignore` excludes environment files and OAuth credentials. Render must build the server with the Docker runtime for auto-checking. This Dockerfile supplies tools but does not sandbox student-controlled Maven code from API secrets; keep the checker private/pilot-only until isolated worker execution is designed.
- Auto-checker Maven execution now defaults to a 5-minute timeout, configurable with `CHECKER_TIMEOUT_MS`; TestResultModal labels timeout and other checker errors accurately. The first Render submission may take longer while Maven downloads dependencies.
- Database availability, persistence, and free-tier limits are separate from Vercel/Render hosting and must be checked for the chosen MongoDB provider.

## Collaboration preferences

- The user communicates in Tagalog; reply in Tagalog unless they request otherwise.
- When the user says “plan lang muna” or says not to change code, discuss or document the plan without editing application code.
- For code tasks, inspect existing code and the current Git working tree first. Preserve existing user edits. Report what changed and what verification ran; do not claim a feature is live-tested unless it was actually exercised.

## Recent implementation handoff (2026-12-04)

- **Submission list:** `src/components/SubmissionsModal.jsx` groups attempts by trainee and shows the newest attempt in the main list, with older attempts under an expandable History control. Latest attempt is sorted by `submittedAt` descending, with `attemptNo` as a tie-breaker. Manual grading controls apply to the latest attempt only.
- **Manual grading:** The client reports HTTP errors, refreshes after grading, and disables Pass/Fail during `queued`/`checking`. Server routes now allow admins globally and batch-assigned trainers only for their own batch, using the activity -> session -> batch trainer assignment; queued/checking submissions are rejected to prevent an auto-check race. `getMySubmissions`, `getActivitySubmissions`, and the result endpoint populate `gradedBy`. The trainee row displays the instructor's first/last name; **See results** now uses the manual submission status as the final verdict, labels it MANUALLY PASSED/FAILED, and shows who graded it and when. Existing automatic test details remain labeled as checker details. Client build and server syntax checks passed; no live authorization/database flow was exercised. Deploy both client and server.
- **Trainer session reuse:** `ReuseSessionsModal.jsx` now offers the current batch as a source (default) as well as other batches; in the current batch, the highest-order/latest session is initially selected. Duplicate session codes are blocked with an explanatory message. Reuse review now offers **Save as Draft** and **Copy & Publish**. `TrainerDashboard.jsx` passes the selected publication status to `createSession`.
- **Editing existing sessions:** `EditSessionModal.jsx` adds a direct **Save as Draft** action that updates existing session details and changes its status to draft. Existing publication dropdown and scheduled publishing remain.
- **Trainer session row layout:** Actions column was widened, other flex ratios reduced to match header and row, and the row button text is **Publish**.
- **Trainee session heading:** `TraineeDashboard.jsx` displays a code-style heading such as `PRJ-B526-5 Sessions`, deriving the batch number from the batch name and count from the session list.
- **Trainer failed summary:** `../server/controllers/dashboardController.js` now counts failed results only for the latest submission per trainee/activity, so an earlier failure is no longer counted after a later pass. Server syntax check passed; no database integration run.
- **S07 looping activity:** Instructions in `C:\Users\Yuno\Downloads\activity-md\s07_looping\activity-multiplication-tables.md` now specify classes `com.joysistvi.s07.activity.MultiplicationTableScanner_Activity` and `MultiplicationTablesNested_Activity`. A JUnit suite and `ConsoleTestBase` were added under `../server/resources/b526/src/test/java/com/joysistvi/s07/activity/`. The suite scripts Scanner input `5`, checks its ten products, and checks tables 1-10 and all 100 products for the nested-loop class. Maven was not run. Output behavior cannot prove the nested `for` loop implementation; that remains an explicit source-structure requirement.
- **Test suite quality preference:** Use the personal skill `C:\Users\Yuno\.codex\skills\codego-java-test-suites\SKILL.md` when preparing CodeGo Java activity tests. Keep checks aligned with instructions, formatting/order flexible, logic-focused, and failure messages specific. Distinguish infrastructure failures from student failures. Automatic skill validator could not run earlier because PyYAML is unavailable.
- **Most recent verification:** Client `npm.cmd run build` passed after manual-grade result changes. Server `node --check controllers/submissionController.js` and `node --check routes/submissionRoutes.js` passed. Earlier, `node --check controllers/dashboardController.js` passed after failed-summary aggregation. No JUnit/Maven checker, database-backed trainer authorization, or live hosted behavior was verified. Deploy client and server changes separately as applicable.

## Recent implementation handoff (2026-12-07)

- **Automatic inactivity unenrollment:** Trainee activity is recorded from visible CodeGo interactions with a five-minute heartbeat; background polling alone does not renew activity. Active enrollments with no interaction for 72 hours change to `dropped`, preserving enrollment history for admin reactivation. The server sweep runs every 15 minutes. Existing active enrollments with no timestamp receive a one-time three-day grace period after deployment. Client build passed and modified server files passed `node --check`; no database integration or live Render behavior was exercised. Deploy both client and server for the feature to work.
- **Manual activity review:** Activities now have a `checkingMethod` (`auto` by default or `manual`). Manual submissions are stored as `pending_review`, bypass Maven and the global checker lock, and appear in the trainer submissions queue where Pass/Fail grading remains available. Trainees see “Manual checking” and a dedicated result message instead of a checker failure. New, edit, and reuse activity forms carry the setting. Deploy both client and server; production database behavior has not been exercised.
- **Trainer activity performance chart:** The Trainer Dashboard has an Activity Performance tab with an overall average pass-rate donut plus a stacked status bar for each published activity. Counts use the latest attempt per currently active trainee, separate not submitted from failed, and distinguish auto-checking, manual checking, and checker errors. The denominator matches the active batch roster, and enrollment dates do not hide late submissions. Client build and server syntax check passed; no live database verification was performed.
- **Inactive enrollment visibility:** The Admin Dashboard lists dropped enrollment records across all batches, with batch, last activity, unenrollment time, and reason. New 72-hour auto-unenrolls are tagged `inactivity`; manual removals are tagged `manual`; records dropped before reason tracking show “Reason not recorded.” Admin can reactivate enrollment unless its batch is archived. Server schema, inactivity sweep, and status update endpoints now store/clear this metadata. Deploy client and server; existing old dropped records cannot be reliably attributed to inactivity retroactively.

## Java activity authoring and checker workflow (2026-12-09)

- Before writing a CodeGo Java activity, read the user's complete activity draft and preserve its requirements. The user prefers a complete Markdown instruction file saved under `client/activity-drafts/sXX_<topic>/` when that is the writable workspace; provide a clickable link. If they specify another writable location, use that location.
- Every CodeGo activity instruction must include a clear **Setup** section with the exact package, source filename, public class name, and which class contains `main()`. The normal sequence is `com.joysistvi.sXX.activity`, but follow an explicitly supplied package/class instead. Current S13 UserAccount activity uses package `com.joysistvi.s13.activity`, `UserAccount.java`, and `Main.java` with `main()` in `Main`.
- Keep all related student source classes in the same required package unless instructions say otherwise. Describe the required source file paths explicitly when multiple classes are needed.
- Follow [`.agents/skills/activity-checker/SKILL.md`](.agents/skills/activity-checker/SKILL.md) when creating or revising JUnit checkers. Check the instructions, expected package/class/method names, Maven/JUnit version, and whether `ConsoleTestBase` exists before writing. Favor logic and required behavior, flexible output formatting, independent actionable test messages, and scripted console input for interactive programs. Do not require unmentioned implementation choices or exact output order. In particular, avoid strict equality for printed messages and labels; check their meaning, action, and relevant values unless exact wording is explicitly required.
- Store CodeGo checker files in the **server checker resources**, not in the React client: `server/resources/b526/src/test/java/com/joysistvi/sXX/activity/<ActivityTestClass>.java`. The test suite path saved on the Activity should use the same relative path, such as `src/test/java/com/joysistvi/s13/activity/UserAccount_ActivityTest.java`.
- In this managed workspace, `client/` is writable by default and `../server/` may require an explicit sandbox write escalation. When the user requests the server resource path, write the checker there if authorized; do not leave the only copy in `client/src/test`. If writing the server path is blocked, keep a clearly named draft under `client/activity-drafts/` and report the blocker.
- A checker should not import a trainee class at compile time if a missing/wrong package class should appear as an actionable test failure instead of preventing the suite from compiling. Reflection can verify class/package/constructor/method structure, then exercise constructors and `Main.main()` with captured `System.in`/`System.out`. Make sure all streams are restored in `finally`.
- S13 UserAccount checker created at `server/resources/b526/src/test/java/com/joysistvi/s13/activity/UserAccount_ActivityTest.java`; it checks class/field visibility, all getters/setters, six-String constructor, simple `@` email validation, password length `> 8`, `toString()` contents and password omission, and valid/invalid `Main` input behavior. It uses reflection and does not depend on `ConsoleTestBase`. Maven/JUnit execution has not yet been run for this suite.
- Distinguish **manual-checking** activities from automated ones. If the user says an activity is manually checked, do not create/attach an auto-checker unless they later request it.
