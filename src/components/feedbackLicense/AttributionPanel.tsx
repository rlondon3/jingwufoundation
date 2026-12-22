import { useEffect, useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import feedbackLicenseService, { apiError } from '../../services/feedbackLicenseService';

type Info = Awaited<ReturnType<typeof feedbackLicenseService.attribution>>;

/**
 * Admin, in the user editor: the line this member's published feedback
 * carries, their consent, and a flag that keeps their feedback unpublished.
 */
const AttributionPanel = ({ userId }: { userId: number }) => {
	const { showToast } = useToast();
	const [info, setInfo] = useState<Info | null>(null);
	useEffect(() => {
		feedbackLicenseService
			.attribution(userId)
			.then(setInfo)
			.catch(() => setInfo(null));
	}, [userId]);
	if (!info) return null;

	const flag = async (flagged: boolean) => {
		try {
			await feedbackLicenseService.setNameFlag(userId, flagged);
			setInfo({ ...info, name_flagged: flagged });
			showToast(flagged ? 'Flagged: their feedback will not be published' : 'Flag removed', 'success');
		} catch (error) {
			showToast(apiError(error, 'Could not save'), 'error');
		}
	};

	return (
		<div className='rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm space-y-1'>
			<p className='font-medium text-gray-800'>Published feedback is shown as</p>
			<p className='text-gray-900'>{info.attribution || <span className='text-gray-500'>Not set yet (name, art or years missing)</span>}</p>
			<p className='text-xs text-gray-500'>
				{info.feedback_consent && info.feedback_consent_at
					? `Agreed to publication on ${new Date(info.feedback_consent_at).toLocaleDateString()}`
					: 'Has not agreed to publication yet'}
				{info.terms_version ? ` · Terms ${info.terms_version}` : ''}
			</p>
			<label className='flex items-center gap-2 pt-1 cursor-pointer'>
				<input type='checkbox' checked={info.name_flagged} onChange={(e) => flag(e.target.checked)} />
				<span className='text-gray-700'>Flag: never publish this member's feedback</span>
			</label>
		</div>
	);
};

export default AttributionPanel;
