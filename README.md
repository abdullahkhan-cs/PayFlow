# PayFlow

A full-stack digital banking application — fund transfers, account management, and transaction processing — built with an **ASP.NET Core 8 Web API** backend and a **React (Vite)** frontend. Simulates the core transactional backbone of a bank, including atomic fund transfers, business rule enforcement, and admin analytics.

---

## Features

- **JWT Authentication** with role-based access control (Admin / Teller / Customer)
- **Account Management** — account creation, balance inquiry, freeze/unfreeze, ownership-scoped access
- **Atomic Fund Transfers** — database-transaction-backed debit/credit, ensuring money is never lost or duplicated mid-transfer
- **Business Rule Enforcement** — minimum balance protection, daily transfer limits, self-transfer prevention
- **Transaction History** — filterable, paginated statement of account activity
- **Admin Dashboard** — daily transaction volume, deposits/withdrawals/transfers totals, flagged high-value transactions, 7-day trend charts
- **PDF Statements** — downloadable account statements via QuestPDF
- **Full customer-facing web app** — Login/Register, account dashboard, transfer with recipient confirmation step, filterable transaction history, admin analytics dashboard with charts

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend Framework | ASP.NET Core 8 Web API |
| ORM | Entity Framework Core |
| Database | SQL Server (LocalDB / SQLEXPRESS) |
| Auth | ASP.NET Core Identity + JWT Bearer |
| PDF Generation | QuestPDF |
| API Docs | Swashbuckle (Swagger) |
| Frontend Framework | React 18 (Vite) |
| Styling | Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Charts | Recharts |
| Icons | Lucide React |

---

## Architecture

Clean/layered architecture on the backend — business logic is fully independent of infrastructure details. The frontend is a fully decoupled SPA that communicates with the API exclusively over HTTP/JSON, the same way a mobile app or third-party client would.

```mermaid
flowchart TB
    subgraph Frontend["payflow-frontend (React)"]
        Pages["Pages<br/>(Login, Dashboard, Transfer,<br/>History, AdminDashboard)"]
        Context["AuthContext<br/>(JWT state)"]
        AxiosClient["axiosClient<br/>(Bearer token interceptor)"]
    end

    subgraph API["PayFlow.API"]
        Controllers["Controllers<br/>(Auth, Accounts,<br/>Transactions, Dashboard)"]
    end

    subgraph Application["PayFlow.Application"]
        Interfaces["Service Interfaces"]
        DTOs["DTOs"]
    end

    subgraph Infrastructure["PayFlow.Infrastructure"]
        Services["Service Implementations<br/>(Account, Transaction,<br/>Dashboard, Statement)"]
        DbContext["ApplicationDbContext<br/>(EF Core)"]
    end

    subgraph Domain["PayFlow.Domain"]
        Entities["Entities & Enums"]
    end

    DB[(SQL Server<br/>PayFlowDb)]

    Pages --> Context
    Pages --> AxiosClient
    AxiosClient -->|HTTPS + JWT| Controllers
    Controllers --> Interfaces
    Services -.implements.-> Interfaces
    Services --> DbContext
    DbContext --> Entities
    DbContext --> DB

    style Frontend fill:#0891b2,color:#fff
    style API fill:#2563eb,color:#fff
    style Application fill:#7c3aed,color:#fff
    style Infrastructure fill:#059669,color:#fff
    style Domain fill:#dc2626,color:#fff
```

**Backend dependency flow:** `API → Infrastructure → Application → Domain`
`Domain` has zero dependencies. `Application` only knows about interfaces and DTOs — never EF Core directly. `Infrastructure` is the only layer that touches the database.

---

## The Atomic Transfer Flow

The core technical highlight of this project — a fund transfer between two accounts must be **all-or-nothing**.

```mermaid
sequenceDiagram
    participant User as React App
    participant API as TransactionsController
    participant Service as TransactionService
    participant DB as SQL Server

    User->>API: POST /api/transactions/transfer
    API->>Service: TransferAsync(dto)
    Service->>DB: BeginTransactionAsync()
    Service->>DB: Validate accounts, balance, limits
    alt Validation fails
        Service->>DB: RollbackAsync()
        Service-->>API: throw InvalidOperationException
        API-->>User: 400 Bad Request
    else Validation passes
        Service->>DB: Debit FromAccount
        Service->>DB: Credit ToAccount
        Service->>DB: Insert Transaction record
        Service->>DB: CommitAsync()
        Service-->>API: TransactionDto
        API-->>User: 200 OK
    end
```

If the credit step fails for any reason after the debit succeeded, the entire operation rolls back — the customer's money is never lost mid-transfer. On the frontend, the Transfer page adds an additional confirmation step (showing the recipient's name and account number) before this API call ever fires.

---

## Project Structure

```
PayFlow/
├── PayFlow.sln
├── README.md
├── .gitignore
├── PayFlow.API/              → Entry point, Controllers, Program.cs, Swagger config
├── PayFlow.Domain/            → Entities, Enums (no dependencies)
├── PayFlow.Application/       → DTOs, Service Interfaces, Common response wrappers
├── PayFlow.Infrastructure/    → EF Core DbContext, Service implementations, JWT, DB Seeding
├── postman/                   → Exported Postman collection for API testing
└── payflow-frontend/          → React (Vite) SPA
    ├── src/
    │   ├── api/                → axiosClient.js (JWT-attached HTTP client)
    │   ├── context/             → AuthContext.jsx (auth state)
    │   ├── components/          → Navbar, ProtectedRoute, AccountCard
    │   └── pages/                → Login, Register, Dashboard, Transfer, TransactionHistory, AdminDashboard
    └── package.json
```

---

## Getting Started

Both the backend and frontend must be running simultaneously for the app to work.

### Prerequisites
- .NET 8 SDK
- Node.js 18+
- SQL Server (LocalDB or SQLEXPRESS)
- Visual Studio 2022+ (backend) and a code editor for the frontend (VS Code recommended)

### 1. Backend Setup

```bash
git clone https://github.com/abdullahkhan-cs/PayFlow.git
cd PayFlow
```

Update the connection string in `PayFlow.API/appsettings.json` if needed:
```json
"ConnectionStrings": {
  "DefaultConnection": "Server=.\\SQLEXPRESS;Database=PayFlowDb;Trusted_Connection=True;TrustServerCertificate=True"
}
```

Create `PayFlow.API/appsettings.Development.json` with your own JWT secret (this file is gitignored):
```json
{
  "JwtSettings": { "Secret": "your-own-32+-character-secret-key" }
}
```

Apply migrations:
```powershell
Update-Database -Project PayFlow.Infrastructure -StartupProject PayFlow.API
```

Run the API (using the **http** launch profile to avoid local HTTPS certificate issues with the frontend):
```bash
dotnet run --project PayFlow.API --launch-profile http
```

API runs at `http://localhost:5017`. Swagger UI: `http://localhost:5017/swagger`.

### 2. Frontend Setup

```bash
cd payflow-frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

> **Note:** `src/api/axiosClient.js` is pre-configured to call `http://localhost:5017/api`. If your backend runs on a different port, update `baseURL` there to match.

### Default Seeded Admin Account
| Email | Password |
|---|---|
| `admin@payflow.com` | `Admin@123` |

Logging in as Admin redirects to the Admin Dashboard; any other registered account redirects to the customer Dashboard.

---

## API Overview

| Module | Endpoints | Access |
|---|---|---|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login` | Public |
| **Accounts** | `POST /api/accounts`, `GET /api/accounts/{id}/balance`, `GET /api/accounts/my` | Admin/Teller create, owner or staff read |
| **Transactions** | `POST /api/transactions/deposit`, `/withdraw`, `/transfer` | Deposit/Withdraw: staff only. Transfer: any authenticated owner |
| **Transaction History** | `GET /api/transactions/account/{accountId}` | Owner or staff |
| **Dashboard** | `GET /api/dashboard/summary` | Admin only |
| **Statements** | `GET /api/accounts/{id}/statement` | Owner or staff (returns PDF) |

Full endpoint documentation available via Swagger UI once the backend is running. A Postman collection is also included under `/postman`.

---

## Key Design Decisions

- **Atomic transfers via `BeginTransactionAsync`** — debit and credit are wrapped in a single database transaction. Any failure mid-operation triggers a full rollback, preventing partial transfers.
- **Server-side limit and balance enforcement** — daily transfer limits and minimum balance rules are recalculated from the database on every request, never cached or trusted from the client.
- **Balance snapshotting on every transaction** — `FromAccountBalanceAfter` / `ToAccountBalanceAfter` are captured at transaction time, giving statements an accurate historical record even if the account's current balance has since changed.
- **Ownership-scoped access control** — customers can only view their own account balances, history, and statements; cross-account access returns `403 Forbidden`, enforced at the service layer.
- **Simple fraud-flagging simulation** — transactions above a configurable threshold surface on the Admin dashboard, demonstrating the pattern real fraud-detection systems build on.
- **Fully decoupled frontend** — the React app talks to the API purely over HTTP with a JWT bearer token, mirroring how a mobile app or separate web client would integrate in a real production system.
- **Recipient confirmation before transfer** — the frontend resolves the recipient's account number to their name before showing a final confirmation step, matching the UX pattern of real banking apps and reducing misdirected transfers.

---

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login](./screenshots/login.png) | ![Dashboard](./screenshots/dashboard.png) |

| Transfer Confirmation | Admin Analytics |
|---|---|
| ![Transfer](./screenshots/transfer.png) | ![Admin](./screenshots/admin-dashboard.png) |

---

## Author

**Abdullah Khan**
Final-year BS Computer Science, QUEST Nawabshah
[Portfolio](https://abdullahkhan-cs.github.io) · [GitHub](https://github.com/abdullahkhan-cs) · [LinkedIn](https://linkedin.com/in/abdullah-malokani)
