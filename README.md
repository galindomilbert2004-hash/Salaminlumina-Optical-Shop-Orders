 SalaminLumina: Optical Shop Orders

Developer: Milbert Galindo (BSIT-3A)  
Users: Optometrist, Front desk

 The problem in my own words

An optical shop in Sta. Lumina currently uses index cards to store patients' eye prescriptions. This makes it difficult for the optometrist and front desk staff to find previous prescription records when patients return. Customers also need to repeatedly contact the shop to ask if their eyeglasses are ready for pickup. SalaminLumina will solve these problems by organizing patient information, keeping prescription history, managing eyeglass orders, and tracking customer payments and remaining balances.

## Roles

| Role | What they can do |
|---|---|
| Optometrist | Log in, view patient records, create new eye prescriptions, view prescription history, and update or delete prescriptions. |
| Front desk | Log in, create, view, update and delete patient records; view prescriptions and prescription history; manage eyeglass orders and payments; and check orders ready for pickup with their remaining balances. |

## Resources (my database tables)

| Resource | Fields |
|---|---|
| Users | id, username, password, role |
| Patients | id, patient_code, first_name, last_name, phone, address, created_at |
| Eye Prescriptions | id, patient_id, optometrist_id, left_sphere, left_cylinder, left_axis, right_sphere, right_cylinder, right_axis, pd, notes, created_at |
| Eyeglass Orders | id, patient_id, prescription_id, order_date, due_date, total_amount, status |
| Payments | id, order_id, amount, payment_date, payment_method |
| Order Items | id, order_id, item_name, quantity, unit_price |

## Key feature

SalaminLumina will provide a complete prescription history for each patient and a list of eyeglass orders that are ready for pickup, including the remaining balance. These features must be validated on the PHP backend because users could bypass frontend restrictions and send requests directly to the API.

## Rules (who can do what)

1. Only authenticated users can access protected system resources.
2. Only optometrists can create, update, or delete eye prescriptions.
3. Front desk staff can view prescriptions and prescription history but cannot create, update, or delete prescriptions.
4. Only front desk staff can create, view, update, and delete patient records.
5. Only front desk staff can manage eyeglass orders and payments.
6. Every eye prescription must belong to an existing patient.
7. Every eyeglass order must belong to an existing patient.
8. An order must satisfy the required conditions before its status can be changed to ready for pickup.
9. A payment cannot exceed the remaining balance of an eyeglass order.
10. The remaining balance is calculated by subtracting the total payments from the total order amount.
11. User passwords must be securely hashed before being stored in the database.
12. All database operations must use prepared statements to prevent SQL injection.
13. Main resource lists must support searching or filtering and pagination when records exceed 20.
