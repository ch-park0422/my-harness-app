import { errorSchema } from '../schemas/error.js';

const userSchema = {
  type: 'object',
  properties: {
    id: { type: 'integer' },
    name: { type: 'string' },
    email: { type: 'string', format: 'email' },
  },
};

async function usersRoutes(fastify) {
  fastify.get('/users', {
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            data: { type: 'array', items: userSchema },
          },
        },
        500: errorSchema,
      },
    },
  }, async (request, reply) => {
    try {
      const users = await request.server.prisma.user.findMany({
        select: { id: true, email: true, name: true },
      });
      return { data: users };
    } catch (err) {
      request.log.error({ err }, 'Failed to fetch users');
      return reply.code(500).send({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Failed to fetch users from the database.',
      });
    }
  });
}

export default usersRoutes;
