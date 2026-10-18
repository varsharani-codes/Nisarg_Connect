# NisargConnect: Supabase SQL Architecture & Runbook Index

**Target Environment:** `https://<your-project-id>.supabase.co`  
**Database Engine:** PostgreSQL 15+ (with PostgREST & Supabase Storage)  
**Security Standard:** Strict Row Level Security (RLS) on all public tables  

---

## 1. Master SQL Index & Beginner-Friendly Numbering

All SQL queries in your Supabase SQL Editor and local project follow this exact 00–08 numbered order:

| Number & Title | Purpose | Operation Type | Safety Classification |
| :--- | :--- | :--- | :--- |
| **`00 - START HERE - SQL INDEX`** | Directory guide and recommended workflow | **READ-ONLY** | 100% Safe (Informational query) |
| **`01 - Inspect Database`** | Complete multi-table diagnostic health check | **READ-ONLY** | 100% Safe (SELECT catalog queries) |
| **`02 - Verify Tables and Columns`** | Checklist of all 10 tables, column definitions & data types | **READ-ONLY** | 100% Safe (SELECT catalog queries) |
| **`03 - Verify RLS and Policies`** | Verification of Row Level Security and permission policies | **READ-ONLY** | 100% Safe (SELECT catalog queries) |
| **`04 - Verify Storage Buckets`** | Check storage bucket availability (avatars, posts, images) | **READ-ONLY** | 100% Safe (Assumes storage schema) |
| **`05 - Schema Reference - DO NOT RUN ON LIVE DB`** | Full architectural blueprint for reference & fresh setups | **REFERENCE-ONLY** | **DO NOT RUN ON LIVE DB** |
| **`06 - Repair Existing Database - REVIEW BEFORE RUNNING`** | Non-destructive database repair and column alignment | **SCHEMA/DATA CHANGE** | **REVIEW BEFORE RUNNING** (Requires approval & backup) |
| **`07 - Storage Setup - REVIEW BEFORE RUNNING`** | Provisions image storage buckets and access rules | **SCHEMA/DATA CHANGE** | **REVIEW BEFORE RUNNING** (Targets storage only) |
| **`08 - Verify Database After Changes`** | Final post-migration validation checklist (PASS/FAIL) | **READ-ONLY** | 100% Safe (SELECT catalog queries) |

---

## 2. Complete Inventory of Saved Queries

### Query 00: `00_START_HERE_SQL_INDEX.sql`
- **Purpose:** A beginner-friendly directory and workflow guide.
- **Type:** **READ-ONLY / Informational**.
- **When to use:** Open this whenever you open Supabase SQL Editor to see which query to run next.
- **Safety:** 100% safe. Cannot alter data, schema, or permissions.

### Query 01: `01_INSPECT_DATABASE.sql` (or `01_Inspect_Database.sql`)
- **Purpose:** Gives you a complete high-level health check of your database in one run.
- **Type:** **READ-ONLY INSPECTION**.
- **When to use:** Run first before making any changes, or whenever checking live tables and columns.
- **Safety:** 100% safe. Runs SELECT queries against tables and metadata.

### Query 02: `01_VERIFY_TABLES_AND_COLUMNS.sql` (or `02_Verify_Tables_and_Columns.sql`)
- **Purpose:** Checks that all 10 core tables exist and verifies column definitions and types.
- **Type:** **READ-ONLY INSPECTION**.
- **When to use:** Verify specific column names (e.g., verifying `comments.author_id` vs `comments.user_id`).
- **Safety:** 100% safe.

### Query 03: `01_VERIFY_RLS_AND_POLICIES.sql` (or `03_Verify_RLS_and_Policies.sql`)
- **Purpose:** Inspects table security status (`rowsecurity = true`) and lists all active security rules.
- **Type:** **READ-ONLY INSPECTION**.
- **When to use:** Confirm that tables have Row Level Security enabled and inspect rule coverage across all 10 tables.
- **Safety:** 100% safe.

### Query 04: `01_VERIFY_STORAGE_BUCKETS.sql` (or `04_Verify_Storage_Buckets.sql`)
- **Purpose:** Checks whether the storage buckets (`avatars`, `posts`, `images`) exist and are public.
- **Type:** **READ-ONLY INSPECTION**.
- **When to use:** Check whether storage is configured before testing image uploads.
- **Safety:** 100% safe. Assumes `storage.buckets` metadata exists.

### Query 05: `02_SCHEMA_REFERENCE.sql` (or `05_Schema_Reference_DO_NOT_RUN_ON_LIVE_DB.sql`)
- **Purpose:** Complete architectural blueprint for the entire NisargConnect database.
- **Type:** **REFERENCE-ONLY / DOCUMENTATION**.
- **When to use:** Open to study table relationships or when initializing a brand-new empty database from scratch.
- **Safety:** **DO NOT run blindly on your live database!** Your database already has live users and tables.

### Query 06: `03_REPAIR_EXISTING_DATABASE.sql` (or `06_Repair_Existing_Database_REVIEW_BEFORE_RUNNING.sql`)
- **Purpose:** Non-destructive repair and hardening script designed for databases with live data.
- **Type:** **SCHEMA/DATA CHANGE — REVIEW BEFORE RUNNING**.
- **When to use:** Only when diagnostic checks confirm missing columns, tables, or broken policies, and after taking a backup.
- **Safety:** Additive only. **NEVER drops tables, NEVER drops columns, NEVER deletes user data.**

### Query 07: `04_STORAGE_SETUP_AND_VERIFICATION.sql` (or `07_Storage_Setup_REVIEW_BEFORE_RUNNING.sql`)
- **Purpose:** Dedicated script to provision `avatars`, `posts`, and `images` buckets and configure upload policies.
- **Type:** **SCHEMA/DATA CHANGE — REVIEW BEFORE RUNNING**.
- **When to use:** Run when Query 04 reports that buckets are missing.
- **Safety:** Targets storage metadata only. Requires review before execution.

### Query 08: `05_VERIFY_DATABASE_AFTER_CHANGES.sql` (or `08_Verify_Database_After_Changes.sql`)
- **Purpose:** Post-migration validation checklist that outputs clear PASS/FAIL statuses.
- **Type:** **READ-ONLY INSPECTION**.
- **When to use:** Run immediately after applying Query 06 or Query 07 to confirm success.
- **Safety:** 100% safe.

---

## 3. Recommended 6-Step Workflow

```mermaid
flowchart TD
    Step1["1. Run '01 - Inspect Database'"] --> Step2["2. Run '02 - Verify Tables and Columns'"]
    Step2 --> Step3["3. Run '03 - Verify RLS' & '04 - Verify Storage'"]
    Step3 --> Step4{"Are any buckets or<br/>policies missing?"}
    Step4 -- "Only Storage Buckets Missing" --> Step5A["4A. Review & Run '07 - Storage Setup'"]
    Step4 -- "Full Database Alignment Needed" --> Step5B["4B. Review & Run '06 - Repair Existing Database'"]
    Step4 -- "Everything already PASS" --> Step6["6. Database is 100% Healthy!"]
    Step5A --> Step5C["5. Run '08 - Verify Database After Changes'"]
    Step5B --> Step5C
    Step5C --> Step6
```

1. **Step 1:** Run `01 - Inspect Database` to see live tables, columns, and bucket status.
2. **Step 2:** Run `02 - Verify Tables and Columns` to check that all 10 core tables and fields exist.
3. **Step 3:** Run `03 - Verify RLS and Policies` and `04 - Verify Storage Buckets`.
4. **Step 4:** Review the repair or setup SQL **only** if a real problem is confirmed by your checks.
5. **Step 5:** Run a database-changing script (`07` or `06`) **only after you have reviewed its SQL and obtained approval**.
6. **Step 6:** Run `08 - Verify Database After Changes` to confirm that all checks report `PASS`.

---

## 4. Recommended Supabase Folder Organization

Organize your saved queries into these standard Supabase Studio folders:

```
📁 Supabase SQL Editor
│
├── 📁 00 - START HERE
│   └── 📄 00 - START HERE - SQL INDEX       (Guide & directory comments)
│
├── 📁 01 - DATABASE CHECKS
│   ├── 📄 01 - Inspect Database             (From 01_INSPECT_DATABASE.sql)
│   ├── 📄 02 - Verify Tables and Columns    (From 01_VERIFY_TABLES_AND_COLUMNS.sql)
│   ├── 📄 03 - Verify RLS and Policies      (From 01_VERIFY_RLS_AND_POLICIES.sql)
│   └── 📄 04 - Verify Storage Buckets       (From 01_VERIFY_STORAGE_BUCKETS.sql)
│
├── 📁 02 - SCHEMA & MIGRATIONS
│   ├── 📄 05 - Schema Reference             (From 02_SCHEMA_REFERENCE.sql - REFERENCE ONLY)
│   ├── 📄 Archive: Phase 1                  (Existing saved query - Leave untouched)
│   ├── 📄 Archive: Phase 4                  (Existing saved query - Leave untouched)
│   └── 📄 Archive: Phase 5                  (Existing saved query - Leave untouched)
│
├── 📁 03 - DATABASE REPAIRS
│   └── 📄 06 - Repair Existing Database     (From 03_REPAIR_EXISTING_DATABASE.sql - REVIEW BEFORE RUNNING)
│
├── 📁 04 - STORAGE & UPLOADS
│   └── 📄 07 - Storage Setup                (From 04_STORAGE_SETUP_AND_VERIFICATION.sql - REVIEW BEFORE RUNNING)
│
└── 📁 05 - FINAL VERIFICATION
    └── 📄 08 - Verify Database After Changes(From 05_VERIFY_DATABASE_AFTER_CHANGES.sql)
```

---

## 5. How to Keep Your Supabase SQL Editor Clean in the Future

1. **Always Check the Engine Dropdown:** Ensure the dropdown in Supabase SQL Editor says **Database**, never Logs Explorer.
2. **Never Save Unnamed Tabs:** Name each query tab immediately with its number prefix (`00`, `01`, `02`, etc.).
3. **Keep Inspection Tabs Saved Permanently:** Leave queries `00`, `01`, `04`, and `08` saved permanently for quick 1-click health checks.
4. **Idempotence by Default:** Every script in this organized set uses `IF NOT EXISTS`, `ON CONFLICT DO UPDATE`, and `DROP POLICY IF EXISTS`, preventing crashes or duplicate object errors.
