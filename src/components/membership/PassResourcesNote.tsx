import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useMembership } from './MembershipPanel';

const price = (cents: number) => `$${(cents / 100).toFixed(2).replace(/\.00$/, '')}`;

/**
 * Resources page: what the Series Pass opens here, beside buying an item on
 * its own, so members can see their options. Shown while the Pass is on sale.
 */
const PassResourcesNote = () => {
	const { info } = useMembership();
	if (!info) return null;
	const m = info.membership;
	const member = !!m?.has_access;
	const yearly = member && m?.plan === 'yearly';

	if (yearly) return null; // everything here is already open to them

	if (member) {
		return (
			<div className='mb-8 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700'>
				<p className='m-0'>
					Your monthly Series Pass opens the first chapters of every ebook here. The yearly Pass
					{info.yearly_available ? ` (${price(info.yearly_price_cents)} a year)` : ''} opens every ebook in full. Anything
					else priced here can be bought on its own.
				</p>
				{info.yearly_available && (
					<Link to='/app/series-pass' className='mt-2 inline-block font-medium text-secondary-700 underline'>
						See the yearly Pass
					</Link>
				)}
			</div>
		);
	}

	if (!info.available && !info.yearly_available) return null;
	return (
		<div className='mb-8 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700'>
			<p className='m-0 flex items-center gap-2 font-medium text-gray-900'>
				<BookOpen className='h-4 w-4 text-secondary-600' />
				Two ways to get paid publications
			</p>
			<ul className='m-0 mt-2 list-disc space-y-1 pl-5'>
				<li>Buy an item on its own: it's yours to keep.</li>
				{info.available && (
					<li>
						Monthly Series Pass ({price(info.price_cents)} a month): the first chapters of every ebook, along with one
						Series of your choice in full, Series Pass articles, including up to two from each course, and a monthly Q&amp;A.
					</li>
				)}
				{info.yearly_available && (
					<li>
						Yearly Series Pass ({price(info.yearly_price_cents)} a year): every Series, ebook and course in full, and a
						monthly video review of your practice.
					</li>
				)}
			</ul>
			<Link
				to='/app/series-pass'
				className='mt-3 inline-block rounded-lg bg-secondary-600 px-3 py-1.5 font-medium text-white hover:bg-secondary-700'
			>
				See the Series Pass
			</Link>
		</div>
	);
};

export default PassResourcesNote;
