/**
 * Shown on the forms where members send the instructor questions (monthly Q&A,
 * video feedback): what questions are for and how they're answered.
 */
const FeedbackScope = () => (
	<div className='rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600'>
		<p className='m-0 font-semibold text-gray-700'>How questions are answered</p>
		<p className='m-0 mt-1'>
			Questions are for engaging with the material on Jing Wu Method Online: your courses and Series. Answers are not
			always personal.
		</p>
		<ul className='m-0 mt-1 list-disc space-y-0.5 pl-4'>
			<li>Questions not related to course or Series material are not answered, as there is no basis to assess them.</li>
			<li>If a course already answers the question, the answer directs you to the module that covers it.</li>
			<li>
				If a public or members-only article, or a Jing Wu Pai video, already covers it, the answer may be an excerpt from
				it or the video itself.
			</li>
			<li>
				Personal answers are reserved for yearly Series Pass members through video feedback, and for questions our
				existing resources don't cover.
			</li>
		</ul>
	</div>
);

export default FeedbackScope;
