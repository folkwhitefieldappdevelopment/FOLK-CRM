
# Transfer & Migration Guide

Follow these steps to move the FOLK CRM to a new development environment like **Cursor** or **Google Project IDX**.

## 1. Local Download (Zip)
If you want a single file backup:
1. Open the **Terminal** in Firebase Studio.
2. Run: `zip -r project.zip . -x "node_modules/*" ".next/*" ".git/*"`
3. Right-click `project.zip` in the sidebar and select **Download**.

## 2. GitHub Upload (Recommended)
To keep your code synced and versions tracked:
1. Create a repository on [GitHub](https://github.com/new).
2. Open the **Terminal** and run:
   ```bash
   # Fix existing locks and re-init
   rm -f .git/config.lock
   git init
   git add .
   git commit -m "Initial commit from Studio"
   
   # Link to your repo (replace with your URL)
   git remote add origin https://github.com/yourusername/your-repo-name.git
   git branch -M main
   git push -u origin main
   ```

## 3. Setting up in Cursor / VS Code
1. **Extract** your zip file OR `git clone` your repo.
2. **Environment Variables**: Create a `.env.local` file. Copy credentials from Firebase Console (Project Settings).
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyAOff0...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=spiritual-gemv1-39818720-c204b.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=spiritual-gemv1-39818720-c204b
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=spiritual-gemv1-39818720-c204b.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1032880923980
   NEXT_PUBLIC_FIREBASE_APP_ID=1:1032880923980:web:2459f3aa48a8f4034bdbe9
   ```
3. **Install**: Run `npm install`.
4. **Dev**: Run `npm run dev`.

## 4. Troubleshooting Git Lock
If you see `failed to write new configuration file .git/config.lock`:
- Run `rm -rf .git` to start over with a fresh Git history.
- Run `git init` and follow the steps in Section 2.
