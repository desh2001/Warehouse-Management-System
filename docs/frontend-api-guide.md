# Frontend Developer API Integration Guide

## 1. Base Configuration

- **Base URL:** `http://localhost:4000/api/v1` (or `VITE_API_BASE_URL` / `NEXT_PUBLIC_API_URL`)
- **Headers (All Protected Routes):**
  ```json
  {
    "Content-Type": "application/json",
    "Authorization": "Bearer <accessToken>"
  }
  ```
- **Standard Response Format:**
  ```json
  {
    "success": true,
    "message": "Optional message",
    "data": {}
  }
  ```

---

## 2. Authentication (`/auth`)

### Login
- **POST** `/auth/login`
- **Body:**
  ```json
  {
    "username": "admin",
    "password": "YourStrongPassword123"
  }
  ```
- **Response (`data`):**
  - `accessToken`: Store in memory / `localStorage`
  - `user`: `{ id, name, username, roles, permissions }`

### Get Current User
- **GET** `/auth/me`

### Logout
- **POST** `/auth/logout`

---

## 3. Warehouses, Zones & Slots

### Warehouses
- **GET** `/warehouses` — List warehouses
- **POST** `/warehouses` — Create warehouse
  ```json
  {
    "code": "WH-01",
    "name": "Main Warehouse",
    "address": "Colombo"
  }
  ```
- **GET** `/warehouses/:id/occupancy` — Warehouse occupancy summary

### Zones
- **GET** `/warehouses/:warehouseId/zones` — List zones in a warehouse
- **POST** `/warehouses/:warehouseId/zones` — Create zone
  ```json
  {
    "code": "ZONE-A",
    "name": "Export Zone A",
    "zoneType": "STORAGE"
  }
  ```

### Slots
- **GET** `/zones/:zoneId/slots` — List slots in a zone
- **POST** `/zones/:zoneId/slots` — Create slot
  ```json
  {
    "code": "A-01-01",
    "name": "Row A Rack 1",
    "storageType": "PALLET"
  }
  ```
- **PUT** `/slots/:id/capacity` — Configure slot capacity
  ```json
  {
    "rules": [
      { "unit": "COUNT", "maxValue": 2 },
      { "unit": "WEIGHT", "maxValue": 2000 }
    ]
  }
  ```
- **PATCH** `/slots/:id/block` | `/slots/:id/unblock` — Block/Unblock slot
- **GET** `/slots/:id/occupancy` — Slot capacity & occupancy

---

## 4. Storage & ERP Pallet Lookup (`/storage`)

- **GET** `/storage/erp/:erpPalletId` — Preview pallet details from ERP
- **POST** `/storage/erp/:erpPalletId/register` — Register ERP pallet into WMS
- **GET** `/storage` — List registered storage units
- **GET** `/storage/:id/location` — Get current slot location of a unit
- **GET** `/storage/:id/tracking` — Get movement history of a unit

---

## 5. Smart Location Assignment (`/assignments`)

- **POST** `/assignments/recommend` — Get recommended slots for a pallet
  ```json
  {
    "storageUnitId": "<uuid>",
    "warehouseId": "<uuid>"
  }
  ```
- **POST** `/assignments/confirm` — Assign pallet to a slot
  ```json
  {
    "storageUnitId": "<uuid>",
    "slotId": "<uuid>",
    "notes": "Placed in export zone"
  }
  ```
- **GET** `/assignments` — List assignment history

---

## 6. Relocations (`/relocations`)

- **POST** `/relocations` — Move pallet from current slot to another slot (same or different warehouse)
  ```json
  {
    "storageUnitId": "<uuid>",
    "destinationSlotId": "<uuid>",
    "reason": "Container consolidation",
    "notes": "Moved closer to loading bay"
  }
  ```
- **GET** `/relocations` — List relocation history

---

## 7. Tracking (`/tracking`)

- **GET** `/tracking?unitCode=PLT-001` (supports `orderNumber`, `customerCode`, `containerCode`)
- **GET** `/tracking/:id` — Full timeline for a storage unit

---

## 8. Containers & Picking (`/containers`, `/picking`)

- **GET** `/containers` — List containers
- **POST** `/containers` — Create container
- **POST** `/picking` — Create picking task for a container
- **PATCH** `/picking/:id/items/:itemId/pick` — Mark pallet as picked
- **POST** `/picking/:id/complete` — Complete picking & release slots

---

## 9. Dashboard, Reports & Audit

- **Dashboard:**
  - `GET /dashboard/overview`
  - `GET /dashboard/storage-summary`
  - `GET /dashboard/recent-movements`
  - `GET /dashboard/pending-assignments`
  - `GET /dashboard/dispatch-status`
- **Reports:**
  - `GET /reports/warehouse-occupancy`
  - `GET /reports/movement-history`
  - `GET /reports/dispatch-reconciliation`
- **Audit:**
  - `GET /audit?page=1&limit=20&action=ASSIGN`
  - `GET /audit/erp-sync-logs`

---

## 10. Page-by-Page Frontend Implementation Guide

### Page 1: Login (`/login`)
- **UI Elements:** Username input (`username`), Password input (`password`), Submit button.
- **API Call:** `POST /auth/login`
- **On Success:** Save `accessToken` + `user` (`roles`, `permissions`), redirect to `/dashboard`.

### Page 2: Dashboard (`/dashboard`)
- **UI Elements:**
  - KPI Cards (Total Pallets, Occupied/Available Slots, Pending Assignments, Active Containers)
  - Storage Type Summary Chart
  - Recent Movements Table
- **API Calls (on page load):**
  - `GET /dashboard/overview`
  - `GET /dashboard/storage-summary`
  - `GET /dashboard/recent-movements`
  - `GET /dashboard/pending-assignments`
  - `GET /dashboard/dispatch-status`

### Page 3: Warehouse & Layout Management (`/warehouses`, `/warehouses/:id`)
- **UI Elements:**
  - Warehouse List + "Add Warehouse" modal
  - Zone Tabs/List + "Add Zone" modal
  - Visual 2D Slot Grid (color-coded: Available, Occupied, Blocked)
  - Slot Detail Drawer (configure capacity rules, block/unblock slot)
- **API Calls:**
  - `GET /warehouses`, `POST /warehouses`
  - `GET /warehouses/:warehouseId/zones`, `POST /warehouses/:warehouseId/zones`
  - `GET /zones/:zoneId/slots`, `POST /zones/:zoneId/slots`
  - `PUT /slots/:id/capacity`, `PATCH /slots/:id/block`, `PATCH /slots/:id/unblock`
  - `GET /slots/:id/occupancy`

### Page 4: Pallet Receiving & Smart Location Assignment (`/assignments`)
- **UI Elements:**
  - Barcode/ERP Pallet ID Scanner input (`erpPalletId`)
  - Pallet Info Card (Customer, Order, Job Code, Destination Country, Container)
  - "Get Recommended Slots" button -> Ranked Slot Cards with score & capacity
  - "Confirm Assignment" button
- **API Calls:**
  - `GET /storage/erp/:erpPalletId` (preview ERP data)
  - `POST /storage/erp/:erpPalletId/register` (register into WMS)
  - `POST /assignments/recommend` (get ranked slot recommendations)
  - `POST /assignments/confirm` (assign pallet to selected slot)

### Page 5: Pallet Relocation (`/relocations`)
- **UI Elements:**
  - Search/Scan Pallet (`storageUnitId`) -> shows current `Warehouse -> Zone -> Slot`
  - Destination Warehouse/Zone/Slot selector (`destinationSlotId`)
  - Reason & Notes inputs
  - Relocation History Table
- **API Calls:**
  - `GET /storage/:id/location` (current location)
  - `POST /relocations` (execute move)
  - `GET /relocations` (history)

### Page 6: Pallet Tracking (`/tracking`)
- **UI Elements:**
  - Search bar (`unitCode`, `orderNumber`, `customerCode`, `containerCode`)
  - Current Location Banner
  - Movement Timeline (`ASSIGN` -> `RELOCATE` -> `PICK` -> `DISPATCH`)
- **API Calls:**
  - `GET /tracking?unitCode=...`
  - `GET /tracking/:id`

### Page 7: Container Picking & Dispatch (`/containers`, `/picking`)
- **UI Elements:**
  - Container List + "Create Picking Task" button
  - Picking Checklist (shows exact `Warehouse -> Zone -> Slot` for each pallet)
  - "Mark Picked" button per pallet + "Complete Picking" button
- **API Calls:**
  - `GET /containers`, `POST /containers`
  - `POST /picking`
  - `PATCH /picking/:id/items/:itemId/pick`
  - `POST /picking/:id/complete`

### Page 8: Reports (`/reports`)
- **UI Elements:** Tabs for Warehouse Occupancy, Movement History, and Dispatch Reconciliation + Export/Print.
- **API Calls:**
  - `GET /reports/warehouse-occupancy`
  - `GET /reports/movement-history`
  - `GET /reports/dispatch-reconciliation`

### Page 9: Audit & ERP Sync Logs (`/audit`) — *Admin Only*
- **UI Elements:** Filterable Audit Log table (`action`, `userId`, `from`, `to`) + ERP Sync Logs tab.
- **API Calls:**
  - `GET /audit`
  - `GET /audit/erp-sync-logs`
