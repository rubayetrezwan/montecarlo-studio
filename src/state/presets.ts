import type { Model } from '../core/types';
import { newId } from './scenario';

export interface Preset {
  id: string;
  label: string;
  build: () => Model;
}

export const PRESETS: Preset[] = [
  {
    id: 'startup-profit',
    label: 'Startup profit',
    build: (): Model => ({
      variables: [
        { id: newId(), name: 'revenue', dist: 'normal', params: { mean: 100, sd: 25 } },
        { id: newId(), name: 'cost', dist: 'triangular', params: { min: 40, mode: 55, max: 80 } },
      ],
      formula: 'revenue - cost',
      trials: 10000,
      seed: 42,
    }),
  },
  {
    id: 'project-cost',
    label: 'Project cost estimate',
    build: (): Model => ({
      variables: [
        { id: newId(), name: 'design', dist: 'pert', params: { min: 5, mode: 8, max: 15 } },
        { id: newId(), name: 'build', dist: 'pert', params: { min: 20, mode: 30, max: 55 } },
        { id: newId(), name: 'testing', dist: 'pert', params: { min: 8, mode: 12, max: 25 } },
      ],
      formula: 'design + build + testing',
      trials: 10000,
      seed: 7,
    }),
  },
  {
    id: 'coffee-shop',
    label: 'Coffee-shop break-even',
    build: (): Model => ({
      variables: [
        { id: newId(), name: 'cups', dist: 'normal', params: { mean: 220, sd: 40 } },
        { id: newId(), name: 'price', dist: 'uniform', params: { min: 3.5, max: 5 } },
        { id: newId(), name: 'fixed', dist: 'constant', params: { value: 600 } },
        { id: newId(), name: 'unit_cost', dist: 'triangular', params: { min: 1, mode: 1.4, max: 2 } },
      ],
      formula: 'cups * (price - unit_cost) - fixed',
      trials: 10000,
      seed: 99,
    }),
  },
];
