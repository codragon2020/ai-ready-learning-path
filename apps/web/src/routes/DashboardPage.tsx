import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type Goal } from '../lib/api';
import { useAuthStore } from '../state/authStore';

export default function DashboardPage() {
	const navigate = useNavigate();
	const { userId, setUserId } = useAuthStore();
	const [goals, setGoals] = useState<Goal[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [isCreating, setIsCreating] = useState(false);

	useEffect(() => {
		api
			.me()
			.then((r) => setUserId(r.userId))
			.catch(() => {
				setUserId(null);
				navigate('/login');
			});
	}, [navigate, setUserId]);

	useEffect(() => {
		if (!userId) return;
		api
			.listGoals()
			.then((r) => setGoals(r.goals))
			.catch((e: any) => setError(e?.error?.message || 'Failed to load goals'));
	}, [userId]);

	async function createGoal() {
		setError(null);
		try {
			const trimmedTitle = title.trim();
			const trimmedDescription = description.trim();
			if (!trimmedTitle || !trimmedDescription) {
				setError('Please provide both a title and description.');
				return;
			}
			setIsCreating(true);
			const r = await api.createGoal({
				title: trimmedTitle,
				description: trimmedDescription,
			});
			setGoals((prev) => [r.goal, ...prev]);
			setTitle('');
			setDescription('');
			navigate(`/goals/${r.goal.id}`);
		} catch (e: any) {
			setError(e?.error?.message || 'Failed to create goal');
		} finally {
			setIsCreating(false);
		}
	}

	return (
		<div>
			<div className="flex items-start justify-between gap-4">
				<div>
					<h1 className="text-2xl font-semibold">Dashboard</h1>
					<p className="muted mt-1">
						Create a goal, generate a path, and view it as a graph.
					</p>
				</div>
			</div>

			{error ? (
				<div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
					{error}
				</div>
			) : null}

			<div className="mt-4 grid gap-4 lg:grid-cols-2">
				<div className="card">
					<h2 className="text-lg font-semibold">New Goal</h2>
					<div className="mt-3 space-y-3">
						<div>
							<label className="label">Title</label>
							<input
								className="input"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
							/>
						</div>
						<div>
							<label className="label">Description</label>
							<textarea
								className="input"
								rows={4}
								value={description}
								onChange={(e) => setDescription(e.target.value)}
							/>
						</div>
						{!title.trim() || !description.trim() ? (
							<div className="muted">
								Add a title and a short description to enable goal creation.
							</div>
						) : null}
						<button
							className="btn"
							onClick={createGoal}
							disabled={isCreating || !title.trim() || !description.trim()}
						>
							{isCreating ? 'Creating…' : 'Create goal'}
						</button>
					</div>
				</div>

				<div className="card">
					<h2 className="text-lg font-semibold">Your Goals</h2>
					<div className="mt-3 space-y-2">
						{goals.length === 0 ? (
							<div className="muted">No goals yet.</div>
						) : null}
						{goals.map((g) => (
							<Link
								key={g.id}
								to={`/goals/${g.id}`}
								className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
							>
								<div className="font-medium">{g.title}</div>
								<div className="muted line-clamp-2">{g.description}</div>
							</Link>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}
