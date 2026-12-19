import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import authRoutes from "./modules/auth/auth.routes";
import warehouseRoutes from "./modules/warehouses/warehouse.routes";
import {
  warehouseZoneRoutes,
  zoneRoutes
} from "./modules/zones/zone.routes";

export const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use(`${env.API_PREFIX}/auth`, authRoutes);
app.use(`${env.API_PREFIX}/warehouses`, warehouseRoutes);
app.use(
  `${env.API_PREFIX}/warehouses/:warehouseId/zones`,
  warehouseZoneRoutes
);
app.use(`${env.API_PREFIX}/zones`, zoneRoutes);
