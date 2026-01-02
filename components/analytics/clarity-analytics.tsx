'use client';

import { useEffect } from 'react';
import clarity from '@microsoft/clarity';

export function ClarityAnalytics() {
    useEffect(() => {
        const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || 'uvab8v82t8';

        if (projectId) {
            clarity.init(projectId);
        }
    }, []);

    return null;
}
