import { Buffer } from 'buffer';

const _global = globalThis as Record<string, unknown>;

if (typeof _global.process === 'undefined') {
  _global.process = {
    env: {
      NODE_ENV: import.meta.env.MODE || 'production',
    },
    version: '',
    cwd: () => '/',
  };
}

if (typeof _global.Buffer === 'undefined') {
  _global.Buffer = Buffer;
}

// @ts-expect-error Adding process.browser for compatibility
if (typeof process !== 'undefined' && !process.browser) {
  // @ts-expect-error Adding process.browser
  process.browser = true;
}
