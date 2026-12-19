export interface WarehouseSummary {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

export interface WarehousePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface OccupancySummary {
  totalZones: number;
  totalSlots: number;
  occupiedSlots: number;
  availableSlots: number;
  slotOccupancyPercentage: number;
}