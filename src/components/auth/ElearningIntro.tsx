import { useEffect, useState } from 'react';
import { Check, Crown, Users } from 'lucide-react';
import api from '../../services/api';
import { formatPrice } from '../../services/membershipService';

type Offer = { available: boolean; price_cents: number; yearly_available: boolean; yearly_price_cents: number };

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
	<div className={`flex flex-col rounded-xl p-4 backdrop-blur-lg ${accent ? 'bg-secondary-500/25 ring-1 ring-secondary-300/60' : 'bg-white/10'}`}>
		<p className='m-0 flex items-center gap-2 font-semibold text-white'>
			{icon}
			{name}
		</p>
		<p className='m-0 mt-1 text-lg font-bold text-white'>
			{price}
		</p>
		{note && <p className='m-0 text-xs font-medium text-secondary-100'>{note}</p>}
		<ul className='m-0 mt-3 list-none space-y-1.5 p-0 text-sm text-white/90'>
			{items.map((t) => (
				<li key={t} className='flex gap-2'>
					<Check className='mt-0.5 h-4 w-4 shrink-0 text-secondary-200' />
					<span>{t}</span>
				</li>
			))}
		</ul>
	</div>
);

/** "2 months free": what the yearly price saves against twelve monthly payments */
const monthsFree = (o: Offer) => {
	if (!o.available || !o.price_cents) return undefined;
	const months = Math.round((o.price_cents * 12 - o.yearly_price_cents) / o.price_cents);
	return months >= 1 ? `${months} month${months === 1 ? '' : 's'} free` : undefined;
};

/** The sign-in page's introduction to Jing Wu Pai E-Learning: the free account and the Series Pass plans */
const ElearningIntro = () => {
	const [offer, setOffer] = useState<Offer | null>(null);
	useEffect(() => {
		api
			.get('/membership')
			.then((r) => setOffer(r.data))
			.catch(() => setOffer(null));
	}, []);

	return (
		<section className='w-full max-w-2xl text-white'>
			<h2 className='m-0 text-2xl font-bold text-white'>Jing Wu Pai E-Learning</h2>
			<p className='m-0 mt-1 text-white/85'>Train with us online. Start free, and open everything with the Series Pass.</p>
			<div className={`mt-5 grid gap-3 ${offer?.yearly_available ? 'sm:grid-cols-3' : offer?.available ? 'sm:grid-cols-2' : ''}`}>
				<Tier
					icon={<Users className='h-5 w-5 text-secondary-200' />}
					name='Free account'
					price='Free'
					items={['Free video playlists', 'The community', 'Our newsletter, with discounts and occasional giveaways*']}
				/>
				{offer?.available && (
					<Tier
						icon={<Crown className='h-5 w-5 text-secondary-200' />}
						name='Monthly Series Pass'
						price={`${formatPrice(offer.price_cents)}/month`}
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
						icon={<Crown className='h-5 w-5 text-secondary-200' />}
						name='Yearly Series Pass'
						price={`${formatPrice(offer.yearly_price_cents)}/year`}
						note={monthsFree(offer)}
						items={['Everything in Monthly', 'Every course, whole', 'Every ebook, in full', 'One video review a month']}
					/>
				)}
			</div>
			<p className='m-0 mt-3 text-xs text-white/70'>*Giveaways are offered from time to time while available, one per person.</p>
		</section>
	);
};

export default ElearningIntro;
