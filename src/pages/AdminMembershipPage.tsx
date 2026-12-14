import { useEffect, useState } from 'react';
import { Crown, Loader2 } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import {
	AdminMembership,
	formatDate,
	formatPrice,
	membershipError,
	membershipService,
} from '../services/membershipService';

const statusLabel = (m: AdminMembership['members'][number]) => {
	if (!m.has_access) return { text: m.status === 'incomplete' ? 'Payment pending' : 'Ended', cls: 'bg-gray-100 text-gray-700' };
	if (m.status === 'past_due') return { text: 'Payment failed, retrying', cls: 'bg-amber-100 text-amber-800' };
	if (m.cancel_at_period_end || m.status === 'cancelled') return { text: 'Cancelled, access to end of month', cls: 'bg-amber-50 text-amber-800' };
	return { text: 'Active', cls: 'bg-green-100 text-green-800' };
};

/** /app/admin/membership: the Series membership's price, whether it's open, and its members */
const AdminMembershipPage = () => {
	const { showToast } = useToast();
	const [data, setData] = useState<AdminMembership | null>(null);
	const [price, setPrice] = useState('');
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		membershipService
			.adminGet()
			.then((d) => {
				setData(d);
				setPrice(d.price_cents ? String(d.price_cents / 100) : '');
			})
			.catch((err) => showToast(membershipError(err, 'Could not load the membership.'), 'error'));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const save = async (changes: { enabled?: boolean; price_cents?: number }) => {
		setSaving(true);
		try {
			const saved = await membershipService.adminSave(changes);
			setData((d) => (d ? { ...d, ...saved } : d));
			showToast('Membership saved', 'success');
		} catch (err) {
			showToast(membershipError(err, 'Could not save.'), 'error');
		} finally {
			setSaving(false);
		}
	};

	if (!data) {
		return (
			<div className='flex justify-center py-16'>
				<Loader2 className='w-8 h-8 animate-spin text-gray-400' />
			</div>
		);
	}

	const cents = Math.round(Number(price) * 100);
	const priceValid = Number.isFinite(cents) && cents >= 100 && cents <= 100000;
	const active = data.members.filter((m) => m.has_access);

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6'>
				<div className='bg-white rounded-lg shadow-sm p-6'>
					<h1 className='text-2xl font-bold text-gray-900 flex items-center gap-2'>
						<Crown className='w-6 h-6 text-secondary-600' />
						Series membership
					</h1>
					<p className='text-gray-600'>
						One monthly payment (card or PayPal) for every published Series. Members are enrolled automatically,
						including in new Series. When a membership ends, those Series pause; progress is kept.
					</p>

					<div className='mt-4 flex flex-wrap items-end gap-3'>
						<label className='block'>
							<span className='block text-sm font-medium text-gray-700 mb-1'>Monthly price (USD)</span>
							<div className='flex items-center gap-1'>
								<span className='text-gray-600'>$</span>
								<input
									type='number'
									min={1}
									step={0.01}
									value={price}
									onChange={(e) => setPrice(e.target.value)}
									placeholder='29'
									className='w-32 px-3 py-2 border border-gray-300 rounded-lg'
								/>
							</div>
						</label>
						<button
							type='button'
							onClick={() => save({ price_cents: cents })}
							disabled={saving || !priceValid || cents === data.price_cents}
							className='px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-40'
						>
							Save price
						</button>
						<label className='ml-auto inline-flex items-center gap-2 text-sm font-medium text-gray-800'>
							<input
								type='checkbox'
								checked={data.enabled}
								disabled={saving || (!data.enabled && !data.price_cents)}
								onChange={(e) => save({ enabled: e.target.checked })}
								className='w-4 h-4'
							/>
							Open to new members
						</label>
					</div>
					<p className='mt-2 mb-0 text-sm text-gray-500'>
						{data.available
							? `Students see "Every Series, ${formatPrice(data.price_cents)} a month" on the Series page.`
							: data.price_cents
								? 'Closed: students don’t see the offer. Current members keep their membership.'
								: 'Set a price, then open it to new members.'}{' '}
						A new price applies to new members; current members keep the price they joined at.
					</p>
				</div>

				<div className='bg-white rounded-lg shadow-sm'>
					<div className='p-4 border-b border-gray-100 flex items-center justify-between'>
						<h2 className='m-0 text-lg font-semibold'>Members</h2>
						<span className='text-sm text-gray-600'>
							{active.length} with access · {data.members.length} ever
						</span>
					</div>
					{data.members.length === 0 ? (
						<p className='p-6 text-center text-gray-500 m-0'>No members yet.</p>
					) : (
						<div className='overflow-x-auto'>
							<table className='w-full text-sm'>
								<thead className='text-left text-gray-600 bg-gray-50'>
									<tr>
										<th className='px-4 py-2 font-medium'>Member</th>
										<th className='px-4 py-2 font-medium'>Status</th>
										<th className='px-4 py-2 font-medium'>Paid with</th>
										<th className='px-4 py-2 font-medium'>Price</th>
										<th className='px-4 py-2 font-medium'>Renews / ends</th>
									</tr>
								</thead>
								<tbody className='divide-y divide-gray-100'>
									{data.members.map((m) => {
										const s = statusLabel(m);
										return (
											<tr key={m.user_id}>
												<td className='px-4 py-2'>
													<div className='font-medium text-gray-900'>{m.name}</div>
													<div className='text-gray-500 break-all'>{m.email}</div>
												</td>
												<td className='px-4 py-2'>
													<span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.cls}`}>{s.text}</span>
												</td>
												<td className='px-4 py-2 capitalize'>{m.provider === 'stripe' ? 'Card' : 'PayPal'}</td>
												<td className='px-4 py-2'>{m.price_cents ? `${formatPrice(m.price_cents)}/mo` : '–'}</td>
												<td className='px-4 py-2'>{m.current_period_end ? formatDate(m.current_period_end) : '–'}</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

export default AdminMembershipPage;
