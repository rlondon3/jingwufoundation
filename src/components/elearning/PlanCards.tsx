import { useEffect, useState } from 'react';
import { Check, Crown, Users } from 'lucide-react';
import api from '../../services/api';
import { formatPrice } from '../../services/membershipService';

type Offer = { available: boolean; price_cents: number; yearly_available: boolean; yearly_price_cents: number };

/** "2 months free": what the yearly price saves against twelve monthly payments */
const monthsFree = (o: Offer) => {
	if (!o.available || !o.price_cents) return undefined;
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
}: {
	icon: React.ReactNode;
	name: string;
	price: string;
	note?: string;
	items: string[];
	accent?: boolean;
}) => (
	<div
		className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${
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
	</div>
);

/** The free account and the Series Pass plans, with the prices set in the admin */
const PlanCards = () => {
	const [offer, setOffer] = useState<Offer | null>(null);
	useEffect(() => {
		api
			.get('/membership')
			.then((r) => setOffer(r.data))
			.catch(() => setOffer(null));
	}, []);
	const perMonth = (c: number) => formatPrice(c).replace(/\.00$/, '');

	return (
		<div>
			<div className={`grid gap-5 ${offer?.yearly_available ? 'md:grid-cols-3' : offer?.available ? 'md:grid-cols-2' : ''}`}>
				<Tier
					icon={<Users className='h-5 w-5 text-secondary-600' />}
					name='Free account'
					price='Free'
					items={['Free video playlists', 'The community', 'Our newsletter, with discounts and occasional giveaways*']}
				/>
				{offer?.available && (
					<Tier
						icon={<Crown className='h-5 w-5 text-secondary-600' />}
						name='Monthly Series Pass'
						price={`${perMonth(offer.price_cents)}/month`}
						items={[
							'Every playlist and Series',
							'Series Pass articles',
							'One Q&A session a month',
							'The first chapters of every ebook',
							'One course of your choice, a module a month',
						]}
					/>
				)}
				{offer?.yearly_available && (
					<Tier
						accent
						icon={<Crown className='h-5 w-5 text-secondary-600' />}
						name='Yearly Series Pass'
						price={`${perMonth(offer.yearly_price_cents)}/year`}
						note={monthsFree(offer)}
						items={['Everything in Monthly', 'Every course, whole', 'Every ebook, in full', 'One video review a month']}
					/>
				)}
			</div>
			<p className='m-0 mt-4 text-sm text-gray-500'>*Giveaways are offered from time to time while available, one per person.</p>
		</div>
	);
};

export default PlanCards;
