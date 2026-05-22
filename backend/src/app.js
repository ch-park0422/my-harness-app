import Fastify from 'fastify';
import prismaPlugin from './plugins/prisma.js';
import healthRoutes from './routes/health.js';
import usersRoutes from './routes/users.js';

export async function buildApp() {
  const app = Fastify({ logger: true });

  // 플러그인 — 라우트보다 먼저 등록하여 fastify.prisma 데코레이터 사용 가능
  app.register(prismaPlugin);

  // 라우트
  app.register(healthRoutes);
  app.register(usersRoutes, { prefix: '/api' });

  return app;
}
