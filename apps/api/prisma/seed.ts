import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { generateMockPath } from '../src/services/mockGenerator.js';

const prisma = new PrismaClient();

async function main() {
	const email = 'demo@local.dev';
	const password = 'password123';

	const passwordHash = await bcrypt.hash(password, 12);

	const user = await prisma.user.upsert({
		where: { email },
		update: {},
		create: { email, passwordHash },
	});

	const goal = await prisma.goal.create({
		data: {
			userId: user.id,
			title: 'Agentic AI for customer self-service',
			description:
				'Build foundations and an applied path for agentic AI in a customer support context.',
		},
	});

	const generated = generateMockPath({
		goalTitle: goal.title,
		goalDescription: goal.description,
		seedKey: `${goal.id}:1`,
	});

	const pathVersion = await prisma.pathVersion.create({
		data: {
			goalId: goal.id,
			version: 1,
			generatorMeta: generated.path.meta,
		},
	});

	const entryNode = await prisma.node.create({
		data: {
			pathVersionId: pathVersion.id,
			title: generated.path.entryPodcast.title,
			description: generated.path.entryPodcast.description,
			type: 'podcast',
			layer: 'foundations',
			estMinutes: 20,
			tags: ['path-entry', 'podcast'],
			completionCriteria: 'Auto-completed on path creation.',
			externalLink: generated.path.entryPodcast.episodeUrl,
			generatorMeta: {
				whyThisEpisode: generated.path.entryPodcast.whyThisEpisode,
				...(generated.path.entryPodcast.generatorMeta || {}),
			},
		},
	});

	await prisma.progress.create({
		data: {
			userId: user.id,
			nodeId: entryNode.id,
			status: 'completed',
			completedAt: new Date(),
		},
	});

	const createdNodes = [entryNode];
	for (const n of generated.path.nodes) {
		const created = await prisma.node.create({
			data: {
				pathVersionId: pathVersion.id,
				title: n.title,
				description: n.description,
				type: n.type,
				layer: n.layer,
				estMinutes: n.estMinutes,
				tags: n.tags,
				completionCriteria: n.completionCriteria,
				externalLink: n.externalLink,
				generatorMeta: n.generatorMeta,
			},
		});
		createdNodes.push(created);
	}

	for (const e of generated.path.edges) {
		const source = createdNodes[e.sourceIndex + 1];
		const target = createdNodes[e.targetIndex + 1];
		if (!source || !target) continue;

		await prisma.edge.create({
			data: {
				pathVersionId: pathVersion.id,
				sourceNodeId: source.id,
				targetNodeId: target.id,
				relationType: e.relationType,
			},
		});
	}

	// Print credentials
	// eslint-disable-next-line no-console
	console.log('Seeded demo user:', { email, password });
}

main()
	.catch((e) => {
		// eslint-disable-next-line no-console
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
