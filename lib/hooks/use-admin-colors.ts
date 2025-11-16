import { useEffect, useState } from 'react';

export function useAdminColors() {
  const [colors, setColors] = useState<string[] | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch('/api/models')
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        if (data && Array.isArray(data.colors)) {
          setColors(data.colors.map((c: any) => c.hex.toLowerCase()));
        }
      })
      .catch(() => {})
      .finally(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  return colors;
}
