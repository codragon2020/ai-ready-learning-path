import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuthStore } from '../state/authStore';

const schema = z.object({
	email: z.string().email(),
	password: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
	const navigate = useNavigate();
	const { setUserId } = useAuthStore();
	const [error, setError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		formState: { isSubmitting },
	} = useForm<FormValues>({ resolver: zodResolver(schema) });

	useEffect(() => {
		api
			.me()
			.then((r) => {
				setUserId(r.userId);
				navigate('/dashboard');
			})
			.catch(() => {
				// not logged in
			});
	}, [navigate, setUserId]);

	async function onSubmit(values: FormValues) {
		setError(null);
		try {
			await api.login(values);
			const me = await api.me();
			setUserId(me.userId);
			navigate('/dashboard');
		} catch (e: any) {
			setError(e?.error?.message || 'Login failed');
		}
	}

	return (
		<div className="max-w-md">
			<h1 className="text-2xl font-semibold">Login</h1>
			<p className="muted mt-1">
				Use the seeded account: demo@local.dev / password123
			</p>

			{error ? (
				<div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
					{error}
				</div>
			) : null}

			<form className="card mt-4 space-y-3" onSubmit={handleSubmit(onSubmit)}>
				<div>
					<label className="label">Email</label>
					<input className="input" type="email" {...register('email')} />
				</div>
				<div>
					<label className="label">Password</label>
					<input className="input" type="password" {...register('password')} />
				</div>
				<button className="btn w-full" disabled={isSubmitting}>
					{isSubmitting ? 'Signing in…' : 'Sign in'}
				</button>
				<div className="muted">
					Need an account?{' '}
					<Link
						className="underline"
						to="#"
						onClick={async (ev) => {
							ev.preventDefault();
							const email = (
								document.querySelector(
									'input[type=email]'
								) as HTMLInputElement | null
							)?.value;
							const password = (
								document.querySelector(
									'input[type=password]'
								) as HTMLInputElement | null
							)?.value;
							if (!email || !password) {
								setError('Enter email + password, then click register.');
								return;
							}
							try {
								await api.register({ email, password });
								const me = await api.me();
								setUserId(me.userId);
								navigate('/dashboard');
							} catch (e: any) {
								setError(e?.error?.message || 'Register failed');
							}
						}}
					>
						Register
					</Link>
				</div>
			</form>
		</div>
	);
}
