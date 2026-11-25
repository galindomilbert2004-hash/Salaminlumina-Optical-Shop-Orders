# My system: SalaminLumina: Optical Shop Orders

**Developer:** Milbert Galindo (BSIT-3A)

<<<<<<< HEAD:README.md
### The problem in my own words

The optical shop in Sta. Lumina currently uses index cards to keep patients' eye prescription records. This makes it difficult for the staff to find previous prescriptions when patients return, and customers have to contact the shop repeatedly to ask about their eyeglass orders. My system will organize patient records, store prescription history, and help staff monitor orders that are ready for pickup and their remaining balances.
=======
| Branch | Goes live at | Who controls it |
|---|---|---|
| `dev` | **Staging**: `https://SUBDOMAIN-dev.aws-deployhost.online` | You. Push anytime; it updates automatically within ~10 minutes. |
| `main` | **Production**: `https://SUBDOMAIN.aws-deployhost.online` | The PM. Changes arrive by pull request and go live when the PM releases them. |

Your SUBDOMAIN, project status and deploy history: **https://aws-deployhost.online**
Your deploy log and PHP errors: the **private log link** your instructor sends you (don't share it).
>>>>>>> 2310b845a458b26c19b2b85d68e5dcd0820db30f:STUDENT-GUIDE.md

### Roles

<<<<<<< HEAD:README.md
| Role | What they can do |
=======
## 1. Folder layout (don't rename these)

```
frontend/            React app (Vite)
  src/               your React code
  dist/              BUILT app. You must commit this!
api/                 your PHP files (one file per resource, e.g. notes.php)
  db.php             database connection + helpers (require it in every API file)
database.sql         your tables + sample data
```

## 2. First-time setup on your laptop (XAMPP)

1. Clone the repo **into XAMPP's htdocs**:
   - Windows: `C:\xampp\htdocs\`
   - Mac: `/Applications/XAMPP/xamppfiles/htdocs/`
   ```bash
   git clone https://github.com/mit-adrian/YOUR-REPO.git
   cd YOUR-REPO
   git checkout dev
   ```
2. Start **Apache** and **MySQL** in XAMPP.
3. In **phpMyAdmin** (http://localhost/phpmyadmin): create a database named `it304_local`, then **Import** `database.sql`.
4. Copy `api/config.local.example.php` to `api/config.local.php`. Edit it only if your MySQL password isn't empty.
5. Check the API: open `http://localhost/YOUR-REPO/api/health.php`. You should see `"db":"ok"`.
6. Run the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open the link it shows (usually http://localhost:5173). The example Notes app should load.

## 3. Daily workflow

```bash
git checkout dev            # always work on dev
# ...code...
cd frontend && npm run build && cd ..     # REQUIRED before every push
git add .
git commit -m "Add request form"
git push
```
Within ~10 minutes your **staging** link shows the new version. Test it there.

### Ready for the PM to review?
1. On GitHub: **Pull requests → New pull request → base: `main` ← compare: `dev`**
2. Fill in the checklist and click **Create pull request**.
3. The PM reviews it. If there are comments, fix them on `dev` and push; the PR updates by itself.
4. After approval and merge, the PM **releases** it to production.

## 4. Rules that make deployment work

- **Always build before pushing:** `npm run build` inside `frontend/`, then commit `frontend/dist`. No `dist` means a failed deploy.
- **Call your API with relative paths only:** `fetch('/api/requests.php')` or use `api.get('requests.php')` from `src/api.js`.
  Never write `http://localhost/...` in React code.
- **Start every PHP file in `api/` with** `require __DIR__ . '/db.php';` and use `db()` for queries.
  Always use **prepared statements**: `db()->prepare('... WHERE id = ?')->execute([$id])`.
- **Put every table and sample row in `database.sql`.**
  - No `CREATE DATABASE` and no `USE` lines; the server picks your database.
  - When `database.sql` changes, the server **resets your tables** and imports it again.
- **Never commit passwords.** `api/config.local.php` is already in `.gitignore`. On the server, a separate config is provided for you.
- **React Router works:** any non-file URL serves `index.html`.
- **Store passwords with** `password_hash()` / `password_verify()`, never as plain text.

## 5. When something breaks

| Symptom | Where to look / fix |
>>>>>>> 2310b845a458b26c19b2b85d68e5dcd0820db30f:STUDENT-GUIDE.md
|---|---|
| Optometrist | Manage eye prescriptions, view patient records and prescription history, and access eyeglass orders. |
| Front desk | Manage patient information, create and update eyeglass orders, record payments, and view prescriptions without editing them. |

### Resources (my database tables)

| Resource | Fields |
|---|---|
| Patients | id, first_name, last_name, date_of_birth, sex, phone, address, created_at |
| Eye Prescriptions | id, patient_id, optometrist_id, right_sphere, right_cylinder, right_axis, left_sphere, left_cylinder, left_axis, pd, prescription_date, notes |
| Eyeglass Orders | id, patient_id, prescription_id, frame_description, lens_type, order_date, due_date, status, total_amount, amount_paid, balance_due |
| Users | id, full_name, username, password_hash, role, created_at |
| Payments | id, order_id, amount, payment_date, payment_method |

### Key feature

The system will provide a prescription history for every patient and a list of eyeglass orders that are ready for pickup, including their remaining balances. These features must be checked in PHP to ensure that users can only access or perform actions allowed by their assigned roles, and that the displayed order balances are based on actual payment records.

### Rules (who can do what)

- Only the optometrist can create, edit, or delete eye prescriptions. Front desk staff can only view prescription records.
- Both the optometrist and front desk staff can view patient information, but only authenticated users can access the system.
- Front desk staff can create, update, and manage patient records, eyeglass orders, and payments.
- Every PHP API endpoint must verify the logged-in user's role before allowing restricted actions.
- The system must display the correct remaining balance for each order and show only orders marked as ready for pickup in the ready-orders list.