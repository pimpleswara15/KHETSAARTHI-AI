import { Component, useCallback, useEffect, useState } from 'react';
import { Box, RotateCcw } from 'lucide-react';

function checkWebGLSupport() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class ThreeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function WebGLCanvasBoundary({ fallbackTitle, fallbackDescription, children }) {
  const [webglAvailable, setWebglAvailable] = useState(true);
  // GPU context loss (mobile backgrounding, driver reset, tab eviction) leaves a
  // frozen canvas, so we detect it and offer a clean re-mount instead.
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  useEffect(() => {
    setWebglAvailable(checkWebGLSupport());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    // webglcontextlost does not bubble, but it is observable in the capture phase.
    const handleContextLost = (event) => {
      if (event.target instanceof HTMLCanvasElement) {
        event.preventDefault();
        setContextLost(true);
      }
    };

    window.addEventListener('webglcontextlost', handleContextLost, true);
    return () => window.removeEventListener('webglcontextlost', handleContextLost, true);
  }, []);

  const retry = useCallback(() => {
    setWebglAvailable(checkWebGLSupport());
    setContextLost(false);
    setCanvasKey((k) => k + 1);
  }, []);

  const fallbackUI = (
    <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-[#2D4838]/10 bg-[#EAE3D6] p-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#2D4838] border border-[#2D4838]/10">
        <Box className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm font-semibold text-[#2D4838]">
        {fallbackTitle || 'Interactive 3D Fallback'}
      </p>
      <p className="mt-1 max-w-sm text-xs text-[#5E6B5F]">
        {fallbackDescription ||
          'WebGL rendering is unavailable on this device or browser. Core agricultural intelligence tools remain fully functional.'}
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2D4838]/15 bg-white px-3 text-xs font-semibold text-[#2D4838] hover:bg-[#F3EDE2]"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry 3D scene
      </button>
    </div>
  );

  if (!webglAvailable || contextLost) {
    return fallbackUI;
  }

  return (
    <ThreeErrorBoundary key={canvasKey} fallback={fallbackUI}>
      {children}
    </ThreeErrorBoundary>
  );
}
