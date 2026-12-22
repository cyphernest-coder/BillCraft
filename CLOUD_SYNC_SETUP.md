# Optional Cross-Device Cloud Sync (Firebase Firestore — Free Tier)

BillCraft works **100% locally in your browser** by default. If you want your invoices, clients, products, time logs, and GST reports to sync automatically across your **phone, tablet, and laptop**, enable Cloud Firestore on your existing Firebase project (`billcraft-b1368`) in **2 minutes**:

## Step 1 — Create Firestore Database
1. Open [Firebase Console](https://console.firebase.google.com/) → select **`billcraft-b1368`**.
2. Go to **Build → Firestore Database → Create database**.
3. Choose **Start in production mode** and pick the nearest location (e.g. `asia-south1` Mumbai for India).

## Step 2 — Add Per-User Security Rules
In **Firestore Database → Rules**, replace the rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/workspaces/{bizId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId
        && request.auth.token.email_verified == true;
    }
  }
}
```

Click **Publish**. These rules ensure **only the signed-in owner** can read or write their own business workspace.

## Step 3 — Turn On Cloud Sync Inside BillCraft
1. Sign in with **Google** or **Cloud Email/Password** on BillCraft.
2. Open **Settings → Cloud Sync (Firebase Firestore)**.
3. Click **Sync Now (Push / Pull)** or turn on **Auto-Sync**.

## Honest Notes & Limits (Spark Free Tier)
- **Prerequisite:** Cloud Sync only activates once **Cloud Firestore** and the security rules above are published in Firebase Console for project `billcraft-b1368`. If Firestore is not yet enabled or rules deny access, BillCraft reports a friendly error and keeps all data safely in `localStorage`.
- **Verified accounts only:** `canUseCloudSync()` requires either **Google Sign-In** or a **verified Cloud Email/Password** account (`email_verified == true`).
- Free tier includes **1 GiB storage**, **50,000 reads/day**, and **20,000 writes/day** — plenty for hundreds of small businesses.
- Each business workspace syncs as a single document (`users/{uid}/workspaces/{bizId}`, **900 KB client-side safety cap** under Firestore's 1 MB limit). Keep uploaded logos/signatures small (< 200 KB) or continue using JSON v2.0 backups for huge archives.
- Always keep periodic **Export Full Backup (.json)** copies for extra safety.
