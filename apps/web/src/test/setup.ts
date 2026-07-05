import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import '@/i18n';

vi.mock('@number-flow/react', () => ({
  default: ({ value }: { value: number }) => value,
}));

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
