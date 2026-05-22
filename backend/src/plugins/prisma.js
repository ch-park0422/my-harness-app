import 'dotenv/config';
import fp from 'fastify-plugin';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

async function prismaPlugin(fastify) {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  fastify.decorate('prisma', prisma);

  // DB 연결 확인 — 실패해도 서버는 기동 유지, 개별 라우트의 try/catch가 에러를 처리
  fastify.addHook('onReady', async () => {
    try {
      await prisma.$connect();
      fastify.log.info('Database connection established.');
    } catch (err) {
      fastify.log.warn({ err }, 'Database unavailable. DB-dependent endpoints will return 500.');
    }
  });

  // Graceful shutdown — 커넥션 풀을 안전하게 해제
  fastify.addHook('onClose', async () => {
    await prisma.$disconnect();
    fastify.log.info('Database connection closed.');
  });
}

export default fp(prismaPlugin, { name: 'prisma' });
