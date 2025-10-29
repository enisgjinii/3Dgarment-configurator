const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const modelsDir = path.join(__dirname, 'public', 'models');
const report = [];

function getFileSize(filePath) {
  return fs.statSync(filePath).size;
}

function findModels(dir) {
  const files = [];
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      files.push(...findModels(fullPath));
    } else if (item.endsWith('.glb') || item.endsWith('.gltf')) {
      files.push(fullPath);
    }
  }
  return files;
}

const models = findModels(modelsDir);

for (const model of models) {
  const sizeBefore = getFileSize(model);
  const tempOutput = model + '.temp';
  try {
    execSync(`gltf-transform optimize "${model}" "${tempOutput}" --compress draco`, {
      stdio: 'inherit',
    });
    const sizeAfter = getFileSize(tempOutput);
    fs.renameSync(tempOutput, model);
    report.push({
      file: path.relative(__dirname, model),
      before: sizeBefore,
      after: sizeAfter,
      saved: sizeBefore - sizeAfter,
      percent: (((sizeBefore - sizeAfter) / sizeBefore) * 100).toFixed(2),
    });
  } catch (error) {
    console.error(`Failed to optimize ${model}:`, error.message);
  }
}

let totalBefore = 0;
let totalAfter = 0;
let totalSaved = 0;

report.forEach((item) => {
  totalBefore += item.before;
  totalAfter += item.after;
  totalSaved += item.saved;
});

const markdown = `# 3D Model Compression Report

Generated on ${new Date().toISOString()}

## Summary
- Total models: ${report.length}
- Total size before: ${(totalBefore / 1024 / 1024).toFixed(2)} MB
- Total size after: ${(totalAfter / 1024 / 1024).toFixed(2)} MB
- Total saved: ${(totalSaved / 1024 / 1024).toFixed(2)} MB (${((totalSaved / totalBefore) * 100).toFixed(2)}%)

## Details

| File | Before (KB) | After (KB) | Saved (KB) | Saved (%) |
|------|-------------|------------|------------|----------|
${report.map((item) => `| ${item.file} | ${(item.before / 1024).toFixed(2)} | ${(item.after / 1024).toFixed(2)} | ${(item.saved / 1024).toFixed(2)} | ${item.percent}% |`).join('\n')}

`;

fs.writeFileSync(path.join(__dirname, 'compression-report.md'), markdown);

console.log('Compression complete. Report saved to compression-report.md');
