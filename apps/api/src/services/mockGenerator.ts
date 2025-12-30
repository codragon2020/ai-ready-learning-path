import type { Layer, NodeType, RelationType } from '@prisma/client';

export type GeneratorOutput = {
	goal: { title: string; description: string };
	path: {
		entryPodcast: {
			title: string;
			description: string;
			episodeUrl: string;
			whyThisEpisode: string;
			generatorMeta?: { isFallback?: boolean };
		};
		meta: {
			timeBudgetHoursPerWeek: number;
			learnerLevel: string;
			focus: string[];
		};
		nodes: Array<{
			title: string;
			description: string;
			type: NodeType;
			layer: Layer;
			estMinutes: number;
			tags: string[];
			completionCriteria: string;
			externalLink?: string;
			generatorMeta: Record<string, unknown>;
		}>;
		edges: Array<{
			sourceIndex: number;
			targetIndex: number;
			relationType: RelationType;
		}>;
	};
};

function hashStringToInt(input: string): number {
	let h = 2166136261;
	for (let i = 0; i < input.length; i++) {
		h ^= input.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

function buildCourseraFreeSearchUrl(query: string) {
	const q = encodeURIComponent(query);
	return `https://www.coursera.org/search?query=${q}&skills=Artificial%20Intelligence&skills=Generative%20AI&sortBy=BEST_MATCH`;
}

function difficultyFromRank(rank: number, total: number) {
	if (total <= 1) return 'beginner';
	const p = rank / (total - 1);
	if (p < 0.34) return 'beginner';
	if (p < 0.67) return 'intermediate';
	return 'advanced';
}

function makeRng(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

function pickEntryPodcastEpisode(theme: string, rnd: () => number) {
	const episodes = {
		agentic: [
			{
				title:
					'Ep 57 - When Machines Decide: How Agentic AI Orchestration Delivers Real Resolution',
				url: 'https://podcast.aireadyrva.com/2433144/episodes/18310131-ep-57-when-machines-decide-how-agentic-ai-orchestration-delivers-real-resolution',
			},
		],
		foundations: [
			{
				title:
					'Ep 55 - Gradient Descent: How A Simple Step-By-Step Algorithm Teaches Machines To Think',
				url: 'https://podcast.aireadyrva.com/2433144/episodes/18210474-ep-55-gradient-descent-how-a-simple-step-by-step-algorithm-teaches-machines-to-think',
			},
			{
				title:
					'Ep 54 - Access is Destiny: Opening Doors To AI With Mark Cuban Foundation And AI Ready RVA',
				url: 'https://podcast.aireadyrva.com/2433144/episodes/18236437-ep-54-access-is-destiny-opening-doors-to-ai-with-mark-cuban-foundation-and-ai-ready-rva',
			},
		],
		leadership: [
			{
				title:
					'Ep 54 - Access is Destiny: Opening Doors To AI With Mark Cuban Foundation And AI Ready RVA',
				url: 'https://podcast.aireadyrva.com/2433144/episodes/18236437-ep-54-access-is-destiny-opening-doors-to-ai-with-mark-cuban-foundation-and-ai-ready-rva',
			},
		],
	} as const;

	const bucket =
		theme === 'Agentic Systems'
			? episodes.agentic
			: theme === 'Leadership'
			? episodes.leadership
			: episodes.foundations;

	const chosen = bucket[Math.floor(rnd() * bucket.length)] || null;

	if (!chosen) {
		return {
			title: `Podcast Entry: ${theme}`,
			episodeUrl: 'https://podcast.aireadyrva.com/',
			isFallback: true,
		};
	}

	return {
		title: chosen.title,
		episodeUrl: chosen.url,
		isFallback: false,
	};
}

export function generateMockPath(params: {
	goalTitle: string;
	goalDescription: string;
	seedKey: string;
}): GeneratorOutput {
	const seed = hashStringToInt(params.seedKey);
	const rnd = makeRng(seed);

	const theme = params.goalTitle.toLowerCase().includes('agent')
		? 'Agentic Systems'
		: params.goalTitle.toLowerCase().includes('lead')
		? 'Leadership'
		: 'Foundations';

	const picked = pickEntryPodcastEpisode(theme, rnd);

	const entryPodcast = {
		title: picked.title,
		description:
			'Orientation episode to frame how to approach this learning path.',
		episodeUrl: picked.episodeUrl,
		whyThisEpisode:
			theme === 'Agentic Systems'
				? 'Start here to build the right mental model for agentic systems (orchestration, autonomy boundaries, and real-world reliability) before you build.'
				: theme === 'Leadership'
				? 'Start here to frame this path in terms of people, change-management, and responsible adoption—not just tools.'
				: 'Start here to ground the path in core concepts and intuitions before jumping into implementation details.',
		generatorMeta: { isFallback: picked.isFallback, theme },
	};

	const layers: Layer[] = ['foundations', 'core', 'applied', 'advanced'];
	const nodeTypes: NodeType[] = [
		'concept',
		'skill',
		'resource',
		'project',
		'assessment',
	];

	const nodeCount = 18 + Math.floor(rnd() * 8); // 18–25

	const nodes: GeneratorOutput['path']['nodes'] = [];
	const foundationLearningTotal = Math.max(3, Math.ceil(nodeCount * 0.35));
	let foundationLearningSeen = 0;
	for (let i = 0; i < nodeCount; i++) {
		const layer =
			layers[
				Math.min(layers.length - 1, Math.floor((i / nodeCount) * layers.length))
			];
		const type = nodeTypes[Math.floor(rnd() * nodeTypes.length)];
		const nodeTitle = `${layer.toUpperCase()}: ${type} ${i + 1}`;

		const isFoundationLearningNode =
			layer === 'foundations' &&
			(type === 'skill' || type === 'concept' || type === 'resource');

		const difficulty = isFoundationLearningNode
			? difficultyFromRank(foundationLearningSeen, foundationLearningTotal)
			: undefined;

		const externalLink = isFoundationLearningNode
			? buildCourseraFreeSearchUrl(
					`free ${params.goalTitle} ${nodeTitle} ${difficulty ?? ''}`.trim()
			  )
			: type === 'resource'
			? 'https://example.com'
			: undefined;
		if (isFoundationLearningNode) foundationLearningSeen++;

		nodes.push({
			title: nodeTitle,
			description: `A ${type} node for ${params.goalTitle}.`,
			type,
			layer,
			estMinutes: 30 + Math.floor(rnd() * 90),
			tags: [theme.toLowerCase().replace(/\s+/g, '-')],
			completionCriteria:
				type === 'project'
					? 'Ship a small demo and link it.'
					: 'Write a short summary note.',
			externalLink,
			generatorMeta: {
				seed,
				index: i + 1,
				...(difficulty
					? { difficulty, foundationRank: foundationLearningSeen }
					: {}),
			},
		});
	}

	// Ensure 3–5 project nodes
	const projectIndices = nodes
		.map((n, idx) => ({ n, idx }))
		.filter((x) => x.n.type === 'project')
		.map((x) => x.idx);

	for (let needed = 3 - projectIndices.length; needed > 0; needed--) {
		const idx = Math.floor(rnd() * nodes.length);
		nodes[idx] = {
			...nodes[idx],
			type: 'project',
			completionCriteria: 'Ship a small demo and link it.',
		};
	}

	// Ensure >=2 assessments
	const assessCount = nodes.filter((n) => n.type === 'assessment').length;
	for (let needed = 2 - assessCount; needed > 0; needed--) {
		const idx = Math.floor(rnd() * nodes.length);
		nodes[idx] = {
			...nodes[idx],
			type: 'assessment',
			completionCriteria:
				'Complete the assessment and record your score/notes.',
		};
	}

	// Create a simple DAG: each node depends on an earlier node
	const edges: GeneratorOutput['path']['edges'] = [];
	for (let i = 1; i < nodes.length; i++) {
		const prereq = Math.floor(rnd() * i);
		edges.push({
			sourceIndex: prereq,
			targetIndex: i,
			relationType: 'prerequisite_of',
		});

		if (rnd() < 0.25) {
			const related = Math.floor(rnd() * i);
			edges.push({
				sourceIndex: related,
				targetIndex: i,
				relationType: 'related_to',
			});
		}
	}

	return {
		goal: { title: params.goalTitle, description: params.goalDescription },
		path: {
			entryPodcast,
			meta: {
				timeBudgetHoursPerWeek: 5,
				learnerLevel: 'intermediate',
				focus: ['systems', 'agents'],
			},
			nodes,
			edges,
		},
	};
}
