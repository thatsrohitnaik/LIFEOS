import { LocalRepository } from '../../../core/storage';
import type { BackupSource } from '../../../core/types';
import type {
  Biomarker,
  FoodStaple,
  HealthReport,
  MealLog,
  Protocol,
  ProtocolLog,
  VitalRecord,
} from '../types';

/**
 * One repository per health collection. Collection keys are namespaced under
 * `lifeos:health.*` in localStorage and mirrored 1:1 by a future SQLite schema.
 */
export const healthRepositories = {
  vitals: new LocalRepository<VitalRecord>('health.vitals'),
  foodStaples: new LocalRepository<FoodStaple>('health.food_staples'),
  meals: new LocalRepository<MealLog>('health.meals'),
  reports: new LocalRepository<HealthReport>('health.reports'),
  biomarkers: new LocalRepository<Biomarker>('health.biomarkers'),
  protocols: new LocalRepository<Protocol>('health.protocols'),
  protocolLogs: new LocalRepository<ProtocolLog>('health.protocol_logs'),
};

export const healthBackupSources: readonly BackupSource[] = Object.values(healthRepositories);
