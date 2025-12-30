import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';

declare module '@fastify/jwt' {
	interface FastifyJWT {
		payload: { userId: string };
		user: { userId: string };
	}
}

type AuthPluginOpts = {
	cookieName: string;
};

export default fp<AuthPluginOpts>(async function authPlugin(
	app: FastifyInstance,
	opts
) {
	app.decorate(
		'requireAuth',
		async function requireAuth(req: FastifyRequest, _reply: FastifyReply) {
			await req.jwtVerify();
		}
	);

	app.get('/api/me', { preHandler: [app.requireAuth] }, async (req) => {
		return { ok: true, userId: req.user.userId };
	});

	app.post('/api/auth/logout', async (_req, reply) => {
		reply.clearCookie(opts.cookieName, {
			path: '/',
		});
		return { ok: true };
	});
});

declare module 'fastify' {
	interface FastifyInstance {
		requireAuth: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
	}
}
