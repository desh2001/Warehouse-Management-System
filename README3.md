# Warehouse Management System (WMS)

A flexible, ERP-integrated Warehouse Management System designed to manage warehouse locations, storage capacity, pallet and box assignments, inventory movements, and dispatch operations.

---

## 1. Project Overview

The Warehouse Management System (WMS) is designed to manage physical warehouse operations while integrating with an existing Enterprise Resource Planning (ERP) system.

The ERP system remains the primary source of commercial and product-related information. The WMS connects to the ERP to retrieve relevant information and manages the physical storage and movement of items within warehouses.

The system supports multiple warehouses, zones, storage slots, configurable capacity rules, automated slot recommendations, location tracking, and warehouse occupancy monitoring.

### Main Objectives

- Manage multiple warehouses and storage zones.
- Create and manage flexible storage slots.
- Support pallet, box, and general storage.
- Configure storage capacity based on count, weight, and volume.
- Retrieve pallet and related information from the existing ERP.
- Recommend suitable storage locations.
- Track item assignments and warehouse movements.
- Monitor available and occupied storage capacity.
- Support container picking and dispatch reconciliation.
- Maintain complete location and activity history.

---

## 2. System Architecture

The project follows a **Modular Monolithic Architecture**.

Frontend, backend, ERP integration, and database responsibilities are separated into independent modules while remaining part of one application.

### Architecture Overview

```text
                  WMS FRONTEND
                Next.js + TypeScript
                        |
                        | REST API
                        |
                  WMS BACKEND
                Node.js + Express
                        |
        +---------------+----------------+
        |               |                |
   Authentication   Warehouse         ERP Integration
      & RBAC         Management            |
        |               |                  |
        |          +----+----+             |
        |          |         |             |
        |        Zones     Slots           |
        |                    |             |
        |                Capacity          |
        |                    |             |
        |               Assignments        |
        |                    |             |
        +--------------------+-------------+
                             |
                       PostgreSQL
                             |
                       Prisma ORM

                             |
                       Existing ERP
                    (Read-only integration)
```

### Architecture Principles

- Modular monolithic backend.
- Clear separation of frontend and backend.
- ERP integration isolated from business modules.
- WMS database stores warehouse operational data.
- ERP remains the owner of commercial and pallet master records.
- REST API-based communication.
- Transaction-safe storage assignments.
- Role-based access control.
- Configurable warehouse and capacity rules.

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Frontend Language | TypeScript |
| Backend | Node.js |
| Backend Framework | Express.js |
| Backend Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| API Communication | REST API |
| Authentication | JWT |
| Authorization | Role-Based Access Control |
| Validation | Zod |
| Logging | Pino |
| Testing | Vitest |
| API Testing | Supertest |
| Containerization | Docker |
| Deployment | Coolify |
| Version Control | Git & GitHub |

### ERP Database Integration

The ERP adapter will use the database driver appropriate to the existing ERP:

| ERP Database | Node.js Driver |
|---|---|
| MySQL | mysql2 |
| PostgreSQL | pg |
| Microsoft SQL Server | mssql |
| Oracle | oracledb |

Only the adapter required by the actual ERP environment needs to be enabled.

---

## 4. Warehouse Structure

The WMS uses a simplified three-level warehouse hierarchy.

```text
Warehouse
    |
    +---- Zone A
    |       |
    |       +---- SLOT-001
    |       +---- SLOT-002
    |       +---- SLOT-003
    |
    +---- Zone B
            |
            +---- SLOT-004
            +---- SLOT-005
            +---- SLOT-006
```

### Hierarchy Example

| Level | Example | Description |
|---|---|---|
| Warehouse | WH-01 | Main warehouse |
| Zone | ZONE-A | Warehouse storage zone |
| Slot | SLOT-001 | Individual storage location |

**Final hierarchy:**

`Warehouse → Zone → Slot`

Aisles and racks are not part of the current system design.

### Warehouse

A warehouse represents a physical storage facility.

Example:

- WH-01 – Main Warehouse
- WH-02 – Secondary Warehouse

### Zone

A zone represents a designated area inside a warehouse.

Example:

- ZONE-A – General Storage
- ZONE-B – Pallet Storage
- ZONE-C – Box Storage

### Slot

A slot represents an individual physical storage location inside a zone.

Example:

- SLOT-001
- SLOT-002
- SLOT-003

Each slot can have its own storage type, capacity configuration, and availability status.

---

## 5. Flexible Storage Management

The system must not restrict storage locations to pallets only.

Each slot can be configured to support different storage types.

### Supported Storage Types

| Storage Type | Description |
|---|---|
| PALLET | Pallet-based storage |
| BOX | Box-based storage |
| GENERAL | General storage |
| MIXED | Multiple compatible storage types |
| CUSTOM | Configurable storage type |

The storage type should be extensible so that new types can be introduced without redesigning the entire database.

### Storage Capacity Management

Each slot can have configurable capacity rules.

Supported capacity dimensions:

- Count
- Weight
- Volume

Examples:

| Slot | Storage Type | Capacity Type | Maximum |
|---|---|---|---:|
| SLOT-001 | PALLET | Count | 10 pallets |
| SLOT-002 | BOX | Count | 100 boxes |
| SLOT-003 | GENERAL | Weight | 2,000 KG |
| SLOT-004 | GENERAL | Volume | 15 M³ |

### Multiple Capacity Rules

A single slot can have multiple capacity limits.

Example:

**SLOT-001**

```json
{
  "slotCode": "SLOT-001",
  "storageType": "PALLET",
  "capacityRules": [
    {
      "capacityType": "COUNT",
      "unit": "PALLET",
      "maximum": 10
    },
    {
      "capacityType": "WEIGHT",
      "unit": "KG",
      "maximum": 2000
    }
  ]
}
```

The system must validate all configured capacity rules before confirming an assignment.

For example, a slot may have space for four additional pallets but insufficient remaining weight capacity. In that case, the assignment must be rejected.

### Capacity Calculation

```text
Available Capacity = Maximum Capacity - Current Usage
```

The system should calculate capacity from active storage records rather than relying only on manually updated counters.

---

## 6. ERP Integration

The existing ERP system is the primary source of commercial and pallet master information.

The WMS integrates with the ERP using a separate read-only integration layer.

### ERP Responsibilities

The ERP owns:

- Pallet creation and registration.
- Pallet master information.
- Customer information.
- Order information.
- Job information.
- Container information.
- Commercial records.
- Dispatch confirmation.

### WMS Responsibilities

The WMS owns:

- Warehouse management.
- Zone management.
- Slot management.
- Storage capacity configuration.
- Physical pallet and box location assignments.
- Location tracking.
- Storage movements.
- Warehouse occupancy.
- Assignment recommendations.
- Dispatch reconciliation.

### ERP Data Retrieved by WMS

The WMS may retrieve:

- Pallet code.
- Customer ID.
- Customer name.
- Order number.
- Job code.
- Container number.
- Product details.
- Quantity and dimensions, where available.
- Weight and volume, where available.
- Destination country.
- Dispatch status.

### Important ERP Integration Rules

1. WMS must not create or register ERP pallets.
2. WMS must not modify ERP commercial records.
3. ERP integration must be isolated from warehouse business modules.
4. ERP queries must use read-only credentials.
5. ERP data should be mapped into internal application types.
6. Synchronization failures must be logged.
7. ERP data availability must be checked before assignments.
8. Dispatch must be confirmed by ERP before releasing occupied slot capacity.

### Dispatch Reconciliation

The WMS must not assume that issuing a container means that all items have physically left the warehouse.

Dispatch status should be retrieved using an available ERP API, event, status query, or approved synchronization mechanism.

Only after confirmed dispatch should the corresponding storage occupancy be released.

---

## 7. Main System Modules

### 7.1 Authentication and Authorization

- User login.
- JWT authentication.
- Role-based access control.
- User management.
- Session and token validation.

### 7.2 Warehouse Management

- Create warehouses.
- Update warehouse details.
- Activate and deactivate warehouses.
- View warehouse information.
- Monitor warehouse occupancy.

### 7.3 Zone Management

- Create zones.
- Update zone details.
- Assign zones to warehouses.
- View zone storage information.
- Monitor zone capacity.

### 7.4 Slot Management

- Create slots.
- Update slot details.
- Configure storage types.
- Configure slot capacity.
- Block or unblock slots.
- View slot occupancy.
- View available capacity.

### 7.5 Capacity Management

- Configure count-based capacity.
- Configure weight-based capacity.
- Configure volume-based capacity.
- Validate available capacity.
- Prevent over-capacity assignments.
- Support multiple capacity rules per slot.

### 7.6 Storage Management

- View ERP pallets.
- View storage records.
- Track stored items.
- Monitor current slot assignments.
- Support compatible mixed storage.
- View pallet and box storage information.

### 7.7 Assignment Management

- Retrieve incoming ERP pallet information.
- Recommend suitable slots.
- Evaluate storage compatibility.
- Check available capacity.
- Confirm storage assignments.
- Maintain assignment history.

### 7.8 Relocation Management

- Move items between slots.
- Validate destination capacity.
- Validate storage compatibility.
- Record relocation reasons.
- Maintain movement history.
-Add can also movebettween slots

### 7.9 Pallet and Item Tracking

- Search by pallet code.
- View current storage location.
- View customer and order references.
- View movement history.
- Track container associations.

### 7.10 Container Picking

- Retrieve container-related pallet information.
- Display current storage locations.
- Generate picking lists.
- Track picking progress.
- Reconcile picking and dispatch status with ERP.

### 7.11 Dashboard and Reports

- Total warehouses.
- Total zones.
- Total slots.
- Occupied slots.
- Available slots.
- Blocked slots.
- Storage occupancy percentage.
- Pallet and box counts.
- Recent movements.
- Pending assignments.
- Dispatch reconciliation status.

### 7.12 Audit and Activity Logs

- User activity.
- Assignment actions.
- Storage movements.
- Capacity changes.
- Slot status changes.
- ERP synchronization history.

---

## 8. Database Design

The WMS uses PostgreSQL for its operational database.

Prisma ORM manages database access, schema definitions, and migrations.

### Main Database Tables

| Table | Purpose |
|---|---|
| warehouses | Warehouse information |
| zones | Zone information |
| slots | Physical storage locations |
| slot_capacity_rules | Configurable slot capacity limits |
| slot_contents | Current stored items and their slot assignments |
| slot_movements | Storage movement history |
| assignment_logs | Assignment recommendations and decisions |
| users | User accounts |
| roles | User roles |
| audit_logs | System activity history |
| erp_sync_logs | ERP synchronization history |

### Database Relationships

```text
warehouses
    |
    +---- zones
              |
              +---- slots
                       |
                       +---- slot_capacity_rules
                       |
                       +---- slot_contents
                                  |
                                  +---- slot_movements

users
    |
    +---- assignment_logs
    |
    +---- audit_logs

erp_sync_logs
```

### Important Database Rules

- Every zone must belong to a warehouse.
- Every slot must belong to a zone.
- Slot codes should be unique within their defined parent scope.
- Capacity rules must have valid units and limits.
- An item must not exceed its slot's capacity.
- A pallet must not have multiple active storage assignments.
- Historical movements must be retained.
- Storage assignments and capacity validation must be transaction-safe.
- Timestamps should use `TIMESTAMPTZ`.
- ERP reference identifiers must be stored without taking ownership of ERP master records.

### Concurrency Protection

The backend must prevent two users from assigning storage into the same remaining capacity simultaneously.

Use database transactions, appropriate row-level locks, and constraint validation when confirming assignments.

---

## 9. Backend API Structure

All APIs use the following base URL:

```text
/api/v1
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/login | User login |
| GET | /auth/me | Current user |
| POST | /auth/logout | Logout |

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | /dashboard | Dashboard information |

### Warehouses

| Method | Endpoint | Description |
|---|---|---|
| GET | /warehouses | List warehouses |
| POST | /warehouses | Create warehouse |
| GET | /warehouses/:id | Get warehouse |
| PUT | /warehouses/:id | Update warehouse |

### Zones

| Method | Endpoint | Description |
|---|---|---|
| GET | /zones | List zones |
| POST | /zones | Create zone |
| GET | /zones/:id | Get zone |
| PUT | /zones/:id | Update zone |

### Slots

| Method | Endpoint | Description |
|---|---|---|
| GET | /slots | List slots |
| POST | /slots | Create slot |
| GET | /slots/:id | Get slot |
| PUT | /slots/:id | Update slot |
| GET | /slots/:id/contents | View slot contents |
| GET | /slots/:id/availability | Check availability |

### Capacity

| Method | Endpoint | Description |
|---|---|---|
| GET | /slots/:id/capacity | View capacity |
| PUT | /slots/:id/capacity | Update capacity rules |
| POST | /capacity/validate | Validate storage capacity |

### Pallets and Storage

| Method | Endpoint | Description |
|---|---|---|
| GET | /pallets/:code | Retrieve pallet and location |
| GET | /pallets/:code/history | Retrieve pallet history |
| GET | /storage | List stored items |
| GET | /storage/pallets | List pallet storage |
| GET | /storage/boxes | List box storage |

### Assignments

| Method | Endpoint | Description |
|---|---|---|
| POST | /assignments/recommend | Recommend suitable slot |
| POST | /assignments/confirm | Confirm assignment |
| GET | /assignments | List assignments |
| GET | /assignments/:id | Get assignment |

### Movements

| Method | Endpoint | Description |
|---|---|---|
| POST | /movements | Move stored item |
| GET | /movements | List movements |
| GET | /movements/:id | Get movement details |

### Containers

| Method | Endpoint | Description |
|---|---|---|
| GET | /containers/:number/pallets | Get container pallets |
| GET | /containers/:number/picking-list | Generate picking list |

### ERP Integration

| Method | Endpoint | Description |
|---|---|---|
| GET | /erp/health | Check ERP connection |
| POST | /erp/sync | Trigger authorized synchronization |
| GET | /erp/sync-logs | View synchronization history |

---

## 10. Slot Assignment Logic

The assignment engine recommends storage slots based on eligibility and configurable business rules.

### Step 1: Retrieve ERP Information

Retrieve pallet or item information from the ERP.

### Step 2: Identify Eligible Slots

Filter slots based on:

- Active warehouse and zone.
- Available slot status.
- Compatible storage type.
- Available count capacity.
- Available weight capacity.
- Available volume capacity.
- Other configured storage restrictions.

### Step 3: Calculate Assignment Score

An initial configurable scoring model:

| Criteria | Initial Weight |
|---|---:|
| Same container | 40 |
| Same order/job | 30 |
| Same customer | 15 |
| Same destination country | 10 |
| Proximity/accessibility | 5 |
| Total | 100 |

These are initial proposed weights and must be validated against actual warehouse operations.

### Step 4: Recommend Slot

Return eligible slots ranked by their calculated scores.

### Step 5: Confirm Assignment

The user confirms the selected slot.

The backend revalidates capacity and compatibility inside a transaction before recording the assignment.

---

## 11. Project Folder Structure

```text
warehouse-management-system/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   └── login/
│   │   │   │       └── page.tsx
│   │   │   └── (dashboard)/
│   │   │       ├── layout.tsx
│   │   │       ├── dashboard/
│   │   │       ├── warehouses/
│   │   │       ├── zones/
│   │   │       ├── slots/
│   │   │       ├── storage/
│   │   │       ├── assignments/
│   │   │       ├── relocations/
│   │   │       ├── container-picking/
│   │   │       ├── location-history/
│   │   │       ├── reports/
│   │   │       └── settings/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── types/
│   │   └── config/
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
│
├── backend/
│   ├── src/
│   │   ├── server.ts
│   │   ├── app.ts
│   │   ├── config/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── roles/
│   │   │   ├── warehouses/
│   │   │   ├── zones/
│   │   │   ├── slots/
│   │   │   ├── capacity/
│   │   │   ├── storage/
│   │   │   ├── assignments/
│   │   │   ├── relocations/
│   │   │   ├── tracking/
│   │   │   ├── containers/
│   │   │   ├── dashboard/
│   │   │   ├── reports/
│   │   │   └── audit/
│   │   ├── integrations/
│   │   │   └── erp/
│   │   │       ├── interfaces/
│   │   │       ├── adapters/
│   │   │       ├── erp.factory.ts
│   │   │       ├── erp.service.ts
│   │   │       ├── erp.mapper.ts
│   │   │       ├── erp.sync.ts
│   │   │       └── erp.health.ts
│   │   ├── middleware/
│   │   ├── database/
│   │   │   └── prisma/
│   │   │       ├── schema.prisma
│   │   │       ├── migrations/
│   │   │       └── seed.ts
│   │   ├── jobs/
│   │   ├── shared/
│   │   └── tests/
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
│
├── infrastructure/
│   ├── docker/
│   ├── nginx/
│   └── scripts/
│
├── docs/
│   ├── architecture.md
│   ├── database-design.md
│   ├── slot-capacity-rules.md
│   ├── erp-integration.md
│   ├── assignment-rules.md
│   └── api-documentation.md
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 12. Installation and Setup

### Prerequisites

Install the following:

- Node.js (LTS)
- npm
- PostgreSQL
- Git
- Docker Desktop (optional for local containerized development)

### Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>

cd warehouse-management-system
```

### Backend Setup

```bash
cd backend

npm install

cp .env.example .env
```

Configure the backend environment variables.

Example:

```env
NODE_ENV=development
PORT=5000

DATABASE_URL="postgresql://postgres:password@localhost:5432/wms_db"

JWT_SECRET="change-this-secret"
JWT_EXPIRES_IN="1d"

ERP_TYPE="mysql"
ERP_HOST="localhost"
ERP_PORT="3306"
ERP_DATABASE="erp_database"
ERP_USER="erp_readonly_user"
ERP_PASSWORD="change-this-password"
```

The ERP variables are examples. Configure only the database driver and credentials that match the actual ERP.

Generate Prisma Client:

```bash
npx prisma generate
```

Run database migrations:

```bash
npx prisma migrate dev
```

Seed initial data:

```bash
npx prisma db seed
```

Start the backend:

```bash
npm run dev
```

Backend development URL:

```text
http://localhost:5000
```

### Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:3000
```

---

## 13. Environment Variables

Do not commit real credentials or secrets to GitHub.

### Backend

| Variable | Description |
|---|---|
| NODE_ENV | Application environment |
| PORT | Backend port |
| DATABASE_URL | PostgreSQL connection |
| JWT_SECRET | JWT signing secret |
| JWT_EXPIRES_IN | Token expiry |
| ERP_TYPE | ERP database type |
| ERP_HOST | ERP database host |
| ERP_PORT | ERP database port |
| ERP_DATABASE | ERP database name |
| ERP_USER | Read-only ERP user |
| ERP_PASSWORD | ERP password |

### Frontend

| Variable | Description |
|---|---|
| NEXT_PUBLIC_API_URL | Backend REST API URL |

---

## 14. Development Scripts

Recommended backend scripts:

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run test
npm run test:watch
```

Recommended frontend scripts:

```bash
npm run dev
npm run build
npm run start
npm run lint
```

The actual scripts should be configured in each package.json.

---

## 15. Testing Strategy

### Unit Testing

Test individual services and business rules:

- Capacity calculation.
- Slot eligibility.
- Assignment scoring.
- Storage compatibility.
- ERP data mapping.

### Integration Testing

Test interactions between:

- Backend and PostgreSQL.
- Prisma and database transactions.
- ERP adapters and ERP test environments.
- Authentication and authorization.

### API Testing

Use Supertest to test:

- Login.
- Warehouse management.
- Zone management.
- Slot management.
- Capacity validation.
- Storage assignment.
- Item relocation.
- Tracking and reporting.

### Important Test Scenarios

1. Prevent assignment when a slot is full.
2. Prevent incompatible storage types.
3. Prevent weight-limit violations.
4. Prevent volume-limit violations.
5. Prevent duplicate active pallet assignments.
6. Prevent concurrent assignments from exceeding capacity.
7. Preserve historical movement records.
8. Do not release storage before ERP dispatch confirmation.

---

## 16. Security

- JWT-based authentication.
- Role-based authorization.
- Password hashing.
- Input validation using Zod.
- Rate limiting.
- Secure HTTP headers.
- Environment-based secrets.
- Read-only ERP database credentials.
- Database access restrictions.
- Audit logging.
- Secure API error handling.

ERP database credentials must never be exposed to the frontend.

---

## 17. Deployment

The application is designed for Docker-based deployment using Coolify.

### Deployment Services

```text
Coolify
   |
   +---- Frontend (Next.js)
   |
   +---- Backend (Express.js)
   |
   +---- PostgreSQL (WMS Database)
   |
   +---- ERP Connection
          |
          +---- Existing ERP System
```

### Deployment Requirements

- Dockerfile for frontend.
- Dockerfile for backend.
- Docker Compose configuration.
- PostgreSQL persistent storage.
- Environment variable configuration.
- HTTPS configuration.
- Database backup strategy.
- ERP network connectivity.
- Health checks.

The WMS database must be backed up independently of the ERP database.

---

## 18. Future Enhancements

Potential future features include:

- Barcode scanning.
- QR-code-based storage identification.
- Mobile warehouse application.
- Handheld scanner support.
- Advanced slot recommendation.
- Warehouse layout visualization.
- Real-time occupancy updates.
- Advanced inventory analytics.
- Automated ERP event integration.
- Redis and BullMQ background job processing.
- Multi-warehouse reporting.

These features can be introduced without changing the fundamental warehouse hierarchy.

---

## 19. Important Business Rules

1. ERP owns pallet creation and registration.
2. WMS does not create ERP pallet master records.
3. Warehouse hierarchy is Warehouse → Zone → Slot.
4. Slots support configurable storage types.
5. Each slot can have multiple capacity rules.
6. Capacity must be validated before assignments and movements.
7. A pallet cannot have multiple active storage assignments.
8. Historical movements must be retained.
9. ERP data must be accessed through the integration layer.
10. Dispatch must be confirmed by ERP before releasing storage occupancy.
11. Only authorized users can perform operational actions.
12. All important operations must be auditable.

---

## 20. Project Status

**Project:** Warehouse Management System

**Architecture:** Modular Monolith

**Frontend:** Next.js + TypeScript

**Backend:** Node.js + Express.js + TypeScript

**Database:** PostgreSQL

**ORM:** Prisma

**ERP Integration:** Read-only

**Deployment:** Docker + Coolify

**Warehouse Hierarchy:** Warehouse → Zone → Slot

**Storage Model:** Flexible capacity-based storage

---

## License

Proprietary software. All rights reserved.

This project is intended for the designated organization and its authorized users.