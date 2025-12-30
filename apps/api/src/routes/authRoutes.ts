import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '../db.js';

const registerSchema = z.object({
	email: z.string().email(),
	password: z.string().min(8),
});

const loginSchema = z.object({
	email: z.string().email(),
	password: z.string().min(1),
});

export async function authRoutes(app: FastifyInstance) {
	app.post('/api/auth/register', async (req, reply) => {
		const body = registerSchema.parse(req.body);

		const passwordHash = await bcrypt.hash(body.password, 12);

		const user = await prisma.user.create({
			data: { email: body.email.toLowerCase(), passwordHash },
			select: { id: true, email: true },
		});

		const token = await reply.jwtSign({ userId: user.id });
		reply.setCookie(app.cookieName, token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production',
		});

		return { ok: true, user: { id: user.id, email: user.email } };
	});

	app.post('/api/auth/login', async (req, reply) => {
		const body = loginSchema.parse(req.body);

		const user = await prisma.user.findUnique({
			where: { email: body.email.toLowerCase() },
			select: { id: true, email: true, passwordHash: true },
		});

		if (!user) {
			reply.code(401);
			return { error: { message: 'Invalid email or password' } };
		}

		const ok = await bcrypt.compare(body.password, user.passwordHash);
		if (!ok) {
			reply.code(401);
			return { error: { message: 'Invalid email or password' } };
		}

		const token = await reply.jwtSign({ userId: user.id });
		reply.setCookie(app.cookieName, token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production',
		});

		return { ok: true, user: { id: user.id, email: user.email } };
	});
}

declare module 'fastify' {
	interface FastifyInstance {
		cookieName: string;
	}
}
