export interface SlotCapacity {
  unit: "COUNT" | "WEIGHT" | "VOLUME";
  capacity: number;
  used: number;
  available: number;
  utilizationPercentage: number;
}

export interface SlotOccupancySummary {
  isOccupied: boolean;
  storageUnitCount: number;
  isAvailable: boolean;
}

export interface SlotLocation {
  warehouse: {
    id: string;
    code: string;
    name: string;
  };

  zone: {
    id: string;
    code: string;
    name: string;
  };
}