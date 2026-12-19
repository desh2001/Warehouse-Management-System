# Warehouse Management System (WMS) – Location Assignment & ERP Integration

## Overview

This document defines the **focused scope** for the **Warehouse Management System (WMS)**.

Instead of building a full ERP from scratch, this system focuses **exclusively on Warehouse & Pallet Location Assignment**. All upstream and downstream commercial operations—**Customer Management**, **Order Management**, and **Container Issuing/Dispatch**—continue to be handled by the **existing ERP**.

This WMS connects directly to the **existing ERP database** to read order, customer, job, and container data, and uses that data to intelligently assign, track, and optimize physical warehouse locations for every pallet.

---

## 1. System Boundaries: Existing ERP vs. New WMS

| Responsibility | Existing ERP | New WMS (This System) |
| :--- | :---: | :---: |
| **Customer Management** | ✅ Owned | 📖 Read-only (via ERP DB) |
| **Order & Job Creation** | ✅ Owned | 📖 Read-only (via ERP DB) |
| **Container Issuing & Dispatch** | ✅ Owned | 📖 Read-only (via ERP DB) |
| **Warehouse & Layout Setup** | ❌ | ✅ Owned |
| **Slot / Rack / Zone Definition** | ❌ | ✅ Owned |
| **Smart Location Recommendation** | ❌ | ✅ Owned |
| **Pallet-to-Slot Assignment** | ❌ | ✅ Owned |
| **Internal Pallet Relocation** | ❌ | ✅ Owned |
| **Warehouse Occupancy & Heatmaps** | ❌ | ✅ Owned |

---

## 2. High-Level Architecture

```text
+-----------------------------------+          +-----------------------------------+
|           Existing ERP            |          |        New WMS (This Repo)        |
|                                   |          |                                   |
|  - Customers                      |          |  - Warehouse & Layout Builder     |
|  - Orders & Job Codes             |  Read    |  - Smart Location Engine          |
|  - Destination Countries          | <------> |  - Pallet-to-Slot Assignment      |
|  - Container Issuing & Schedules  |  DB/API  |  - Slot Occupancy & Heatmaps      |
+-----------------------------------+          +-----------------------------------+
                 |                                               |
                 v                                               v
      [ Existing ERP Database ]                       [ WMS Database ]
```

### ERP Database Connection Strategy
- **Read-Only Access:** The WMS connects to the existing ERP database using a dedicated **read-only database user** (or read-only SQL views) to ensure zero risk of corrupting ERP data.
- **Referenced Keys:** The WMS stores only the **ERP reference IDs** (`customer_id`, `order_no`, `job_code`, `pallet_code`, `container_no`) alongside its own warehouse and slot records.
- **Sync / Lookup:**
  - **Live Lookup:** When a pallet code is scanned or entered, the WMS queries the ERP DB to fetch its customer, order, job, destination country, and container assignment.
  - **Scheduled Sync (Optional):** Background sync caches active orders and container schedules locally for fast location scoring and offline resilience.

---

## 3. Core Business Workflow

1. **Pallet Registration (ERP):**
   Pallets are manufactured and registered in the existing ERP with a unique pallet code linked to a Customer, Order, Job Code, and Destination Country.
2. **Pallet Arrival & Scan (WMS):**
   Warehouse staff scan or enter the pallet code in the WMS. The WMS pulls the pallet's details from the ERP database.
3. **Intelligent Location Recommendation (WMS):**
   The WMS evaluates available slots and recommends the best storage location based on:
   - **Customer & Order grouping** (keep pallets from the same order/customer together)
   - **Destination Country / Container** (group pallets going into the same container or departing soon)
   - **Slot availability & capacity** (size, weight, stackability, zone rules)
4. **Slot Assignment (WMS):**
   The operator confirms the recommended slot (or selects an alternative), and the slot status updates from `AVAILABLE` to `OCCUPIED`.
5. **Relocation / Repositioning (WMS):**
   If a pallet is moved within the warehouse, the WMS updates its slot and logs the movement in `location_history`.
6. **Container Loading & Dispatch (ERP + WMS):**
   When the existing ERP issues a container for dispatch, the WMS shows the exact slot locations of all pallets belonging to that order/container so staff can pick them quickly. Once dispatched in the ERP, the WMS marks those slots as `AVAILABLE` again.

---

## 4. Core Modules (Scoped)

### Module 1 – Warehouse Dashboard
- Total active pallets in warehouse
- Available vs. Occupied vs. Reserved slots
- Warehouse capacity utilization (%)
- Pallets pending location assignment
- Upcoming container departures (read from ERP)

### Module 2 – Warehouse & Layout Management
- Support multiple warehouses
- Define hierarchy: `Warehouse -> Zone -> Aisle/Row -> Rack/Lane -> Slot`
- Configure slot attributes: capacity, max weight, dimensions, status (`AVAILABLE`, `OCCUPIED`, `RESERVED`, `BLOCKED`)
- Visual 2D grid / layout map of each warehouse

### Module 3 – Smart Location Assignment Engine
- Rule-based scoring engine that ranks available slots for an incoming pallet:
  1. **Same Container / Departure:** Highest priority—place near pallets scheduled for the same container.
  2. **Same Order / Job Code:** Keep order pallets together to speed up picking.
  3. **Same Customer / Destination Country:** Group by customer or destination when container is not yet assigned.
  4. **Proximity & Accessibility:** Prefer closer/easier-to-reach slots for urgent departures.
- Manual override support with audit reason logging.

### Module 4 – Pallet Location Tracking
- Scan/search by `pallet_code`, `order_no`, `customer_id`, or `container_no`
- View exact physical location (`Warehouse - Zone - Row - Slot`)
- Move/relocate pallet between slots
- Full movement history per pallet

### Module 5 – ERP Integration & Sync
- Configurable ERP database connection (SQL Server / PostgreSQL / MySQL / Oracle depending on existing ERP)
- Read-only views/queries for:
  - `ERP_Customers`
  - `ERP_Orders`
  - `ERP_Pallets`
  - `ERP_Containers`
- Connection health check and sync error logs

---

## 5. WMS Database Schema (Core Tables)

- `warehouses` (`id`, `code`, `name`, `address`, `is_active`)
- `zones` (`id`, `warehouse_id`, `code`, `name`, `zone_type`)
- `slots` (`id`, `zone_id`, `row_code`, `rack_code`, `level`, `slot_code`, `status`, `max_pallets`, `max_weight`)
- `pallet_locations` (`id`, `pallet_code`, `slot_id`, `erp_customer_id`, `erp_order_no`, `erp_job_code`, `erp_container_no`, `destination_country`, `assigned_at`, `assigned_by`, `status`)
- `location_history` (`id`, `pallet_code`, `from_slot_id`, `to_slot_id`, `action`, `reason`, `performed_by`, `performed_at`)
- `erp_sync_logs` (`id`, `sync_type`, `status`, `records_processed`, `error_message`, `synced_at`)

---

## 6. Recommended Tech Stack

- **Backend:** Node.js (NestJS / Express) or Python (FastAPI) or .NET Core (choose based on team & ERP DB driver support)
- **WMS Database:** PostgreSQL
- **ERP Connector:** Read-only DB driver / ODBC / SQL Views matching the existing ERP database
- **Frontend:** React / Next.js with a clean warehouse grid/layout visualizer
- **Authentication:** Role-based access (Admin, Warehouse Manager, Forklift/Floor Operator)

---

## 7. Next Steps

1. **Confirm Existing ERP Database Details:** Identify DB engine (e.g., SQL Server, MySQL, PostgreSQL, Oracle) and obtain read-only credentials/views for Customers, Orders, Pallets, and Containers.
2. **Define Warehouse Layout Structure:** Map out the physical warehouses, zones, rows, and slot naming conventions.
3. **Finalize Location Assignment Rules:** Confirm priority weights (Container > Order > Customer > Country).
4. **Build MVP:** Start with ERP DB connection + Warehouse/Slot setup + Pallet-to-Slot assignment.
