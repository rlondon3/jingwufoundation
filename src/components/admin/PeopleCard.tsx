import { useEffect, useMemo, useState } from 'react';
import { MessageSquareQuote, RefreshCw, Search, Users } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import peopleService, { type Person } from '../../services/peopleService';
import { requestReaderFeedback } from '../../services/publicationFeedbackService';

/**
 * Admin: everyone with an email, one row per person. Built on each load from
 * the existing tables (members, newsletter, purchases, courses, classes,
 * bookings, reader feedback), with duplicates merged (case, +tags and Gmail
 * dots ignored). "Ask" opens Reader feedback for a book they haven't been
 * asked about.
 */

type Filter =
	| 'all'
	| 'ebook'
	| 'not_asked'
	| 'members'
	| 'members_no_purchase'
	| 'newsletter'
	| 'newsletter_no_purchase'
	| 'unsubscribed'
	| 'merged';

const FILTERS: { value: Filter; label: string; test: (p: Person) => boolean }[] = [
	{ value: 'all', label: 'Everyone', test: () => true },
	{ value: 'ebook', label: 'Bought an ebook', test: (p) => p.ebooks.length > 0 },
	{ value: 'not_asked', label: 'Not yet asked for feedback', test: (p) => p.not_asked.length > 0 },
	{ value: 'members', label: 'Members', test: (p) => Boolean(p.member) },
	{
		value: 'members_no_purchase',
		label: 'Members who never bought',
		test: (p) => Boolean(p.member) && !p.ebooks.length && !p.courses.length,
	},
	{ value: 'newsletter', label: 'On the newsletter', test: (p) => p.newsletter === 'subscribed' },
	{
		value: 'newsletter_no_purchase',
		label: 'Newsletter, never bought',
		test: (p) => p.newsletter === 'subscribed' && !p.ebooks.length && !p.courses.length,
	},
	{ value: 'unsubscribed', label: 'Unsubscribed', test: (p) => p.newsletter === 'unsubscribed' },
	{ value: 'merged', label: 'Merged duplicates', test: (p) => p.emails.length > 1 },
];

const HOW: Record<string, string> = { stripe: 'card', paypal: 'PayPal', gift: 'gift', member: 'in a course' };
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : '');
const pretty = (s: string) => s.replace(/_/g, ' ');

const PeopleCard = () => {
	const { showToast } = useToast();
	const [people, setPeople] = useState<Person[] | null>(null);
	const [filter, setFilter] = useState<Filter>('all');
	const [search, setSearch] = useState('');
	const [loading, setLoading] = useState(false);

	const load = () => {
		setLoading(true);
		peopleService
			.list()
			.then(setPeople)
			.catch((error) => {
				if ((error as { response?: { status?: number } })?.response?.status === 401) return;
				showToast('Could not load people', 'error');
			})
			.finally(() => setLoading(false));
	};
	useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

	const counts = useMemo(
		() => Object.fromEntries(FILTERS.map((f) => [f.value, people ? people.filter(f.test).length : 0])),
		[people]
	);

	const shown = useMemo(() => {
		if (!people) return [];
		const test = FILTERS.find((f) => f.value === filter)!.test;
		const term = search.trim().toLowerCase();
		return people.filter(
			(p) =>
				test(p) &&
				(!term ||
					p.emails.some((e) => e.includes(term)) ||
					(p.name || '').toLowerCase().includes(term) ||
					p.ebooks.some((e) => (e.title || '').toLowerCase().includes(term)) ||
					p.courses.some((c) => c.title.toLowerCase().includes(term)) ||
					p.classes.some((c) => c.title.toLowerCase().includes(term)))
		);
	}, [people, filter, search]);

	return (
		<div className='bg-white rounded-xl shadow-lg p-6 mb-8'>
			<div className='flex flex-wrap items-center justify-between gap-4 mb-1'>
				<div className='flex items-center gap-2'>
					<Users className='w-5 h-5 text-primary-600' />
					<h2 className='text-lg font-semibold text-gray-900'>People</h2>
					{people && <span className='text-sm text-gray-500'>({people.length})</span>}
				</div>
				<div className='flex items-center gap-2'>
					<div className='relative'>
						<Search className='w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2' />
						<input
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder='Search name, email, book, class'
							className='pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-64'
						/>
					</div>
					<button
						type='button'
						onClick={load}
						disabled={loading}
						className='p-2 text-gray-500 hover:text-gray-700 disabled:opacity-50'
						aria-label='Refresh'
						title='Refresh'
					>
						<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
					</button>
				</div>
			</div>
			<p className='text-sm text-gray-500 mb-4'>
				Everyone with an email (members, newsletter, purchases, courses, classes, bookings), once each.
				Addresses that differ only by capitals, a "+tag" or Gmail dots are merged.
			</p>

			<div className='flex flex-wrap gap-2 mb-4'>
				{FILTERS.map((f) => (
					<button
						key={f.value}
						type='button'
						onClick={() => setFilter(f.value)}
						className={`px-3 py-1.5 rounded-full text-sm border ${
							filter === f.value
								? 'bg-primary-600 border-primary-600 text-white'
								: 'border-gray-300 text-gray-700 hover:bg-gray-50'
						}`}
					>
						{f.label} <span className={filter === f.value ? 'text-white/80' : 'text-gray-400'}>{counts[f.value]}</span>
					</button>
				))}
			</div>

			{!people ? (
				<p className='text-sm text-gray-500 py-6 text-center'>Loading…</p>
			) : !shown.length ? (
				<p className='text-sm text-gray-500 py-6 text-center'>No one matches.</p>
			) : (
				<div className='border border-gray-200 rounded-lg divide-y max-h-[36rem] overflow-y-auto'>
					{shown.map((p) => (
						<div key={p.key} className='p-4 flex flex-col lg:flex-row gap-3'>
							<div className='lg:w-1/3 min-w-0'>
								<p className='font-medium text-gray-900 truncate'>{p.name || p.email}</p>
								{p.name && <p className='text-sm text-gray-600 truncate'>{p.email}</p>}
								{p.emails.length > 1 && (
									<p className='text-xs text-amber-700' title={p.emails.join('\n')}>
										Also: {p.emails.slice(1).join(', ')}
									</p>
								)}
								<div className='flex flex-wrap gap-1 mt-1'>
									{p.member && (
										<span className='px-2 py-0.5 rounded bg-primary-50 text-primary-700 text-xs'>
											Member since {day(p.member.joined)}
											{!p.member.active && ' (deactivated)'}
										</span>
									)}
									{p.newsletter === 'subscribed' && (
										<span className='px-2 py-0.5 rounded bg-green-50 text-green-700 text-xs'>Newsletter</span>
									)}
									{p.newsletter === 'unsubscribed' && (
										<span className='px-2 py-0.5 rounded bg-red-50 text-red-700 text-xs'>Unsubscribed</span>
									)}
									{p.learning_interest && (
										<span className='px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-xs'>
											Wants: {pretty(p.learning_interest)}
										</span>
									)}
								</div>
							</div>
							<div className='flex-1 text-sm text-gray-700 space-y-1'>
								{p.ebooks.length > 0 && (
									<p>
										<span className='text-gray-500'>Ebooks: </span>
										{p.ebooks
											.map((e) => `${e.title || `#${e.resource_id}`} (${HOW[e.how] || e.how}, ${day(e.at)})`)
											.join('; ')}
									</p>
								)}
								{p.courses.length > 0 && (
									<p>
										<span className='text-gray-500'>Courses: </span>
										{p.courses.map((c) => `${c.title} (${day(c.at)})`).join('; ')}
									</p>
								)}
								{p.classes.length > 0 && (
									<p>
										<span className='text-gray-500'>Classes: </span>
										{p.classes.map((c) => `${c.title} (${c.status})`).join('; ')}
									</p>
								)}
								{p.bookings.length > 0 && (
									<p>
										<span className='text-gray-500'>Bookings: </span>
										{p.bookings.map((b) => `${pretty(b.type)} ${day(b.at)}`).join('; ')}
									</p>
								)}
								{p.feedback.length > 0 && (
									<p>
										<span className='text-gray-500'>Reader feedback: </span>
										{p.feedback.map((f) => `${f.title}: ${f.status}`).join('; ')}
									</p>
								)}
								{!p.ebooks.length && !p.courses.length && !p.classes.length && !p.bookings.length && (
									<p className='text-gray-400'>No purchases, classes or bookings</p>
								)}
							</div>
							{p.not_asked.length > 0 && (
								<div className='flex flex-wrap lg:flex-col gap-2 lg:w-48'>
									{p.not_asked.map((b) => (
										<button
											key={b.resource_id}
											type='button'
											onClick={() => requestReaderFeedback(b.resource_id, p.email)}
											title={`Ask about ${b.title || 'this book'} (opens Reader feedback)`}
											className='inline-flex items-center gap-1 px-3 py-1.5 border border-secondary-500 text-secondary-700 rounded-lg hover:bg-secondary-50 text-xs font-medium text-left'
										>
											<MessageSquareQuote className='w-3.5 h-3.5 shrink-0' />
											<span className='truncate'>Ask: {b.title || `#${b.resource_id}`}</span>
										</button>
									))}
								</div>
							)}
						</div>
					))}
				</div>
			)}
			<p className='text-xs text-gray-500 mt-3'>
				Unsubscribed people are marked: don't add them to newsletters or promotions.
			</p>
		</div>
	);
};

export default PeopleCard;
