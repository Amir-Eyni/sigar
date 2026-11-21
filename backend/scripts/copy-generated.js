const fs = require('fs');
const path = require('path');

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      try {
        if (fs.existsSync(destPath)) {
          const srcStat = fs.statSync(srcPath);
          const destStat = fs.statSync(destPath);
          if (srcStat.size === destStat.size && srcStat.mtimeMs <= destStat.mtimeMs) {
            continue; // Already up to date
          }
        }
        fs.copyFileSync(srcPath, destPath);
      } catch (err) {
        if (err.code === 'EBUSY' || err.code === 'EPERM') {
          // If the file is locked but already exists, we can safely continue
          if (fs.existsSync(destPath)) {
            continue;
          }
        }
        console.warn(`[copy-generated] Warning copying ${srcPath} -> ${destPath}: ${err.message}`);
      }
    }
  }
}

copyRecursive('src/generated', 'dist/generated');
