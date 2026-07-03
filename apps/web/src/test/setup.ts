import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import '@/i18n';

vi.mock('@number-flow/react', () => ({
  default: ({ value }: { value: number }) => value,
}));
