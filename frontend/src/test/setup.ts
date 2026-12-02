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

  if (typeof Blob !== 'undefined' && !Blob.prototype.arrayBuffer) {
    Blob.prototype.arrayBuffer = function () {
      return new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error || new Error('Blob read failed'));
        reader.readAsArrayBuffer(this);
      });
    };
  }

  HTMLCanvasElement.prototype.getContext = () => {
    return {
      clearRect: () => {},
      beginPath: () => {},
      roundRect: () => {},
      fill: () => {},
      fillRect: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      scale: () => {},
    } as any;
  };
}
