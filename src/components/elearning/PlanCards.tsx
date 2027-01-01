import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Crown, Users } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { JoinButtons } from '../membership/MembershipPanel';
import {
	formatPrice,
	membershipError,
	membershipService,
	PENDING_JOIN_KEY,
	SIGNUPS_CLOSED_NOTE,
} from '../../services/membershipService';

type Offer = {
	available: boolean;
	price_cents: number;
	yearly_available: boolean;
	yearly_price_cents: number;
	renewal_terms?: { monthly: string | null; yearly: string | null };
};

/** "2 months free": what the yearly price saves against twelve monthly payments */
const monthsFree = (o: Offer) => {
	if (!o.price_cents || !o.yearly_price_cents) return undefined;
	const months = Math.round((o.price_cents * 12 - o.yearly_price_cents) / o.price_cents);
	return months >= 1 ? `${months} month${months === 1 ? '' : 's'} free` : undefined;
};

const Tier = ({
	icon,
	name,
	price,
	note,
	items,
	accent,
	children,
}: {
	icon: React.ReactNode;
	name: string;
	price: string;
	note?: string;
	items: string[];
	accent?: boolean;
	children?: React.ReactNode;
}) => (
	<div
		className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm md:w-[calc((100%-2.5rem)/3)] md:flex-none ${
			accent ? 'border-secondary-400 ring-2 ring-secondary-200' : 'border-gray-200'
		}`}
	>
		{accent && (
			<span className='absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-secondary-500 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow'>
				Recommended
			</span>
		)}
		<p className='m-0 flex items-center gap-2 text-lg font-semibold text-gray-900'>
			{icon}
			{name}
		</p>
		<p className='m-0 mt-2 text-3xl font-bold text-primary-900'>{price}</p>
		{note && <p className='m-0 mt-1 text-sm font-medium text-secondary-700'>{note}</p>}
		<ul className='m-0 mt-5 list-none space-y-2 p-0 text-gray-700'>
			{items.map((t) => (
				<li key={t} className='flex gap-2'>
					<Check className='mt-1 h-4 w-4 shrink-0 text-secondary-600' />
					<span>{t}</span>
				</li>
			))}
		</ul>
		{children && <div className='mt-auto pt-6'>{children}</div>}
	</div>
);

/** The free account and the Series Pass plans, with the prices set in the admin */
const PlanCards = () => {
	const [offer, setOffer] = useState<Offer | null>(null);
	const [busy, setBusy] = useState<string | null>(null);
	const { isAuthenticated } = useAuth();
	const { showToast } = useToast();
	const navigate = useNavigate();

	// Not signed in: create the account first; their dashboard then opens on this plan, ready to pay
	const signUp = (plan: 'monthly' | 'yearly') => {
		localStorage.setItem(PENDING_JOIN_KEY, JSON.stringify({ plan }));
		navigate('/app/login?signup');
	};
	// Signed in: straight to payment
	const join = async (provider: 'stripe' | 'paypal', plan: 'monthly' | 'yearly') => {
		setBusy(provider);
		try {
			await membershipService.checkout(provider, plan);
		} catch (err) {
			showToast(membershipError(err, 'Could not open the payment page.'), 'error');
			setBusy(null);
		}
	};
	useEffect(() => {
		api
			.get('/membership')
			.then((r) => setOffer(r.data))
			.catch(() => setOffer(null));
	}, []);
	const perMonth = (c: number) => formatPrice(c).replace(/\.00$/, '');
	const monthly = !!offer && offer.price_cents > 0;
	const yearly = !!offer && offer.yearly_price_cents > 0;
	const closed = !!offer && !offer.available && !offer.yearly_available;
	const buttons = (plan: 'monthly' | 'yearly', off: boolean) =>
		isAuthenticated ? (
			<JoinButtons busy={busy} join={join} plan={plan} stacked closed={off} terms={offer?.renewal_terms?.[plan]} />
		) : (
			<button
				type='button'
				onClick={() => signUp(plan)}
				disabled={off}
				className='w-full rounded-lg bg-secondary-500 px-5 py-2.5 font-semibold text-white hover:bg-secondary-600 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-secondary-500'
			>
				Sign up
			</button>
		);

	return (
		<div>
			{/* Each card a third of the row, centered: one or two cards keep the same size */}
			<div className='flex flex-col gap-5 md:flex-row md:justify-center'>
				<Tier
					icon={<Users className='h-5 w-5 text-secondary-600' />}
					name='Free account'
					price='Free'
					note='No card needed'
					items={['The first videos of every Series', 'The community', 'Our newsletter, with discounts and occasional giveaways*']}
				>
					{!isAuthenticated && (
						<button
							type='button'
							onClick={() => {
								localStorage.removeItem(PENDING_JOIN_KEY);
								navigate('/app/login?signup');
							}}
							className='w-full rounded-lg bg-secondary-500 px-5 py-2.5 font-semibold text-white hover:bg-secondary-600'
						>
							Sign up
						</button>
					)}
				</Tier>
				{offer && monthly && (
					<Tier
						icon={<Crown className='h-5 w-5 text-secondary-600' />}
						name='Monthly Series Pass'
						price={`${perMonth(offer.price_cents)}/month`}
						items={[
							'One Series of your choice, in full (switch once a month)',
							'Series Pass articles, including up to two from each course',
							'One Q&A session a month',
							'The first chapters of every ebook',
							'One course of your choice, a module a month',
						]}
					>
						{buttons('monthly', !offer.available)}
					</Tier>
				)}
				{offer && yearly && (
					<Tier
						accent
						icon={<Crown className='h-5 w-5 text-secondary-600' />}
						name='Yearly Series Pass'
						price={`${perMonth(offer.yearly_price_cents)}/year`}
						note={monthsFree(offer)}
						items={[...(monthly ? ['Everything in Monthly'] : []), 'Every Series, in full', 'Every course, whole', 'Every ebook, in full', 'One video review a month']}
					>
						{buttons('yearly', !offer.yearly_available)}
					</Tier>
				)}
			</div>
			{closed && <p className='m-0 mt-6 text-center text-lg font-medium text-gray-800'>{SIGNUPS_CLOSED_NOTE}</p>}
			<p className='m-0 mt-4 text-sm text-gray-500'>*Giveaways are offered from time to time while available, one per person.</p>
		</div>
	);
};

export default PlanCards;
