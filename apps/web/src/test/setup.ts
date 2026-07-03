import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

vi.mock('@number-flow/react', () => ({
  default: ({ value }: { value: number }) => value,
}));
