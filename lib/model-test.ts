/**
 * Test utility to verify model rendering fixes
 * This can be imported and used in development to test specific models
 */

import * as THREE from 'three';
import { fixModelRenderingIssues, getModelDiagnostics } from './model-utils';

export function testModelFixes(model: THREE.Group, modelName: string): void {
    console.log(`\n=== Testing model fixes for: ${modelName} ===`);

    // Get diagnostics before fixes
    const beforeDiagnostics = getModelDiagnostics(model);
    console.log('Before fixes:', beforeDiagnostics);

    // Apply fixes
    fixModelRenderingIssues(model, {
        fixTransparency: true,
        fixRenderOrder: true,
        fixNormals: true,
        debug: true,
    });

    // Get diagnostics after fixes
    const afterDiagnostics = getModelDiagnostics(model);
    console.log('After fixes:', afterDiagnostics);

    // Report improvements
    const issuesFixed = beforeDiagnostics.materialIssues.length - afterDiagnostics.materialIssues.length;
    console.log(`Issues fixed: ${issuesFixed}`);

    console.log(`=== End test for: ${modelName} ===\n`);
}

// Export for use in browser console during development
if (typeof window !== 'undefined') {
    (window as any).testModelFixes = testModelFixes;
}