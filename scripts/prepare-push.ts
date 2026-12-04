import fs from 'fs';
import path from 'path';

const pushedFiles = new Set([
  '.gitignore', 'package.json', 'next.config.ts', 'tsconfig.json', 'components.json',
  'postcss.config.mjs', 'eslint.config.mjs', 'vercel.json', 'prisma/schema.prisma',
  'tailwind.config.ts', 'src/lib/auth.ts', 'src/lib/db.ts', 'src/lib/otp.ts',
  'src/lib/utils.ts', 'src/lib/helpers.ts', 'src/lib/billing.ts', 'src/lib/email.ts',
  'src/lib/currency.ts', 'src/lib/whatsapp-api.ts', 'src/lib/client/router.ts',
  'src/lib/client/auth-context.tsx', 'src/lib/client/basket.ts', 'src/lib/client/fetch-patch.ts',
  'public/robots.txt', 'src/app/layout.tsx', 'src/app/page.tsx', 'src/app/globals.css',
  'src/hooks/use-mobile.ts', 'src/hooks/use-toast.ts',
  'src/app/api/auth/login/route.ts', 'src/app/api/auth/logout/route.ts',
  'src/app/api/auth/me/route.ts', 'src/app/api/auth/register/route.ts',
  'src/app/api/auth/resend-otp/route.ts', 'src/app/api/auth/verify-otp/route.ts',
  'src/app/api/restaurants/route.ts', 'src/app/api/restaurants/[id]/route.ts',
  'src/app/api/public/restaurants/[slug]/route.ts', 'src/app/api/restaurants/[id]/menus/route.ts',
  'src/app/api/restaurants/[id]/categories/route.ts', 'src/app/api/restaurants/[id]/items/route.ts',
  'src/app/api/restaurants/[id]/items/[itemId]/route.ts',
  'src/app/api/restaurants/[id]/categories/[categoryId]/route.ts',
  'src/app/api/restaurants/[id]/tables/route.ts',
  'src/app/api/restaurants/[id]/tables/[tableId]/route.ts',
  'src/app/api/restaurants/[id]/orders/[orderId]/status/route.ts',
  'src/app/api/restaurants/[id]/orders/route.ts', 'src/app/api/restaurants/[id]/qr/route.ts',
  'src/app/api/restaurants/[id]/analytics/route.ts',
  'src/app/api/restaurants/[id]/ai-categorize/route.ts',
  'src/app/api/restaurants/[id]/import/route.ts',
  'src/components/menuforge/side-confirmation.tsx',
  'src/components/customer/order-confirmation.tsx',
  'src/components/ui/button.tsx', 'src/components/ui/input.tsx', 'src/components/ui/label.tsx',
  'src/components/ui/card.tsx', 'src/components/ui/textarea.tsx', 'src/components/ui/switch.tsx',
  'src/components/ui/badge.tsx', 'src/components/ui/separator.tsx', 'README.md'
]);

// Read all tracked files
const { execSync } = require('child_process');
const allTracked = execSync('cd /home/z/my-project && git ls-files', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter(f => !pushedFiles.has(f) && !f.includes('upload/') && !f.includes('tests/') &&
    !f.includes('mini-services/') && f !== 'bun.lock' && !f.includes('download/'));

const files: { path: string; content: string }[] = [];
for (const f of allTracked) {
  try {
    const content = fs.readFileSync('/home/z/my-project/' + f, 'utf8');
    files.push({ path: f, content });
  } catch (e) {}
}

// Split into parts of ~120KB each
const partSize = 120000;
const parts: typeof files[] = [];
let current: typeof files = [];
let currentSize = 0;
for (const file of files) {
  if (currentSize + file.content.length > partSize && current.length > 0) {
    parts.push(current);
    current = [];
    currentSize = 0;
  }
  current.push(file);
  currentSize += file.content.length;
}
if (current.length > 0) parts.push(current);

const totalParts = parts.length;
parts.forEach((part, i) => {
  const scriptContent = `import fs from 'fs';
import path from 'path';

const files: { path: string; content: string }[] = ${JSON.stringify(part)};

for (const file of files) {
  const dir = path.dirname(file.path);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file.path, file.content);
}
console.log('Extracted ' + files.length + ' files (part ${i + 1}/${totalParts})');
`;
  fs.writeFileSync('/tmp/extract_part_' + i + '.ts', scriptContent);
  console.log('Part', i, ':', part.length, 'files,', (scriptContent.length / 1024).toFixed(0), 'KB');
});

console.log('Total remaining:', files.length, 'files in', parts.length, 'parts');
