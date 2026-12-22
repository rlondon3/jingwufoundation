import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import feedbackLicenseService, { apiError } from '../../services/feedbackLicenseService';

type Status = Awaited<ReturnType<typeof feedbackLicenseService.termsEmailStatus>>;

/**
 * Admin: the one-time email telling members about the updated Terms (the
 * Feedback section). Send it on the rollout date. A member is never sent it
 * twice, so sending again only reaches those not yet sent (new members, failures).
 */
const TermsUpdateEmailCard = () => {
	const { showToast } = useToast();
	const [status, setStatus] = useState<Status | null>(null);
	const [showPreview, setShowPreview] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const [sending, setSending] = useState(false);

	const load = () =>
		feedbackLicenseService
			.termsEmailStatus()
			.then(setStatus)
			.catch(() => setStatus(null));
	useEffect(() => {
		load();
	}, []);
	if (!status) return null;

	const send = async () => {
		setSending(true);
		try {
			const r = await feedbackLicenseService.sendTermsEmail();
			showToast(r.failed ? `Sent ${r.sent}; ${r.failed} failed` : `Sent to ${r.sent} members`, r.failed ? 'error' : 'success');
			setConfirming(false);
			await load();
		} catch (error) {
			showToast(apiError(error, 'Could not send'), 'error');
		} finally {
			setSending(false);
		}
	};

	return (
		<div className='bg-white rounded-xl shadow-lg p-6 mb-8'>
			<div className='flex items-center gap-2 mb-1'>
				<Mail className='w-5 h-5 text-primary-600' />
				<h2 className='text-lg font-semibold text-gray-900'>Updated Terms email</h2>
			</div>
			<p className='text-sm text-gray-500 mb-3'>
				One email to every member about Terms {status.terms_version}, effective {status.effective_date}. No one gets it twice.
			</p>
			<p className='text-sm text-gray-800'>
				{status.sent} sent · {status.pending} not sent yet{status.failed ? ` · ${status.failed} failed` : ''}
				{status.last_sent_at ? ` · last sent ${new Date(status.last_sent_at).toLocaleString()}` : ''}
			</p>
			{!status.email_configured && <p className='text-sm text-red-600 mt-1'>Email isn't configured on the server.</p>}
			<div className='flex flex-wrap gap-3 mt-3 text-sm'>
				<button type='button' onClick={() => setShowPreview(!showPreview)} className='text-secondary-700 hover:underline'>
					{showPreview ? 'Hide the email' : 'Read the email'}
				</button>
				{!confirming ? (
					<button
						type='button'
						onClick={() => setConfirming(true)}
						disabled={!status.pending || !status.email_configured}
						className='px-3 py-1.5 rounded-lg bg-secondary-500 text-white font-medium disabled:opacity-50'
					>
						Send to {status.pending} member{status.pending === 1 ? '' : 's'}
					</button>
				) : (
					<span className='flex items-center gap-2'>
						<span className='text-gray-700'>Send it now to {status.pending}?</span>
						<button type='button' onClick={send} disabled={sending} className='px-3 py-1.5 rounded-lg bg-red-600 text-white font-medium disabled:opacity-50'>
							{sending ? 'Sending…' : 'Yes, send'}
						</button>
						<button type='button' onClick={() => setConfirming(false)} disabled={sending} className='text-gray-600 hover:underline'>
							Cancel
						</button>
					</span>
				)}
			</div>
			{showPreview && (
				<div className='mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm'>
					<p className='font-medium text-gray-900 mb-2'>Subject: {status.preview.subject}</p>
					<pre className='whitespace-pre-wrap font-sans text-gray-700'>{status.preview.text}</pre>
				</div>
			)}
		</div>
	);
};

export default TermsUpdateEmailCard;
