import { useEffect, useState } from 'react';
import { MailCheck } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { InviteStatus, playlistError, playlistService } from '../../services/playlistService';

/**
 * For a friend who signed up through an invite: confirm your email to unlock
 * the series for you and the friend who invited you. Hidden otherwise.
 */
const ConfirmEmailBanner = () => {
	const { showToast } = useToast();
	const [status, setStatus] = useState<InviteStatus | null>(null);
	const [sending, setSending] = useState(false);
	const [sent, setSent] = useState(false);

	useEffect(() => {
		playlistService
			.inviteStatus()
			.then(setStatus)
			.catch(() => setStatus(null));
	}, []);

	if (!status?.needs_confirmation) return null;

	const resend = async () => {
		setSending(true);
		try {
			const r = await playlistService.resendConfirmation();
			if (r.verified) {
				setStatus({ ...status, needs_confirmation: false });
				return;
			}
			setSent(true);
		} catch (err) {
			showToast(playlistError(err, 'Could not send the email. Please try again later.'), 'error');
		} finally {
			setSending(false);
		}
	};

	return (
		<div className='mb-8 flex flex-wrap items-center gap-4 rounded-lg border border-amber-200 bg-amber-50 px-5 py-4'>
			<MailCheck className='w-6 h-6 text-amber-600 shrink-0' />
			<p className='m-0 flex-1 min-w-[16rem] text-gray-800'>
				<span className='font-semibold'>Confirm your email</span> to unlock{' '}
				<span className='font-semibold'>{status.playlist_title}</span> for you and the friend who invited you. We
				sent the link to {status.email}.
			</p>
			<button
				type='button'
				onClick={resend}
				disabled={sending || sent}
				className='px-4 py-2 rounded-lg border border-amber-300 bg-white text-sm font-medium text-gray-800 hover:bg-amber-100 disabled:opacity-60'
			>
				{sent ? 'Sent: check your inbox' : sending ? 'Sending…' : 'Resend the email'}
			</button>
		</div>
	);
};

export default ConfirmEmailBanner;
