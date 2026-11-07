# My system: SalaminLumina: Optical Shop Orders

**Developer:** Milbert Galindo (BSIT-3A)

### The problem in my own words

The optical shop in Sta. Lumina currently uses index cards to keep patients' eye prescription records. This makes it difficult for the staff to find previous prescriptions when patients return, and customers have to contact the shop repeatedly to ask about their eyeglass orders. My system will organize patient records, store prescription history, and help staff monitor orders that are ready for pickup and their remaining balances.

### Roles

| Role | What they can do |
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