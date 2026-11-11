import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = execSync('git ls-files "apps/web-antd/src/views/**/*.vue"', {
  encoding: 'utf8',
})
  .split('\n')
  .filter(Boolean);

for (const file of files) {
  let s;
  try {
    s = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (s.length < 1200) continue;
  const hasApi = /from ['"]#\/api|from ['"]@\/api/.test(s);
  const looksDataPage = /<Table|<Statistic|<BasicTable|<AntdTable|vxe-grid|<EchartsUI/.test(s);
  if (!hasApi && looksDataPage) {
    const hardcodedArray = /=\s*\[\s*\{\s*[a-zA-Z_$]+:\s*['"`]/.test(s);
    console.log(
      (hardcodedArray ? '[硬编码] ' : '[无API]  ') +
        file.replace('apps/web-antd/src/', ''),
    );
  }
}
