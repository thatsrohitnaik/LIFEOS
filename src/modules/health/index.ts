import type { ModuleDefinition } from '../../core/types';
import { healthBackupSources } from './data/repositories';

/**
 * Module registration manifest consumed by the OS launcher. This is the only
 * surface the core shell sees — health's internal state stays private.
 */
export const healthModule: ModuleDefinition = {
  id: 'health',
  name: 'Health',
  description: 'Vitals, nutrition, medical records and personal protocols.',
  icon: 'heart',
  version: '0.1.0',
  subModules: [
    {
      id: 'vitals',
      name: 'Body & Vitals',
      description: 'Weight, water, sleep, waist and resting heart rate trends.',
      moduleId: 'health',
      order: 1,
    },
    {
      id: 'nutrition',
      name: 'Nutrition & Macros',
      description: 'Fast meal logging against daily protein, carb, fat and calorie targets.',
      moduleId: 'health',
      order: 2,
    },
    {
      id: 'records',
      name: 'Medical Vault',
      description: 'Local lab reports, prescriptions and extracted biomarkers.',
      moduleId: 'health',
      order: 3,
    },
    {
      id: 'protocols',
      name: 'Protocols & Notes',
      description: 'Supplement stacks, habits and guideline checklists.',
      moduleId: 'health',
      order: 4,
    },
  ],
  backupSources: healthBackupSources,
};
