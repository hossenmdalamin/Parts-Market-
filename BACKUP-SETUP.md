# Parts Market — Free encrypted backup setup

This repository includes a scheduled GitHub Actions backup. It creates encrypted database dumps and stores the encrypted artifact for 7 days. No database password or encryption passphrase belongs in source code.

## One-time setup (Android-friendly)

1. Open the Parts Market repository on GitHub.
2. Open **Settings → Secrets and variables → Actions → New repository secret**.
3. Add **SUPABASE_DB_URL**. In Supabase, open the project **Connect** panel and copy the **Session pooler** connection string. GitHub-hosted runners use IPv4, so prefer the Session pooler rather than the direct database hostname. Replace its password placeholder before saving. URL-encode special characters in the password if required.
4. Add **BACKUP_ENCRYPTION_PASSPHRASE**. Use a long, random passphrase (at least 32 characters) and keep a separate copy somewhere private and safe. Never send it in ChatGPT or commit it to GitHub.
5. Open **Actions → Encrypted Supabase Backups → Run workflow** to test the first backup. After that, it runs daily at 21:00 UTC (03:00 Bangladesh time).

## Download and decrypt

- Open the successful workflow run in GitHub Actions and download its encrypted artifact within 7 days.
- On Android, Termux can decrypt and extract it. Install GnuPG and tar with `pkg install gnupg tar`.
- In Termux, go to the downloaded file's folder and run:

```sh
read -s BACKUP_PASSPHRASE
export BACKUP_PASSPHRASE
printf '%s' "$BACKUP_PASSPHRASE" | gpg --batch --yes --pinentry-mode loopback \
  --passphrase-fd 0 --decrypt --output parts-market-backup.tar.gz \
  parts-market-backup.tar.gz.gpg
unset BACKUP_PASSPHRASE
tar -tzf parts-market-backup.tar.gz
```

Keep the passphrase separate from the encrypted artifact. If the passphrase is lost, the encrypted backup cannot be recovered.

## Important coverage limits

- The encrypted archive includes PostgreSQL roles, schema and table data. It can contain customer names, phone numbers, addresses and order information, so keep the artifact and passphrase private.
- Supabase Storage file objects (for example, product photos) are **not** included in a database dump. Export the `product-images` bucket separately from Supabase Storage and keep those files in a second safe location.
- GitHub artifact retention is 7 days. Download a copy regularly; this workflow is not long-term archival storage.
- This backup does not change production data and does not run database migrations.
