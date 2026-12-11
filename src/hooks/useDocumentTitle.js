import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | KhetSaarthi AI` : 'KhetSaarthi AI — Powered by BachatAI';
  }, [title]);
}
