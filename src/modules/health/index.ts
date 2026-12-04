import type { ModuleManifest } from '../../core/types';

/**
 * Module registration manifest consumed by the OS launcher. This is the only
 * surface the core shell sees — Health's internal state stays private.
 */
export const healthModule: ModuleManifest = {
  id: 'health',
  name: 'Health',
  icon: 'heart',
  route: '/health',
  enabled: true,
  order: 1,
};

export { HealthModule } from './components/HealthModule';
