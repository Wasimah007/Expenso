# 💰 Expenso — Expense Management System

A full-stack expense management platform with **React** (Vite) frontend and **Django REST Framework** backend, using **MySQL** as database and **Microsoft Azure AD** for SSO authentication.

---

## 🎨 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, React Router v6, Axios |
| Backend | Django 5, Django REST Framework |
| Database | MySQL 8+ |
| Auth | JWT (SimpleJWT) + Azure AD OAuth2 |
| Styling | Custom CSS (Cyan + White theme) |

---

## 📁 Project Structure

```
expenso/
├── frontend/                  # React app (Vite)
│   ├── src/
│   │   ├── App.jsx            # Root + router
│   │   ├── main.jsx           # Entry point
│   │   ├── index.css          # Global styles (Cyan/White theme)
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # JWT + Azure AD auth state
│   │   ├── utils/
│   │   │   └── api.js            # Axios instance + interceptors
│   │   ├── components/
│   │   │   ├── Layout.jsx        # Navbar + page shell
│   │   │   └── AddExpenseModal.jsx
│   │   └── pages/
│   │       ├── Login.jsx         # Email/password + Microsoft SSO
│   │       ├── Home.jsx          # Dashboard with stats + charts
│   │       ├── Approvals.jsx     # Manager approval workflow
│   │       ├── MyTeam.jsx        # Team members + disputes
│   │       └── Profile.jsx       # Settings + notifications
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
└── backend/                   # Django app
    ├── manage.py
    ├── requirements.txt
    ├── .env.example
    ├── expenso_project/
    │   ├── settings.py        # MySQL, JWT, CORS, Azure AD config
    │   └── urls.py
    └── expenso_app/
        ├── models.py          # User, Expense, Dispute, Approval
        ├── serializers.py
        ├── views.py           # All API endpoints + Azure callback
        ├── urls.py            # URL routing
        ├── admin.py           # Django admin registration
        └── management/
            └── commands/
                └── seed_data.py   # Demo users + categories
```

---

## ⚙️ Setup Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+
- MySQL 8+
- Azure AD App Registration (for SSO)

---

### 1. MySQL Database Setup

```sql
CREATE DATABASE expenso_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'expenso_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON expenso_db.* TO 'expenso_user'@'localhost';
FLUSH PRIVILEGES;
```

---

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your MySQL credentials and Azure AD details

# Run migrations
python manage.py makemigrations
python manage.py migrate

# Seed demo data
python manage.py seed_data

# Create superuser (optional)
python manage.py createsuperuser

# Start server
python manage.py runserver
```

Backend runs at: **http://localhost:8000**
Django Admin: **http://localhost:8000/admin**

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit VITE_API_URL if backend runs on a different port

# Start dev server
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

### 4. Azure AD Configuration

1. Go to **Azure Portal → Azure Active Directory → App Registrations**
2. Click **New Registration**
   - Name: `Expenso`
   - Supported account types: Single tenant (or Multi)
   - Redirect URI: `http://localhost:8000/api/auth/azure/callback/` (Web)
3. After creation, note:
   - **Application (client) ID** → `AZURE_AD_CLIENT_ID`
   - **Directory (tenant) ID** → `AZURE_AD_TENANT_ID`
4. Go to **Certificates & Secrets → New client secret** → copy value → `AZURE_AD_CLIENT_SECRET`
5. Go to **API Permissions → Add → Microsoft Graph → Delegated**:
   - `openid`, `profile`, `email`, `User.Read`
6. Update your `backend/.env` with these values

---

## 🔑 Demo Credentials (after seed_data)

| Role | Email | Password |
|---|---|---|
| Manager | waseem.a@kiits.in | Manager@123 |
| Employee | employee@kiits.in | Employee@123 |
| Finance | finance@kiits.in | Finance@123 |

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login/` | Email + password login |
| POST | `/api/auth/token/refresh/` | Refresh JWT token |
| GET | `/api/auth/azure/login/` | Redirect to Azure AD |
| GET | `/api/auth/azure/callback/` | Azure AD OAuth callback |

### Expenses
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/expenses/` | List my expenses (with filters) |
| POST | `/api/expenses/` | Submit new expense |
| GET | `/api/expenses/{id}/` | Get single expense |
| GET | `/api/expenses/stats/` | My dashboard stats |
| GET | `/api/expenses/chart/` | Spending trend data |

### Approvals (Manager)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/approvals/` | Team expense requests |
| GET | `/api/approvals/stats/` | Manager dashboard stats |
| POST | `/api/approvals/{id}/approve/` | Approve expense |
| POST | `/api/approvals/{id}/reject/` | Reject expense |

### Team & Disputes
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/team/` | Team members list |
| GET | `/api/disputes/` | My active disputes |

### Profile
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/profile/` | Get profile |
| PATCH | `/api/profile/` | Update profile + notifications |

---

## 🔐 Approval Workflow

```
Employee submits expense
        ↓
  [Manager Review]
   Approve → status: approved_manager
   Reject  → status: rejected
        ↓
  [Finance Review]
   Approve → status: approved_finance
        ↓
  [Payment Release]
   Paid    → status: paid
```

---

## 🎨 UI Color Theme

| Token | Value | Usage |
|---|---|---|
| `--cyan-500` | `#06b6d4` | Primary buttons, active states |
| `--cyan-50` | `#ecfeff` | Backgrounds, table headers |
| `--cyan-100` | `#cffafe` | Borders, cards |
| `--white` | `#ffffff` | Card backgrounds |
| `--gray-50` | `#f8fafc` | Page background |

---

## 🚀 Production Deployment

```bash
# Backend
python manage.py collectstatic
gunicorn expenso_project.wsgi:application --bind 0.0.0.0:8000

# Frontend
npm run build
# Serve /dist with nginx or any static host
```

Update `.env` for production:
- `DEBUG=False`
- `ALLOWED_HOSTS=yourdomain.com`
- `CORS_ALLOWED_ORIGINS=https://yourdomain.com`
- `AZURE_AD_REDIRECT_URI=https://yourdomain.com/api/auth/azure/callback/`
