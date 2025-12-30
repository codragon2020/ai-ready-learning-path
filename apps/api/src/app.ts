import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import { authRoutes } from './routes/authRoutes.js';
import { goalRoutes } from './routes/goalRoutes.js';
import { pathRoutes } from './routes/pathRoutes.js';
import { progressRoutes } from './routes/progressRoutes.js';
import { artifactRoutes } from './routes/artifactRoutes.js';
import authPlugin from './auth.js';

export async function buildApp() {
	const app = Fastify({
		logger: {
			level: process.env.LOG_LEVEL || 'info',
		},
	});

	const corsOrigin = (process.env.CORS_ORIGIN || 'http://localhost:5173')
		.split(',')
		.map((s) => s.trim())
		.filter(Boolean);

	const cookieName = process.env.COOKIE_NAME || 'alp_session';
	app.decorate('cookieName', cookieName);

	await app.register(cors, {
		origin: corsOrigin,
		credentials: true,
	});

	await app.register(cookie, {
		secret: process.env.JWT_SECRET || 'change_me',
		hook: 'onRequest',
	});

	await app.register(jwt, {
		secret: process.env.JWT_SECRET || 'change_me',
		cookie: {
			cookieName,
			signed: false,
		},
	});

	await app.register(rateLimit, {
		max: 200,
		timeWindow: '1 minute',
	});

	await app.get('/api/health', async () => ({ ok: true }));

	await app.register(authPlugin, { cookieName });
	await app.register(authRoutes);
	await app.register(goalRoutes);
	await app.register(pathRoutes);
	await app.register(progressRoutes);
	await app.register(artifactRoutes);

	return app;
}

declare module 'fastify' {
	interface FastifyInstance {
		cookieName: string;
	}
}
