import '@testing-library/jest-dom';

// jsdom has no ResizeObserver, which Recharts' ResponsiveContainer depends on.
// Provide a no-op stub so chart components can mount in tests.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

globalThis.ResizeObserver =
  globalThis.ResizeObserver ?? (ResizeObserverStub as unknown as typeof globalThis.ResizeObserver);
