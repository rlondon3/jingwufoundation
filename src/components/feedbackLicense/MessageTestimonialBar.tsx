import { useEffect, useState } from 'react';
import { Quote, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import courseService from '../../services/courseService';
import feedbackLicenseService, { apiError, type MessageTestimonialStatus } from '../../services/feedbackLicenseService';

/**
 * Admin, under a member's message in Messages: whether it was sent before or
 * after the member agreed to publication, and "Publish as testimonial"
 * (disabled with the reason when it can't be). Nothing publishes by itself.
 */

const PublishDialog = ({
	text,
	status,
	onClose,
	onPublished,
}: {
	text: string;
	status: MessageTestimonialStatus;
	onClose: () => void;
	onPublished: () => void;
}) => {
	const { showToast } = useToast();
	const [excerpt, setExcerpt] = useState(text);
	const [courseId, setCourseId] = useState<number | null>(null);
	const [courses, setCourses] = useState<{ id: number; title: string }[]>([]);
	const [saving, setSaving] = useState(false);
	useEffect(() => {
		courseService
			.getAllCourses()
			.then((all) => setCourses(all.map((c) => ({ id: Number(c.id), title: c.title }))))
			.catch(() => {});
	}, []);

	const publish = async () => {
		setSaving(true);
		try {
			await feedbackLicenseService.publishMessage(status.message_id, excerpt.trim(), courseId);
			showToast('Published as a testimonial', 'success');
			onPublished();
			onClose();
		} catch (error) {
			showToast(apiError(error, 'Could not publish'), 'error');
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className='fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4' onClick={onClose}>
			<div
				className='bg-white rounded-xl shadow-xl w-full max-w-lg p-5 space-y-3'
				onClick={(e) => e.stopPropagation()}
				role='dialog'
				aria-modal='true'
				aria-labelledby='publish-testimonial-title'
			>
				<div className='flex items-start justify-between'>
					<h3 id='publish-testimonial-title' className='text-lg font-semibold text-gray-900'>
						Publish as testimonial
					</h3>
					<button type='button' onClick={onClose} aria-label='Close' className='text-gray-400 hover:text-gray-600'>
						<X className='w-5 h-5' />
					</button>
				</div>
				<label className='block text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Excerpt</span>
					<textarea
						value={excerpt}
						onChange={(e) => setExcerpt(e.target.value)}
						rows={6}
						className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm'
					/>
					<span className='block text-xs text-gray-500 mt-1'>
						Cut what you don't need and mark each cut with …. The member's words can't be changed.
					</span>
				</label>
				<p className='text-sm text-gray-700'>
					Shown with: <span className='font-medium'>{status.attribution}</span>
				</p>
				<label className='block text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Also place it on a course page (optional)</span>
					<select
						value={courseId ?? ''}
						onChange={(e) => setCourseId(e.target.value ? Number(e.target.value) : null)}
						className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm'
					>
						<option value=''>Testimonials section only</option>
						{courses.map((c) => (
							<option key={c.id} value={c.id}>
								{c.title}
							</option>
						))}
					</select>
				</label>
				<div className='flex justify-end gap-2 pt-1'>
					<button type='button' onClick={onClose} className='px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100'>
						Cancel
					</button>
					<button
						type='button'
						onClick={publish}
						disabled={saving || excerpt.trim().length < 10}
						className='px-4 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium disabled:opacity-50'
					>
						{saving ? 'Publishing…' : 'Publish'}
					</button>
				</div>
			</div>
		</div>
	);
};

const CONSENT_LABEL: Record<MessageTestimonialStatus['consent'], string> = {
	after: 'Sent after consent',
	before: 'Sent before consent',
	no_consent: 'No consent on record',
};

const MessageTestimonialBar = ({
	text,
	status,
	onChanged,
}: {
	text: string;
	status?: MessageTestimonialStatus;
	onChanged: () => void;
}) => {
	const { showToast } = useToast();
	const [open, setOpen] = useState(false);
	if (!status) return null;

	const toggle = async (id: number, live: boolean) => {
		try {
			await feedbackLicenseService.setTestimonialPublic(id, !live);
			showToast(live ? 'Unpublished' : 'Published again', 'success');
			onChanged();
		} catch (error) {
			showToast(apiError(error, 'Could not save'), 'error');
		}
	};

	return (
		<div className='mt-1 px-1 max-w-xs lg:max-w-md text-xs space-y-1'>
			<div className='flex flex-wrap items-center gap-2'>
				<span
					className={`rounded-full px-2 py-0.5 ${
						status.consent === 'after' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
					}`}
				>
					{CONSENT_LABEL[status.consent]}
				</span>
				<button
					type='button'
					onClick={() => setOpen(true)}
					disabled={!status.can_publish}
					className='inline-flex items-center gap-1 text-secondary-700 hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed'
				>
					<Quote className='w-3 h-3' /> Publish as testimonial
				</button>
			</div>
			{!status.can_publish && status.reason && <p className='text-gray-500'>{status.reason}</p>}
			{status.testimonials.map((t) => (
				<p key={t.id} className='text-gray-600'>
					{t.live ? 'Published' : 'Unpublished'}: “{t.testimonial_text.slice(0, 60)}
					{t.testimonial_text.length > 60 ? '…' : ''}”{' '}
					<button type='button' onClick={() => toggle(t.id, t.live)} className='text-secondary-700 hover:underline'>
						{t.live ? 'Unpublish' : 'Publish again'}
					</button>
				</p>
			))}
			{open && <PublishDialog text={text} status={status} onClose={() => setOpen(false)} onPublished={onChanged} />}
		</div>
	);
};

export default MessageTestimonialBar;
