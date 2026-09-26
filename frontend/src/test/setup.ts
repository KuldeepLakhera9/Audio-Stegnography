import '@testing-library/jest-dom';

// Polyfills for browser APIs in JSDOM
if (typeof window !== 'undefined') {
  window.URL.createObjectURL = () => 'blob:mock-audio-url';
  window.URL.revokeObjectURL = () => {};

  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  HTMLCanvasElement.prototype.getContext = () => {
    return {
      clearRect: () => {},
      beginPath: () => {},
      roundRect: () => {},
      fill: () => {},
      fillRect: () => {},
      stroke: () => {},
    } as any;
  };
}
