import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../state/authStore';
import { api } from '../lib/api';

export default function Layout() {
	const navigate = useNavigate();
	const { userId, setUserId } = useAuthStore();

	async function logout() {
		try {
			await api.logout();
		} finally {
			setUserId(null);
			navigate('/login');
		}
	}

	return (
		<div>
			<header className="border-b border-slate-200 bg-white">
				<div className="container flex items-center justify-between py-3">
					<Link to="/dashboard" className="font-semibold">
						Learning Path Graph
					</Link>
					<nav className="flex items-center gap-2">
						<Link className="btn-secondary" to="/dashboard">
							Dashboard
						</Link>
						<Link className="btn-secondary" to="/evidence">
							Evidence Vault
						</Link>
						<Link className="btn-secondary" to="/sprints">
							Sprint Planner
						</Link>
						{userId ? (
							<button className="btn" onClick={logout}>
								Logout
							</button>
						) : (
							<Link className="btn" to="/login">
								Login
							</Link>
						)}
					</nav>
				</div>
			</header>

			<main className="container py-6">
				<Outlet />
			</main>

			<footer className="container pb-8">
				<div className="muted">
					MVP: progress + artifacts are stored in your database.
				</div>
			</footer>
		</div>
	);
}
