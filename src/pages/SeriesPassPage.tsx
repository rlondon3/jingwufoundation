import MembershipPanel, { useMembership } from '../components/membership/MembershipPanel';

/**
 * /app/series-pass: the Series Pass on its own page. Every Pass button and
 * link opens here: the plans to join, or the member's Pass to manage.
 */
const SeriesPassPage = () => {
	const membership = useMembership();
	return (
		<div className='p-6'>
			<div className='max-w-4xl mx-auto'>
				{membership.info ? (
					<MembershipPanel info={membership.info} onMembership={membership.setMembership} />
				) : (
					<div className='flex justify-center py-24'>
						<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600' />
					</div>
				)}
			</div>
		</div>
	);
};

export default SeriesPassPage;
