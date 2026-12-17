# MOBILIX Judging Portal Security Review

## Current assessment

The Firebase web configuration and frontend source are public by design. They do
not contain Firebase Authentication passwords. Firestore Security Rules are the
authorization boundary; hiding collection paths or client code would not secure
the database.

- Changing `localStorage` role markers does not grant Firebase access. Admin and
  judge roles are checked against Firestore documents, and the rules repeat
  those checks.
- Active judges can directly submit their own canonical evaluation for any
  eligible checked-in team at a stage they are assigned to, while that stage is
  open. They cannot update an evaluation document; they can delete and resubmit
  only their own evaluation while the stage remains open.
- Admins can read evaluations, but the rules do not allow them to create,
  update, or delete evaluation documents.
- `config/publicEvent` is intentionally readable without authentication for the
  public event page. Other protected collections require an authenticated
  provisioned Admin or active Judge.
- Firestore Auth passwords are not stored in the frontend or Firestore by this
  application. Judge profile writes now have an allowlist that excludes
  password/secret fields. Remove any credentials manually placed in Firestore
  documents; rules cannot redact fields already stored in readable documents.

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟠 HIGH | `app.js`, `Old/app.js`, `firestore.rules` | `app.js:256-285`; `Old/app.js:224-227`; `firestore.rules:206-211` | Existing judge accounts created with the former deterministic `realadminXX` passcodes may still use those passwords. New judge accounts use random one-time passwords; rotate legacy judge passwords immediately. | 9/10 |
| 2 | 🟡 MEDIUM | `firestore.rules` | `firestore.rules:34-41` | A missing or invalid judge stage assignment previously defaulted to access to both stages. The current local rules now fail closed and accept only explicit `Both`, `Stage 1`, or `Stage 2`. | 8/10 |
| 3 | 🟡 MEDIUM | `firestore.rules` | `firestore.rules:101-107` | A missing Stage 1 check-in field previously counted as checked in. The current local rules now require an explicit `true`. | 8/10 |

## Local hardening

- Session age is capped at one hour in the rules.
- Role checks include active Judge status and a per-account `sessionValidAfter`
  revocation timestamp.
- Scores have a fixed schema, rubric-specific score bounds, canonical
  judge/team/stage IDs, and a checked-in/open-stage requirement.
- Evaluation updates are denied. Evaluation creation and deletion are limited
  to the owning active Judge, assigned stage, and open stage.
- Judge-readable documents/configuration are limited; admin settings remain
  Admin-only.
- Public event data is separated into `config/publicEvent`, and judge scoring
  controls into `config/judging`.
- The prior `Old/` source is redirected away by the Pages `_redirects` file.

## Deploy immediately

From the project directory, after authenticating the Firebase CLI:

```sh
firebase login
firebase deploy --only firestore:rules --project mobilix-app-exhibition-fa26
```

`firebase.json` maps the deployment to `firestore.rules`. Alternatively, in
Firebase Console open **Firestore Database → Rules**, paste the contents of
`firestore.rules`, then select **Publish**. Confirm the Rules page shows the
published version before relying on it.

After deployment, sign in once as Admin so the app can initialize/migrate the
separate `config/judging` and `config/publicEvent` documents. Stage 1 starts
closed; an Admin must open Stage 1 in the dashboard before judges can submit
scores.

## Rotate credentials and verify settings

1. Change every Judge password that may have been created with the old
   `realadminXX` scheme. For immediate invalidation, set that Judge document's
   `sessionValidAfter` to the current timestamp after changing the password.
2. Rotate Admin passwords too if they were default, shared, reused, or exposed.
   Apply the same `sessionValidAfter` update when changing an Admin password
   outside the portal.
3. In Firebase App Check, register the web app with its reCAPTCHA provider,
   verify valid traffic, then enable Firestore enforcement. Do not enable
   enforcement until the deployed app is successfully obtaining App Check
   tokens.
4. Restrict the Firebase browser API key to the production Cloudflare Pages
   hostname and required APIs. The key is public; restrictions reduce misuse.
5. Test Admin sign-in, Judge sign-in, score submission/deletion while a stage is
   open, and denied writes while it is closed.

The rules have not been deployed from this workspace. The local Firebase CLI
requires a newer Node.js than the available Node 18 runtime, so the rules have
not been emulator-compiled here. Firebase Console validates rules when they are
published.
