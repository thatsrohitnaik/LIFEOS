import { LocalStorageAdapter } from '../../../core/storage';
import type {
  BiomarkerEntry,
  FoodStaple,
  HealthProtocol,
  HealthReport,
  HealthSettings,
  MealLog,
  ProtocolLog,
  VitalLog,
} from '../types';

/**
 * One repository per Health collection. Collections are namespaced under
 * `lifeos:health.*` and map 1:1 to a future SQLite schema.
 */
export const healthRepositories = {
  vitals: new LocalStorageAdapter<VitalLog>('health.vitals'),
  foodStaples: new LocalStorageAdapter<FoodStaple>('health.food_staples'),
  meals: new LocalStorageAdapter<MealLog>('health.meals'),
  reports: new LocalStorageAdapter<HealthReport>('health.reports'),
  biomarkers: new LocalStorageAdapter<BiomarkerEntry>('health.biomarkers'),
  protocols: new LocalStorageAdapter<HealthProtocol>('health.protocols'),
  protocolLogs: new LocalStorageAdapter<ProtocolLog>('health.protocol_logs'),
  settings: new LocalStorageAdapter<HealthSettings>('health.settings'),
};
