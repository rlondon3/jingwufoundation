import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import TermsOfServiceModal from '../auth/TermsOfServiceModal';
import feedbackLicenseService, {
	apiError,
	attributionPreview,
	FEEDBACK_CONSENT_TEXT,
	MAX_YEARS,
	profileError,
} from '../../services/feedbackLicenseService';

const input =
	'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent';

/**
 * Existing members, on their next sign-in: confirm first and last name, art
 * and years, agree that feedback may be published, and accept the updated
 * Terms. Shown instead of the platform until it is done.
 */
const FeedbackProfileGate = () => {
	const { user, updateUserData, logout } = useAuth();
	const { showToast } = useToast();
	const [form, setForm] = useState({ first_name: '', last_name: '', art: '', years: '' });
	const [consent, setConsent] = useState(false);
	const [terms, setTerms] = useState(false);
	const [showTerms, setShowTerms] = useState(false);
	const [error, setError] = useState('');
	const [saving, setSaving] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const [effective, setEffective] = useState('');

	// Prefill what is already known
	useEffect(() => {
		if (!user) return;
		feedbackLicenseService
			.profile(user.id)
			.then((p) => {
				setForm({
					first_name: p.first_name || '',
					last_name: p.last_name || '',
					art: p.art || '',
					years: p.years === null || p.years === undefined ? '' : String(p.years),
				});
				// e.g. "January 1, 2027"
				if (p.effective_date)
					setEffective(
						new Date(`${p.effective_date}T12:00:00Z`).toLocaleDateString('en-US', {
							year: 'numeric',
							month: 'long',
							day: 'numeric',
							timeZone: 'UTC',
						})
					);
			})
			.catch(() => {})
			.finally(() => setLoaded(true));
	}, [user?.id]);

	if (!user) return null;
	const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
	const preview = attributionPreview(form);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		const problem = profileError(form);
		if (problem) return setError(problem);
		if (!consent) return setError('Please agree that your feedback may be published, to continue.');
		if (!terms) return setError('Please agree to the Terms of Service, to continue.');
		setError('');
		setSaving(true);
		try {
			const saved = await feedbackLicenseService.complete(user.id, {
				first_name: form.first_name.trim(),
				last_name: form.last_name.trim(),
				art: form.art.trim(),
				years: Number(form.years),
				feedback_consent: true,
				terms_accepted: true,
			});
			updateUserData({
				name: saved.name,
				firstName: form.first_name.trim(),
				lastName: form.last_name.trim(),
				martial_art: form.art.trim(),
				martialArt: form.art.trim(),
				experience: Number(form.years),
				requiresFeedbackProfile: false,
				requiresTermsAcceptance: false,
			});
			showToast('Thank you. Your profile is up to date.', 'success');
		} catch (err) {
			setError(apiError(err, 'Could not save. Please try again.'));
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className='min-h-screen bg-gray-50 flex items-start sm:items-center justify-center px-4 py-10'>
			<form onSubmit={submit} className='w-full max-w-lg bg-white rounded-xl shadow-lg p-6 sm:p-8 space-y-4'>
				<div>
					<h1 className='text-2xl font-bold text-gray-900'>Before you continue</h1>
					<p className='text-sm text-gray-600 mt-1'>
						We've updated our Terms of Service{effective ? `, effective ${effective}` : ''}.{' '}
						<button type='button' onClick={() => setShowTerms(true)} className='underline text-secondary-700'>
							Please review them
						</button>
						.
					</p>
				</div>

				<div className='grid sm:grid-cols-2 gap-3'>
					<label className='text-sm'>
						<span className='block font-medium text-gray-700 mb-1'>First name</span>
						<input className={input} value={form.first_name} onChange={(e) => set('first_name', e.target.value)} autoComplete='given-name' required maxLength={40} />
					</label>
					<label className='text-sm'>
						<span className='block font-medium text-gray-700 mb-1'>Last name</span>
						<input className={input} value={form.last_name} onChange={(e) => set('last_name', e.target.value)} autoComplete='family-name' required maxLength={40} />
					</label>
				</div>
				<label className='block text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Art or arts practiced</span>
					<input className={input} value={form.art} onChange={(e) => set('art', e.target.value)} placeholder='e.g. Taijiquan, Xingyiquan' required maxLength={120} />
				</label>
				<label className='block text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Years of training</span>
					<input
						className={input}
						type='number'
						min={0}
						max={MAX_YEARS}
						step={1}
						inputMode='numeric'
						value={form.years}
						onChange={(e) => set('years', e.target.value)}
						required
					/>
				</label>
				{preview && (
					<p className='text-xs text-gray-500'>
						Feedback you send may be shown as: <span className='font-medium text-gray-700'>{preview}</span>
					</p>
				)}

				<label className='flex items-start gap-2 text-sm text-gray-700 cursor-pointer'>
					<input type='checkbox' checked={consent} onChange={(e) => setConsent(e.target.checked)} className='mt-0.5 w-4 h-4 rounded' />
					<span>{FEEDBACK_CONSENT_TEXT}</span>
				</label>
				<label className='flex items-start gap-2 text-sm text-gray-700 cursor-pointer'>
					<input
						type='checkbox'
						checked={terms}
						// Agreed in the Terms window, after reading to the end
						onChange={(e) => (e.target.checked ? setShowTerms(true) : setTerms(false))}
						className='mt-0.5 w-4 h-4 rounded'
					/>
					<span>
						I have read and agree to the updated{' '}
						<button type='button' onClick={() => setShowTerms(true)} className='underline text-secondary-700'>
							Terms of Service
						</button>
					</span>
				</label>

				{error && <p className='text-sm text-red-600' role='alert'>{error}</p>}

				<div className='flex flex-wrap items-center justify-between gap-3 pt-2'>
					<button type='button' onClick={logout} className='text-sm text-gray-500 hover:text-gray-700'>
						Sign out
					</button>
					<button
						type='submit'
						// Both agreements first (the Terms are agreed in their window, after reading to the end)
						disabled={saving || !loaded || !consent || !terms}
						className='px-5 py-2 rounded-lg bg-secondary-500 text-white font-medium hover:bg-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed'
					>
						{saving ? 'Saving…' : 'Continue'}
					</button>
				</div>
			</form>
			<TermsOfServiceModal
				isOpen={showTerms}
				onClose={() => setShowTerms(false)}
				onAccept={() => {
					setTerms(true);
					setShowTerms(false);
				}}
			/>
		</div>
	);
};

export default FeedbackProfileGate;
