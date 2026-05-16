'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    clarity?: ((...args: unknown[]) => void) & {
      q?: unknown[][];
    };
  }
}

export function ClarityAnalytics() {
  useEffect(() => {
    const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || 'uvab8v82t8';

    if (!projectId || typeof window === 'undefined') return;

    if (!window.clarity) {
      window.clarity = function (...args: unknown[]) {
        (window.clarity!.q = window.clarity!.q || []).push(args);
      };
    }

    if (document.getElementById('clarity-script')) return;

    const script = document.createElement('script');
    script.id = 'clarity-script';
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${projectId}`;

    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript?.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.head.appendChild(script);
    }
  }, []);

  return null;
}
