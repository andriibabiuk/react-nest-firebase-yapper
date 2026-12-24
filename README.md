# Yapper

Yapper is a small Twitter-like app built as a test assignment. Users sign up, publish posts with an optional image, comment, react, search and browse each other's profiles. The React web app talks to a NestJS API that runs in a single Cloud Function, and everything is hosted on Firebase.

Live: https://yapper-162c0.web.app

## Features

**Account**

- Email and password sign-up with a verification email. Unverified users can read everything, but the API rejects their posts, comments and reactions.
- Google sign-in, with a redirect fallback when the browser blocks the popup.
- Sign in, sign out and forgot password.
- Delete account: requires a recent sign-in and removes the user's posts, comments, reactions, images and profile.

**Profile**

- First name, last name and photo (JPEG, PNG or WebP, under 2 MB).
- Change password, for accounts that have one.
- Every user has a public profile page with their posts. "Your profile" in the header menu opens your own.

**Posts**

- Title, text and an optional image shown at the top (JPEG, PNG or WebP, under 5 MB).
- Create, edit and delete. Only the author can edit or delete a post.

**Feed**

- Cursor-paginated and sorted by a hot score that combines recency with likes and comments:

  ```
  hotScore = log10(likes + comments + 1) + createdAtSeconds / 45000
  ```

  One point equals 12.5 hours of age, so a post with 9 interactions ranks level with a post that is 12.5 hours newer and has none. The logarithm makes each extra interaction count for less. Replies count as comments; dislikes do not affect the score. The score is stored on the post and updated in the same transaction as the counters.

**Search**

- Firestore has no full-text search, so each post stores the prefixes of the words in its title and text: "hello" becomes `he`, `hel`, `hell`, `hello`. A query matches posts that contain every typed word or its beginning, newest first.
- Prefixes are 2 to 20 characters long, with at most 2,000 per post.

**Reactions**

- One like or dislike per user per post. It can be switched or removed.
- The reaction document ID is the user ID, and a transaction keeps the counters correct.

**Comments**

- Add, edit and delete your own comments, and reply to any comment.
- Threads are one level deep: a reply to a reply joins the same thread. Deleting a top-level comment also deletes its replies.

## Stack and architecture

- **Web:** React 19, Vite, TypeScript, Tailwind CSS, shadcn/ui on Base UI, TanStack Query, React Router, React Hook Form with Zod.
- **API:** NestJS 12 on Express, inside one 2nd gen Cloud Function named `api` in `europe-west1`.
- **Firebase:** Hosting, Auth, Firestore, Cloud Storage.

```mermaid
flowchart LR
  Browser[React app] -->|"/api/**"| Hosting[Firebase Hosting]
  Hosting -->|rewrite| Api["Cloud Function: NestJS API"]
  Browser -->|sign-in| Auth[Firebase Auth]
  Browser -->|"image upload and download"| Storage[Cloud Storage]
  Api -->|verify ID token| Auth
  Api --> Firestore[(Firestore)]
  Api -->|"check and delete images"| Storage
```

- The browser never accesses Firestore directly: the Firestore rules deny all client access, and only the API reads and writes data.
- Every API route except `/api/health` requires a Firebase ID token.
- Images are uploaded straight to Cloud Storage. Storage rules check the owner, type and size, and the API checks the file again before attaching it to a post or profile.
- Successful responses have the shape `{ "data": ... }`. Errors have the shape `{ "error": { "code", "message", "details"? } }`. Deletes return an empty `204`.
- API responses are sent with `Cache-Control: no-store`, so neither browsers nor Hosting cache them.

## Project structure

```
.github/    CI and deploy workflows
e2e/        Playwright tests
functions/  NestJS API
scripts/    Demo data seed and an emulator port check
web/        React app
```

Firebase configuration, security rules and Firestore indexes are in the repository root.

## Local development

Prerequisites: Node.js 24 and Java 21 or newer for the Firebase emulators (CI uses Java 25).

```bash
npm run install:all
cp web/.env.example web/.env.local
```

Fill in `web/.env.local`. All six `VITE_FIREBASE_*` values must be set. With `VITE_USE_EMULATORS=true`, the app uses the emulators on localhost, so these values are enough:

```
VITE_FIREBASE_API_KEY=emulator
VITE_FIREBASE_AUTH_DOMAIN=yapper-162c0.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=yapper-162c0
VITE_FIREBASE_STORAGE_BUCKET=yapper-162c0.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=emulator
VITE_FIREBASE_APP_ID=emulator
VITE_USE_EMULATORS=true
```

Start the emulators and leave them running:

```bash
npm run emulators
```

In a second terminal, add the demo data and start the web app:

```bash
npm run seed
npm run dev
```

- App: http://127.0.0.1:5173
- Emulator UI: http://127.0.0.1:4000
- `npm run emulators` builds the project once at startup. After changing the API, run `npm run build:functions`.
- The Auth emulator does not send emails. It prints verification and password reset links in the emulator terminal.
- Emulator data is kept in `.emulator-data` between runs.

Demo accounts created by the seed, for the emulators only. The password for all of them is `password123`:

| Name          | Email                       |
| ------------- | --------------------------- |
| Maya Chen     | `maya.chen@example.com`     |
| Daniel Okafor | `daniel.okafor@example.com` |
| Sofia Marino  | `sofia.marino@example.com`  |

Running the seed again resets the posts, images and profiles of these accounts.

## Checks and tests

| Command               | What it does                                             |
| --------------------- | -------------------------------------------------------- |
| `npm run format`      | Formats the code (`format:check` only checks)            |
| `npm run lint`        | Runs ESLint for the API, web app and e2e tests           |
| `npm run typecheck`   | Runs TypeScript for the API, web app and e2e tests       |
| `npm run build`       | Builds the API and the web app                           |
| `npm run test:e2e`    | Runs the Playwright tests in Chromium on empty emulators |
| `npm run test:e2e:ui` | Same, in the Playwright UI                               |

Before the first e2e run, install the browser with `npx playwright install chromium`. The tests start their own emulators, so stop `npm run emulators` first. They cover authentication, profiles, posts, the feed, search, reactions and comments.

## CI/CD

- [`ci.yml`](.github/workflows/ci.yml) runs on pull requests and pushes to `main`. One job checks formatting, lint, types and the build; the other runs the e2e tests and uploads the Playwright report if they fail.
- [`deploy.yml`](.github/workflows/deploy.yml) runs after CI succeeds for a push to `main` and deploys the commit that CI tested: rules and indexes, then functions, then hosting. It can also be started manually on `main`, which skips the CI requirement.
- The deploy job signs in to Google Cloud through Workload Identity Federation. No service account keys are stored.

## Production setup

These steps are needed once per Firebase project. `PROJECT_ID` and `PROJECT_NUMBER` are placeholders. To use another project, also replace `yapper-162c0` in `.firebaserc`, `firebase.json`, `package.json`, `playwright.config.ts`, `web/vite.config.ts`, `.github/workflows/deploy.yml`, `e2e/` and `scripts/`.

**Firebase project**

1. Switch the project to the Blaze plan and set a budget alert.
2. Create the default Firestore database in `europe-west1`, next to the function.
3. Create the default Storage bucket in `US-CENTRAL1`.
4. Register a web app and copy its config to `web/.env.local`.
5. Sign in with `npx firebase login`, then run `npm run deploy:rules`.

**Authentication**

1. Enable the Email/Password and Google providers.
2. Set `VITE_FIREBASE_AUTH_DOMAIN` to `PROJECT_ID.web.app` (`yapper-162c0.web.app` for this project). The redirect fallback only works when the auth domain matches the site's domain.
3. Add `https://PROJECT_ID.web.app/__/auth/handler` (`https://yapper-162c0.web.app/__/auth/handler`) to the authorized redirect URIs of the Google OAuth web client.
4. Check that `PROJECT_ID.web.app` is in the Firebase Auth authorized domains.

**Runtime service account**

The function runs as `PROJECT_NUMBER-compute@developer.gserviceaccount.com`. Grant it these project roles:

- Cloud Build Service Account (`roles/cloudbuild.builds.builder`)
- Cloud Datastore User (`roles/datastore.user`)
- Firebase Authentication Admin (`roles/firebaseauth.admin`)
- Storage Object Admin (`roles/storage.objectAdmin`)

**First deploy**

Run it as a project Owner. The CLI asks how long to keep old container images; accept a value so that the cleanup policy exists before CI deploys.

```bash
npm run deploy:functions
npm run deploy:hosting
```

**Deploy service account**

1. Enable the APIs that the Firebase CLI calls as a service account:

   ```bash
   gcloud config set project PROJECT_ID
   gcloud services enable \
     artifactregistry.googleapis.com cloudbilling.googleapis.com \
     cloudbuild.googleapis.com cloudfunctions.googleapis.com \
     cloudresourcemanager.googleapis.com eventarc.googleapis.com \
     firebase.googleapis.com firebasehosting.googleapis.com \
     firebaserules.googleapis.com firebasestorage.googleapis.com \
     firestore.googleapis.com iam.googleapis.com \
     iamcredentials.googleapis.com pubsub.googleapis.com \
     run.googleapis.com serviceusage.googleapis.com \
     storage.googleapis.com sts.googleapis.com
   ```

2. Create a service account, for example `github-deploy`, and grant it these roles:

   | Role                                      | Granted on                                                    |
   | ----------------------------------------- | ------------------------------------------------------------- |
   | `roles/cloudfunctions.admin`              | Project                                                       |
   | `roles/firebasehosting.admin`             | Project                                                       |
   | `roles/serviceusage.apiKeysViewer`        | Project                                                       |
   | `roles/firebaserules.admin`               | Project                                                       |
   | `roles/datastore.indexAdmin`              | Project                                                       |
   | `roles/firebasestorage.viewer`            | Project                                                       |
   | `roles/serviceusage.serviceUsageConsumer` | Project                                                       |
   | `roles/iam.serviceAccountUser`            | The runtime service account                                   |
   | `roles/storage.bucketViewer`              | The default bucket (without it, Firebase Storage returns 404) |

   If `PROJECT_ID@appspot.gserviceaccount.com` exists, grant `roles/iam.serviceAccountUser` on it too.

3. Create a workload identity pool and a GitHub provider that only accepts this repository's `main` branch. The numeric IDs keep out a different repository that later takes the same name:

   ```bash
   gh api repos/OWNER/REPO --jq '{repository_id: .id, owner_id: .owner.id}'

   gcloud iam workload-identity-pools create github --location=global

   gcloud iam workload-identity-pools providers create-oidc yapper \
     --location=global --workload-identity-pool=github \
     --issuer-uri="https://token.actions.githubusercontent.com" \
     --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
     --attribute-condition="assertion.repository == 'OWNER/REPO' && assertion.repository_id == 'REPOSITORY_ID' && assertion.repository_owner_id == 'OWNER_ID' && assertion.ref == 'refs/heads/main'"
   ```

4. Let that identity use the service account:

   ```bash
   gcloud iam service-accounts add-iam-policy-binding \
     github-deploy@PROJECT_ID.iam.gserviceaccount.com \
     --role=roles/iam.workloadIdentityUser \
     --member="principalSet://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository_id/REPOSITORY_ID"
   ```

**GitHub repository Variables**

Add these under Settings → Secrets and variables → Actions → Variables:

| Variable                         | Value                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/yapper`         |
| `GCP_DEPLOY_SERVICE_ACCOUNT`     | `github-deploy@PROJECT_ID.iam.gserviceaccount.com`                                               |
| `VITE_FIREBASE_*`                | The six values from `web/.env.local`, with the auth domain from the Authentication section above |

## Known limitations and possible improvements

- SMS sign-in, optional in the assignment, is not implemented.
- There is no App Check and no rate limiting. The function is capped at 10 instances.
- Images that were uploaded but never attached to a post or profile can be left behind. A scheduled job could remove them.
- Account deletion runs inside the request, which has a 60-second limit. A background job would suit accounts with a lot of content.
- Search matches word beginnings only, with no typo tolerance or relevance ranking. Algolia is not used and would be the next step.
- Realtime Database is not used, and the app has no live updates.
