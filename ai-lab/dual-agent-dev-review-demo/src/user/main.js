import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHttpServer } from '../shared/http-server.js';
import { buildRoutes } from './routes.js';
import { createUserService } from './user-service.js';
import { createUserStore } from './user-store.js';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '../..');

const PORT = Number(process.env.PORT ?? 3035);
const DATA_FILE = process.env.DATA_FILE ?? resolve(projectRoot, 'data/user-data.json');
const tokenSigningKey = process.env.TOKEN_SECRET ?? 'dual-agent-demo-secret';

const store = createUserStore(DATA_FILE);
const service = createUserService({ store, secret: tokenSigningKey });
const routes = buildRoutes({ service, store, secret: tokenSigningKey });

const server = createHttpServer({
  routes,
  staticMounts: [
    { prefix: '/src/', dir: resolve(projectRoot, 'src') },
    { prefix: '/', dir: resolve(projectRoot, 'public') },
  ],
});

server.listen(PORT, () => {
  console.log(`用户管理演示已启动：http://127.0.0.1:${PORT}`);
  console.log('初始账号：13800000001 / Demo@2026（系统管理员）');
});
