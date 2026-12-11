import { Component, useEffect, useState } from 'react';
import { Box } from 'lucide-react';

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

  useEffect(() => {
    setWebglAvailable(checkWebGLSupport());
  }, []);

  const fallbackUI = (
    <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-[#173F2A]/10 bg-[#EDF2EE] p-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#286B45] border border-[#173F2A]/10">
        <Box className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm font-semibold text-[#173F2A]">
        {fallbackTitle || 'Interactive 3D Fallback'}
      </p>
      <p className="mt-1 max-w-sm text-xs text-[#64748B]">
        {fallbackDescription ||
          'WebGL rendering is unavailable on this device or browser. Core agricultural intelligence tools remain fully functional.'}
      </p>
    </div>
  );

  if (!webglAvailable) {
    return fallbackUI;
  }

  return <ThreeErrorBoundary fallback={fallbackUI}>{children}</ThreeErrorBoundary>;
}
