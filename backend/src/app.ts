import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import authRoutes from "./modules/auth/auth.routes";
import { userRoutes } from "./modules/users/user.routes";
import { roleRoutes } from "./modules/roles/role.routes";
import warehouseRoutes from "./modules/warehouses/warehouse.routes";
import {
  warehouseZoneRoutes,
  zoneRoutes
} from "./modules/zones/zone.routes";
import {
  zoneSlotRoutes,
  slotRoutes
} from "./modules/slots/slot.routes";
import { storageRoutes } from "./modules/storage/storage.routes";
import { assignmentRoutes } from "./modules/assignments/assignment.routes";
import { relocationRoutes } from "./modules/relocations/relocation.routes";
import { trackingRoutes } from "./modules/tracking/tracking.routes";
import { pickingRoutes } from "./modules/picking/picking.routes";
import { dashboardRoutes } from "./modules/dashboard/dashboard.routes";
import { reportRoutes } from "./modules/reports/report.routes";
import { auditRoutes } from "./modules/audit/audit.routes";

export const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use(`${env.API_PREFIX}/auth`, authRoutes);
app.use(`${env.API_PREFIX}/users`, userRoutes);
app.use(`${env.API_PREFIX}/roles`, roleRoutes);
app.use(`${env.API_PREFIX}/warehouses`, warehouseRoutes);
app.use(
  `${env.API_PREFIX}/warehouses/:warehouseId/zones`,
  warehouseZoneRoutes
);
app.use(`${env.API_PREFIX}/zones`, zoneRoutes);
app.use(
  `${env.API_PREFIX}/zones/:zoneId/slots`,
  zoneSlotRoutes
);

app.use(
  `${env.API_PREFIX}/slots`,
  slotRoutes
);

app.use(`${env.API_PREFIX}/storage`, storageRoutes);

app.use(
  `${env.API_PREFIX}/assignments`,
  assignmentRoutes
);

app.use(
  `${env.API_PREFIX}/relocations`,
  relocationRoutes
);

app.use(
  `${env.API_PREFIX}/tracking`,
  trackingRoutes
);

app.use(
  `${env.API_PREFIX}/picking`,
  pickingRoutes
);

app.use(
  `${env.API_PREFIX}/dashboard`,
  dashboardRoutes
);

app.use(
  `${env.API_PREFIX}/reports`,
  reportRoutes
);

app.use(
  `${env.API_PREFIX}/audit-logs`,
  auditRoutes
);