import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import PasswordInput from '../components/common/PasswordInput';
import passwordResetService from '../services/passwordResetService';

const RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

/** Opened from the emailed reset link: /app/reset-password?token=... */
const ResetPasswordPage: React.FC = () => {
	const [params] = useSearchParams();
	const token = params.get('token') || '';
	const [password, setPassword] = useState('');
	const [confirm, setConfirm] = useState('');
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [done, setDone] = useState<string | null>(null);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		if (!RULE.test(password)) {
			setError('Use at least 8 characters with an uppercase letter, a lowercase letter, a number and one of @$!%*?&');
			return;
		}
		if (password !== confirm) {
			setError("The two passwords don't match.");
			return;
		}
		setSaving(true);
		try {
			setDone(await passwordResetService.resetWithLink(token, password));
		} catch (err: any) {
			setError(err.message);
		} finally {
			setSaving(false);
		}
	};

	const input =
		'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent';

	return (
		<div className='min-h-screen bg-stone-950 flex items-center justify-center p-4'>
			<div className='w-full max-w-md bg-white rounded-2xl shadow-2xl p-8'>
				{done ? (
					<div className='text-center'>
						<CheckCircle2 className='w-12 h-12 mx-auto text-green-600' />
						<h1 className='mt-4 text-2xl font-bold text-gray-900'>Password changed</h1>
						<p className='mt-2 text-gray-600'>{done}</p>
						<Link to='/app/login' className='mt-6 inline-block w-full btn-secondary rounded-lg py-2'>
							Sign in
						</Link>
					</div>
				) : !token ? (
					<div className='text-center'>
						<h1 className='text-2xl font-bold text-gray-900'>Reset link not complete</h1>
						<p className='mt-2 text-gray-600'>
							Open the link from your email again, or ask for a new one with "Forgot Password?" on the sign-in page.
						</p>
						<Link to='/app/login' className='mt-6 inline-block w-full btn-secondary rounded-lg py-2'>
							Go to sign in
						</Link>
					</div>
				) : (
					<form onSubmit={submit} className='space-y-4'>
						<div className='text-center mb-2'>
							<KeyRound className='w-12 h-12 mx-auto text-secondary-500' />
							<h1 className='mt-2 text-2xl font-bold text-gray-900'>Choose a new password</h1>
							<p className='mt-1 text-sm text-gray-600'>
								At least 8 characters, with an uppercase letter, a lowercase letter, a number and one of @$!%*?&
							</p>
						</div>
						{error && (
							<div className='bg-red-50 border border-red-200 rounded-lg p-3'>
								<p className='text-red-800 text-sm'>{error}</p>
							</div>
						)}
						<label className='block text-sm font-medium text-gray-700'>
							New password
							<div className='mt-1'>
								<PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete='new-password' required className={input} />
							</div>
						</label>
						<label className='block text-sm font-medium text-gray-700'>
							Type it again
							<div className='mt-1'>
								<PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete='new-password' required className={input} />
							</div>
						</label>
						<button type='submit' disabled={saving} className='w-full btn-secondary rounded-lg py-2 disabled:opacity-50'>
							{saving ? 'Saving...' : 'Save new password'}
						</button>
					</form>
				)}
			</div>
		</div>
	);
};

export default ResetPasswordPage;
