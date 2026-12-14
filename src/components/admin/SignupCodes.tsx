import React, { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import couponService, { LaunchCode, LaunchCodes } from '../../services/couponService';
import { apiError } from '../../services/newsletterService';
import { useToast } from '../../contexts/ToastContext';

/** Why Stripe won't take the code (so it isn't emailed), or null if it's live */
const notSentReason = (c: LaunchCode) =>
	c.stripe.error
		? "Couldn't reach Stripe to check it"
		: c.stripe.found === false
		? 'Not in Stripe: not sent'
		: !c.stripe.valid
		? `Stripe: ${c.stripe.reason}. Not sent`
		: null;

const Switch: React.FC<{
	on: boolean;
	label: string;
	disabled?: boolean;
	onToggle: () => void;
}> = ({ on, label, disabled, onToggle }) => (
	<button
		type='button'
		role='switch'
		aria-checked={on}
		aria-label={label}
		disabled={disabled}
		onClick={onToggle}
		className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
			on ? 'bg-primary-600' : 'bg-gray-300'
		}`}
	>
		<span
			className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
				on ? 'translate-x-5' : 'translate-x-0.5'
			}`}
		/>
	</button>
);

/**
 * Course launch codes (set in the course editor) and where they're emailed:
 * newsletter sign-ups and/or new platform accounts. New newsletter
 * subscribers never get both a discount and the free ebook, so the
 * newsletter switch is locked while the ebook is on.
 */
const SignupCodes: React.FC = () => {
	const { showToast } = useToast();
	const [data, setData] = useState<LaunchCodes | null>(null);
	const [saving, setSaving] = useState<number | null>(null);

	useEffect(() => {
		couponService
			.getLaunchCodes()
			.then(setData)
			.catch((error) => showToast(apiError(error, 'Failed to load sign-up codes'), 'error'));
		// Load once; showToast is recreated on every render
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const toggle = async (
		code: LaunchCode,
		changes: { send_to_newsletter?: boolean; send_to_platform?: boolean }
	) => {
		setSaving(code.course_id);
		try {
			setData(await couponService.setLaunchCodeChannels(code.course_id, changes));
			showToast('Sign-up code saved', 'success');
		} catch (error) {
			showToast(apiError(error, 'Failed to save'), 'error');
		} finally {
			setSaving(null);
		}
	};

	if (!data) return null;
	const giftOn = data.newsletter_gift_enabled;

	return (
		<div className='bg-white border border-gray-200 rounded-lg p-5'>
			<div className='flex items-center gap-2 mb-1'>
				<Mail className='w-5 h-5 text-blue-600' />
				<h3 className='text-lg font-bold text-gray-900'>Sign-up codes</h3>
			</div>
			<p className='text-sm text-gray-600 mb-4'>
				A course's launch code (set in the course editor) can be emailed to new newsletter
				subscribers and to new platform accounts. Each inbox gets it once. Stripe is asked first:
				a code it won't accept at checkout (expired, used up, turned off) isn't sent.
				{giftOn && (
					<>
						{' '}
						<strong>The newsletter free ebook is on</strong>, so codes can't go to newsletter
						sign-ups: new subscribers get either the ebook or a discount, never both.
					</>
				)}
			</p>

			{data.codes.length === 0 ? (
				<p className='text-sm text-gray-500'>
					No course has a launch code yet. Add one in the course editor, under Launch code.
				</p>
			) : (
				<ul className='divide-y divide-gray-100'>
					{data.codes.map((c) => {
						const discount = c.stripe.discount;
						const problem = notSentReason(c);
						const busy = saving === c.course_id;
						const newsletterLocked = giftOn && !c.send_to_newsletter;
						return (
							<li key={c.course_id} className='py-4 flex flex-wrap items-center justify-between gap-4'>
								<div className='min-w-0'>
									<div className='flex flex-wrap items-center gap-2'>
										<span className='px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-mono text-sm font-medium'>
											{c.code}
										</span>
										{discount && <span className='text-sm font-medium text-gray-700'>{discount}</span>}
										{problem ? (
											<span className='px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700'>
												{problem}
											</span>
										) : (
											<span className='px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800'>
												Live in Stripe
												{c.stripe.max_redemptions
													? `: used ${c.stripe.times_redeemed ?? 0} of ${c.stripe.max_redemptions}`
													: ''}
											</span>
										)}
									</div>
									<p className='mt-1 text-sm text-gray-700'>
										{c.title}
										{c.coming_soon && (
											<span className='ml-2 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800'>
												Coming soon
											</span>
										)}
									</p>
									<p className='text-xs text-gray-500'>
										Emailed to {c.sent_count} {c.sent_count === 1 ? 'inbox' : 'inboxes'}
									</p>
									{giftOn && c.send_to_newsletter && (
										<p className='mt-1 text-xs font-medium text-red-700'>
											The free ebook is also on. New subscribers get only this discount until you
											turn one of them off.
										</p>
									)}
								</div>
								<div className='flex flex-col gap-2'>
									<label className='flex items-center justify-between gap-3 text-sm text-gray-700'>
										<span title={newsletterLocked ? 'Turn off the newsletter free ebook first' : undefined}>
											Newsletter sign-ups
										</span>
										<Switch
											on={c.send_to_newsletter}
											label={`Email ${c.code} to new newsletter subscribers`}
											disabled={busy || newsletterLocked}
											onToggle={() => toggle(c, { send_to_newsletter: !c.send_to_newsletter })}
										/>
									</label>
									<label className='flex items-center justify-between gap-3 text-sm text-gray-700'>
										<span>Platform sign-ups</span>
										<Switch
											on={c.send_to_platform}
											label={`Email ${c.code} to new platform accounts`}
											disabled={busy}
											onToggle={() => toggle(c, { send_to_platform: !c.send_to_platform })}
										/>
									</label>
								</div>
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
};

export default SignupCodes;
