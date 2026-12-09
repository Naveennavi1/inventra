# Inventra

Inventra is a retail inventory and point of sale application. It combines a React dashboard with a FastAPI backend for managing products, stock, suppliers, purchases, sales, and business reports.

## Features

- Point of sale checkout with Google Pay, PhonePe, credit card, and cash payment method recording
- Daily sales and collections reports, including totals by payment method
- Product, category, and supplier catalogue pages
- Inventory adjustments, low stock and reorder alerts, slow moving stock, and expiry alerts
- Purchase receiving that adds received quantities to inventory
- Sales history, dashboards, analytics, and account details
- JWT based login and role-aware API access

Payment method selection is recorded on the sale. The application does not initiate or verify transactions with Google Pay, PhonePe, or card providers.

## Technology

- Frontend: React, Vite, React Router, Axios
- Backend: FastAPI, SQLAlchemy, Pydantic
- Database: configured through SQLAlchemy's `DATABASE_URL`

## Project layout

```text
app/                 FastAPI routers, models, schemas, and services
frontend/            React and Vite application
main.py              FastAPI application entry point
create_admin.py      Interactive administrator account setup
reset_admin.py       Interactive administrator password reset
```

## Requirements

- Python and pip
- Node.js and npm
- A database driver compatible with the `DATABASE_URL`; the monthly sales query uses `YEAR` and `MONTH` SQL functions

## Configure the backend

Create a `.env` file in the project root. Set values for the database connection and a private signing key:

```env
DATABASE_URL=your-sqlalchemy-database-connection-url
SECRET_KEY=replace-with-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Keep `.env` and database credentials private. Do not commit them to GitHub.

Create and activate a virtual environment, then install the backend packages:

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

macOS or Linux:

```bash
source .venv/bin/activate
```

Install the application dependencies and the database driver that matches `DATABASE_URL`:

```bash
pip install fastapi uvicorn sqlalchemy pydantic-settings python-jose "pwdlib[argon2]" python-multipart email-validator
```

Start the API from the project root:

```bash
uvicorn main:app --reload
```

The API is available at `http://127.0.0.1:8000`. Interactive API documentation is at `http://127.0.0.1:8000/docs`.

On startup, the application creates missing database tables and adds the `payment_method` column to an existing sales table when needed. For production, use a managed migration process and back up the database before schema changes.

## Create an administrator

With the backend environment configured and the database available, run:

```bash
python create_admin.py
```

The script prompts for an administrator username, email, and password. New accounts created through the registration API receive the staff role.

## Run the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. The frontend API client currently connects to `http://127.0.0.1:8000`, so start the backend as well.

Useful frontend commands:

```bash
npm run build
npm run lint
```

## Main API areas

- `/auth` — registration, login, and current account
- `/products`, `/categories`, `/suppliers` — catalogue data
- `/inventory`, `/reorder`, `/dead-stock`, `/expiry` — stock levels and alerts
- `/purchases` — received purchases and inventory updates
- `/sales` — completed sales and payment methods
- `/analytics` — sales summaries and daily collections by payment method

