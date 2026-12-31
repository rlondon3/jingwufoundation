import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { AdminMembership, formatPrice, membershipError, membershipService, SIGNUPS_CLOSED_NOTE } from '../../services/membershipService';

/**
 * Admin dashboard card: the Series Pass's monthly price and whether it's open.
 * Who has a pass is shown on the Community list (pill + "Series Pass" filter).
 */
const SeriesPassSettings = ({ className = 'mb-8' }: { className?: string }) => {
	const { showToast } = useToast();
	const [data, setData] = useState<AdminMembership | null>(null);
	const [price, setPrice] = useState('');
	const [yearlyPrice, setYearlyPrice] = useState('');
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		membershipService
			.adminGet()
			.then((d) => {
				setData(d);
				setPrice(d.price_cents ? String(d.price_cents / 100) : '');
				setYearlyPrice(d.yearly_price_cents ? String(d.yearly_price_cents / 100) : '');
			})
			.catch(() => {
				/* card stays hidden if it can't load */
			});
	}, []);

	const save = async (changes: { enabled?: boolean; price_cents?: number; yearly_price_cents?: number; yearly_on_courses?: boolean }) => {
		setSaving(true);
		try {
			const saved = await membershipService.adminSave(changes);
			setData((d) => (d ? { ...d, ...saved } : d));
			showToast('Series Pass saved', 'success');
		} catch (err) {
			showToast(membershipError(err, 'Could not save.'), 'error');
		} finally {
			setSaving(false);
		}
	};

	if (!data) return null;

	const cents = Math.round(Number(price) * 100);
	const priceValid = Number.isFinite(cents) && cents >= 100 && cents <= 100000;
	const yearlyCents = Math.round(Number(yearlyPrice) * 100);
	const yearlyValid = Number.isFinite(yearlyCents) && yearlyCents >= 100 && yearlyCents <= 1000000;
	const holders = data.members.filter((m) => m.has_access).length;
	const status = data.available || data.yearly_available
		? { text: 'Sign-ups open', className: 'bg-green-100 text-green-800' }
		: { text: 'Sign-ups closed', className: 'bg-gray-100 text-gray-700' };

	return (
		<div className={`bg-white rounded-xl shadow-lg p-6 ${className}`}>
			<div className='flex flex-wrap items-center justify-between gap-4 mb-1'>
				<div className='flex items-center gap-2'>
					<Crown className='w-5 h-5 text-primary-600' />
					<h3 className='text-xl font-bold text-gray-900'>Series Pass</h3>
					<span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${status.className}`}>{status.text}</span>
				</div>
				<label className='flex items-center gap-3 cursor-pointer select-none'>
					<span className='text-sm text-gray-700'>Sign-ups {data.enabled ? 'on' : 'off'}</span>
					<button
						type='button'
						role='switch'
						aria-checked={data.enabled}
						aria-label='Series Pass sign-ups'
						disabled={saving || (!data.enabled && !data.price_cents && !data.yearly_price_cents)}
						title={!data.enabled && !data.price_cents && !data.yearly_price_cents ? 'Set a price first' : undefined}
						onClick={() => save({ enabled: !data.enabled })}
						className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-60 ${
							data.enabled ? 'bg-primary-600' : 'bg-gray-300'
						}`}
					>
						<span
							className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
								data.enabled ? 'translate-x-5' : 'translate-x-0.5'
							}`}
						/>
					</button>
				</label>
			</div>
			<p className='text-sm text-gray-600 mb-4'>
				Monthly: one Series of the member's choice in full (one switch a month; the Series they leave keeps what was out, new lessons wait until they pick it again), Series Pass articles, including up to two from each course, one Q&A session a month, the first chapters of every
				ebook, and one course of the member's choice, a module a month (3 course switches a year). Yearly: all of that,
				with every Series, course and ebook in full and one video review a month. Card or PayPal. When a pass ends, access
				pauses and progress is kept. A new price applies to new passes only; a plan with no price isn't offered.
			</p>
			<div className='flex flex-wrap items-end gap-3'>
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
							className='w-28 px-3 py-2 border border-gray-300 rounded-lg'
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
				<label className='block'>
					<span className='block text-sm font-medium text-gray-700 mb-1'>Yearly price (USD)</span>
					<div className='flex items-center gap-1'>
						<span className='text-gray-600'>$</span>
						<input
							type='number'
							min={1}
							step={0.01}
							value={yearlyPrice}
							onChange={(e) => setYearlyPrice(e.target.value)}
							placeholder='599.99'
							className='w-28 px-3 py-2 border border-gray-300 rounded-lg'
						/>
					</div>
				</label>
				<button
					type='button'
					onClick={() => save({ yearly_price_cents: yearlyCents })}
					disabled={saving || !yearlyValid || yearlyCents === data.yearly_price_cents}
					className='px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-40'
				>
					Save yearly price
				</button>
				<Link to='/app/community?show=series_pass' className='ml-auto text-sm font-medium text-primary-700 hover:underline'>
					{holders} {holders === 1 ? 'student has' : 'students have'} a pass →
				</Link>
			</div>
			<label className='mt-4 flex items-start gap-2 text-sm text-gray-700 cursor-pointer'>
				<input
					type='checkbox'
					checked={data.yearly_on_courses}
					disabled={saving}
					onChange={(e) => save({ yearly_on_courses: e.target.checked })}
					className='mt-0.5 rounded text-primary-600'
				/>
				<span>
					Offer the yearly Pass on course pages
					<span className='block text-gray-500'>
						Students without a Pass see it next to Purchase Course: every course, in full.
						{!data.yearly_available && ' Shows once the yearly plan is offered.'}
					</span>
				</span>
			</label>
			<p className='mt-2 mb-0 text-sm text-gray-500'>
				{data.available || data.yearly_available
					? `Students see ${[
							data.available && `Monthly, ${formatPrice(data.price_cents)} a month`,
							data.yearly_available && `Yearly, ${formatPrice(data.yearly_price_cents)} a year`,
						]
							.filter(Boolean)
							.join(' and ')} on /elearning and their dashboard, and can sign up straight away.`
					: data.price_cents || data.yearly_price_cents
						? `Sign-ups closed: the plans show with their buttons switched off and “${SIGNUPS_CLOSED_NOTE}” Current passes keep working.`
						: 'Set a price, then switch it on.'}
			</p>
		</div>
	);
};

export default SeriesPassSettings;
