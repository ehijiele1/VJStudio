# Deploying VannieJay Content Studio

Single-command end-to-end deployment to GCP Cloud Run + Firebase Hosting.

> **Why an automated script?** The build needs gcloud + Docker (admin install).
> Locally I (the agent) couldn't get those on this Windows machine, so the
> deploy step runs on **your** machine or a CI runner.

## 1. Prerequisites (install once, admin required)

| Tool    | Install                                                                       |
|---------|-------------------------------------------------------------------------------|
| Node 20+| https://nodejs.org/                                                           |
| firebase| `npm i -g firebase-tools`                                                     |
| gcloud  | https://cloud.google.com/sdk/docs/install (use the official `.exe` installer) |
| docker  | https://docs.docker.com/desktop/install/windowsinstall/                       |

Confirm with:
```bash
node -v && firebase --version && gcloud --version && docker --version
```

## 2. One-time Google Cloud setup (browser, ~5 min)

1. Go to https://console.firebase.google.com → **create / select project**
   `vanniejay-content-studio`.
2. **Authentication → Sign-in method** → enable **Email/Password** + **Google**.
3. **Project settings → General → Your apps** → add a **Web app** → copy the
   config (apiKey, authDomain, projectId, storageBucket, senderId, appId).
4. **Project settings → Service accounts → Generate new private key** → save
   the JSON as `keys/firebase-admin.json` (already in `.gitignore`).
5. Go to https://aistudio.google.com/app/apikey → copy your **Gemini API key**.
6. Make sure billing is attached to the GCP project (Cloud Run requires it).

## 3. Run the deploy script

From the project root:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1
```

The script will:
1. Verify the four tools are installed.
2. Run `firebase login` + `gcloud auth login` (browser-paste URLs the script
   prints for you).
3. Create / select the project and enable required services.
4. Prompt you for the Web-app config + Gemini key + service-account JSON path.
5. Generate an `ENCRYPTION_KEY` for you.
6. Mirror secrets to **GCP Secret Manager** and grant Cloud Run access.
7. `firebase deploy --only firestore:rules,firestore:indexes`.
8. `gcloud builds submit --config=cloudbuild.yaml` (Cloud Build → Cloud Run +
   Firebase Hosting).
9. Attach runtime env + `--set-secrets` to the Cloud Run service.
10. Optionally map a custom domain.
11. Smoke-test `/api/health` + `/auth/signin` against the live URL.

The script is **idempotent** — re-running it updates the same project.

## 4. After deploy

- Open the printed Cloud Run URL. First sign-up becomes workspace owner.
- In the Firebase Console → **Authentication → Users** you can disable / promote
  users; the firestore.rules already enforce the role matrix.
- To roll back, redeploy the previous Cloud Build: `gcloud run services
  update-traffic $SERVICE --to-revisions=<previous-revision> --region=$REGION`.

## 5. CI on push to main (optional)

`.github/workflows/ci.yml` already runs typecheck + lint + build on every PR.
For deploy-on-merge, set up **Workload Identity Federation** between GitHub
and your GCP project (no stored JSON keys), then add a deploy job to the CI
workflow that runs `gcloud builds submit --config=cloudbuild.yaml`. Full
instructions: https://github.com/google-github-actions/auth#workload-identity-federation.

## 6. Local development

```bash
npm install
npm run dev               # http://localhost:3000
npm run typecheck         # 0 errors
npm run lint              # 0 errors
npm run build             # 9 routes
```

Demo mode (no Firebase/Gemini required) auto-activates when `.env.local` is
absent — perfect for UI iteration.

## 7. What lives where

| Concern          | File / path                                |
|------------------|--------------------------------------------|
| Server container | `Dockerfile` + `.dockerignore`             |
| GCP build/deploy | `cloudbuild.yaml`                          |
| Firebase hosting | `firebase.json` + `.firebaserc`            |
| Security rules   | `firestore.rules`                          |
| Env template     | `.env.example`                             |
| CI               | `.github/workflows/ci.yml`                 |
| Deploy runner    | `scripts/deploy.ps1`                       |
| Resume log       | `IMPLEMENTATION_PROGRESS.md`               |
