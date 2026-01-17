export type MachineType = 'JCB' | 'Tractor';

export interface WorkPhoto {
  id: string;
  url: string;
  type: 'in' | 'out' | 'work' | 'challan';
  timestamp: number;
}

export interface WorkLog {
  id: string;
  machineType: MachineType;
  challanNumber: string; // Changed from registrationNumber
  clientName: string;
  siteLocation: string;
  workDate: string; // YYYY-MM-DD
  inTime: string; // HH:mm
  outTime: string | null; // HH:mm
  lunchHours: number;
  lunchMinutes: number;
  totalHours: number; // calculated hours minus lunch
  notes: string;
  photos: WorkPhoto[];
  createdAt: number;
}

export interface AppState {
  logs: WorkLog[];
  isAddingNew: boolean;
  selectedLog: WorkLog | null;
}