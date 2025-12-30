export type ApiError = { error?: { message?: string } };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const res = await fetch(path, {
		...init,
		credentials: 'include',
		headers: {
			'content-type': 'application/json',
			...(init?.headers || {}),
		},
	});

	const contentType = res.headers.get('content-type') || '';
	const isJson = contentType.includes('application/json');
	const body = isJson ? await res.json().catch(() => null) : await res.text();

	if (!res.ok) {
		const err = (body || {
			error: { message: `Request failed: ${res.status}` },
		}) as ApiError;
		throw err;
	}

	return body as T;
}

export type Goal = {
	id: string;
	title: string;
	description: string;
	updatedAt: string;
};

export type PathVersion = {
	id: string;
	version: number;
	createdAt: string;
	generatorMeta: any;
};

export type PathData = {
	path: {
		id: string;
		version: number;
		createdAt: string;
		nodes: Array<{
			id: string;
			title: string;
			description: string;
			type: string;
			layer: string;
			estMinutes: number;
			tags: string[];
			completionCriteria: string;
			externalLink?: string | null;
			generatorMeta: any;
		}>;
		edges: Array<{
			id: string;
			sourceNodeId: string;
			targetNodeId: string;
			relationType: string;
		}>;
	};
	progress: Array<{ nodeId: string; status: string }>;
};

export const api = {
	me: () => request<{ ok: true; userId: string }>('/api/me'),
	login: (body: { email: string; password: string }) =>
		request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
	register: (body: { email: string; password: string }) =>
		request('/api/auth/register', {
			method: 'POST',
			body: JSON.stringify(body),
		}),
	logout: () => request('/api/auth/logout', { method: 'POST', body: '{}' }),

	listGoals: () => request<{ ok: true; goals: Goal[] }>('/api/goals'),
	createGoal: (body: { title: string; description: string }) =>
		request<{ ok: true; goal: Goal }>('/api/goals', {
			method: 'POST',
			body: JSON.stringify(body),
		}),
	getGoal: (goalId: string) =>
		request<{ ok: true; goal: Goal }>(`/api/goals/${goalId}`),

	listGoalPaths: (goalId: string) =>
		request<{ ok: true; versions: PathVersion[] }>(
			`/api/goals/${goalId}/paths`
		),
	generatePath: (goalId: string) =>
		request<{ ok: true; pathVersionId: string; version: number }>(
			`/api/goals/${goalId}/paths/generate`,
			{ method: 'POST', body: '{}' }
		),
	getPath: (pathVersionId: string) =>
		request<{ ok: true; path: any; progress: any[] }>(
			`/api/paths/${pathVersionId}`
		),
	addPathResource: (
		pathVersionId: string,
		body: {
			title: string;
			description: string;
			externalLink: string;
			layer: 'foundations' | 'core' | 'applied' | 'advanced';
			prereqNodeId?: string;
		}
	) =>
		request<{ ok: true; node: any; edge: any | null }>(
			`/api/paths/${pathVersionId}/resources`,
			{ method: 'POST', body: JSON.stringify(body) }
		),

	setProgress: (
		nodeId: string,
		status: 'not_started' | 'in_progress' | 'completed'
	) =>
		request(`/api/nodes/${nodeId}/progress`, {
			method: 'PUT',
			body: JSON.stringify({ status }),
		}),

	listArtifacts: () =>
		request<{ ok: true; artifacts: any[] }>('/api/artifacts'),
	createArtifact: (body: {
		nodeId: string;
		kind: 'link' | 'note';
		url?: string;
		noteText?: string;
	}) =>
		request('/api/artifacts', { method: 'POST', body: JSON.stringify(body) }),
};
