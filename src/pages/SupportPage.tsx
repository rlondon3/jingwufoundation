import React, { useState } from 'react';
import { Send, AlertCircle, CheckCircle, HelpCircle, MessageCircleQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';

const SupportPage = () => {
	const [formData, setFormData] = useState({
		subject: '',
		category: 'bug',
		priority: 'medium',
		description: '',
		stepsToReproduce: '',
		browserInfo: navigator.userAgent,
	});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitted, setSubmitted] = useState(false);
	const [error, setError] = useState('');

	const categories = [
		{
			value: 'bug',
			label: 'Bug Report',
			description: 'Something is not working correctly',
		},
		{
			value: 'feature',
			label: 'Feature Request',
			description: 'Suggest a new feature or improvement',
		},
		{
			value: 'technical',
			label: 'Technical Issue',
			description: 'Login, access, or technical problems',
		},
		{
			value: 'content',
			label: 'Content Issue',
			description: 'A broken video, a missing lesson, or an error in the material',
		},
		{
			value: 'account',
			label: 'Account Issue',
			description: 'Info, settings, deletion or enrollment problems',
		},
		{
			value: 'billing',
			label: 'Billing & Series Pass',
			description: 'Charges, receipts, cancelling, refunds',
		},
	];

	const priorities = [
		{ value: 'low', label: 'Low', description: 'Minor issue, no rush' },
		{ value: 'medium', label: 'Medium', description: 'Normal priority' },
		{
			value: 'high',
			label: 'High',
			description: 'Important issue affecting functionality',
		},
		{
			value: 'urgent',
			label: 'Urgent',
			description: 'Critical issue preventing app use',
		},
	];

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsSubmitting(true);
		setError('');

		try {
			// The server delivers it to the instructor's Messages as a support request
			await api.post('/support', {
				category: formData.category,
				priority: formData.priority,
				subject: formData.subject,
				description: formData.description,
				steps_to_reproduce: formData.stepsToReproduce,
				browser: formData.browserInfo,
			});

			setSubmitted(true);
			setFormData({
				subject: '',
				category: 'bug',
				priority: 'medium',
				description: '',
				stepsToReproduce: '',
				browserInfo: navigator.userAgent,
			});
		} catch (err) {
			console.error('Error submitting support request:', err);
			setError((err as any)?.response?.data?.error || 'Failed to submit support request. Please try again.');
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleInputChange = (field: string, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};

	if (submitted) {
		return (
			<div className='min-h-screen bg-gray-50 p-6'>
				<div className='max-w-2xl mx-auto'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className='bg-white rounded-lg shadow-lg p-8 text-center'
					>
						<div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
							<CheckCircle className='w-8 h-8 text-green-600' />
						</div>
						<h2 className='text-2xl font-bold text-gray-900 mb-4'>
							Support Request Submitted
						</h2>
						<p className='text-gray-600 mb-6'>
							Thank you for your report! Our admin team has been notified and
							will review your request. Your request and the answer are in the
							Support folder of Messages.
						</p>
						<button
							onClick={() => setSubmitted(false)}
							className='bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors'
						>
							Submit Another Request
						</button>
					</motion.div>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gray-50 p-6'>
			<div className='max-w-4xl mx-auto'>
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className='bg-white rounded-lg shadow-lg p-8'
				>
					<div className='flex items-center gap-3 mb-8'>
						<div className='w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center'>
							<HelpCircle className='w-6 h-6 text-primary-600' />
						</div>
						<div>
							<h1 className='text-3xl font-bold text-gray-900'>
								Support Center
							</h1>
							<p className='text-gray-600'>
								Report issues or request help with the app
							</p>
						</div>
					</div>

					{/* Support is for the site, account and billing only */}
					<div className='mb-6 p-4 rounded-lg border border-secondary-200 bg-secondary-50/50 flex flex-col sm:flex-row sm:items-center gap-3'>
						<MessageCircleQuestion className='w-5 h-5 text-secondary-600 shrink-0' />
						<p className='m-0 flex-1 text-sm text-gray-700'>
							Support is for the site, your account and billing. Questions about practice or the course
							material go to Feedback.
						</p>
						<Link
							to='/app/messages?folder=feedback'
							className='shrink-0 rounded-lg border border-secondary-600 px-3 py-1.5 text-sm font-medium text-secondary-700 hover:bg-secondary-50'
						>
							Go to Feedback
						</Link>
					</div>

					{error && (
						<div className='mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2'>
							<AlertCircle className='w-5 h-5 text-red-600' />
							<span className='text-red-700'>{error}</span>
						</div>
					)}

					<form
						onSubmit={handleSubmit}
						className='space-y-6'
					>
						{/* Subject */}
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Subject *
							</label>
							<input
								type='text'
								value={formData.subject}
								onChange={(e) => handleInputChange('subject', e.target.value)}
								className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
								placeholder='Brief description of the issue'
								required
							/>
						</div>

						{/* Category */}
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Category *
							</label>
							<div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
								{categories.map((category) => (
									<label
										key={category.value}
										className={`p-3 border rounded-lg cursor-pointer transition-colors ${
											formData.category === category.value
												? 'border-primary-500 bg-primary-50'
												: 'border-gray-300 hover:border-gray-400'
										}`}
									>
										<input
											type='radio'
											name='category'
											value={category.value}
											checked={formData.category === category.value}
											onChange={(e) =>
												handleInputChange('category', e.target.value)
											}
											className='sr-only'
										/>
										<div className='font-medium text-gray-900'>
											{category.label}
										</div>
										<div className='text-sm text-gray-600'>
											{category.description}
										</div>
									</label>
								))}
							</div>
						</div>

						{/* Priority */}
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Priority *
							</label>
							<div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
								{priorities.map((priority) => (
									<label
										key={priority.value}
										className={`p-3 border rounded-lg cursor-pointer transition-colors ${
											formData.priority === priority.value
												? 'border-primary-500 bg-primary-50'
												: 'border-gray-300 hover:border-gray-400'
										}`}
									>
										<input
											type='radio'
											name='priority'
											value={priority.value}
											checked={formData.priority === priority.value}
											onChange={(e) =>
												handleInputChange('priority', e.target.value)
											}
											className='sr-only'
										/>
										<div className='font-medium text-gray-900'>
											{priority.label}
										</div>
										<div className='text-xs text-gray-600'>
											{priority.description}
										</div>
									</label>
								))}
							</div>
						</div>

						{/* Description */}
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Description *
							</label>
							<textarea
								value={formData.description}
								onChange={(e) =>
									handleInputChange('description', e.target.value)
								}
								rows={4}
								className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
								placeholder='Describe the issue in detail...'
								required
							/>
						</div>

						{/* Steps to Reproduce (for bugs) */}
						{formData.category === 'bug' && (
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-2'>
									Steps to Reproduce
								</label>
								<textarea
									value={formData.stepsToReproduce}
									onChange={(e) =>
										handleInputChange('stepsToReproduce', e.target.value)
									}
									rows={3}
									className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
									placeholder='1. Go to...&#10;2. Click on...&#10;3. See error...'
								/>
							</div>
						)}

						{/* Browser Info (read-only) */}
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Browser Information
							</label>
							<input
								type='text'
								value={formData.browserInfo}
								readOnly
								className='w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600'
							/>
							<p className='text-xs text-gray-500 mt-1'>
								This information helps us debug technical issues.
							</p>
						</div>

						{/* Submit Button */}
						<div className='flex justify-end'>
							<button
								type='submit'
								disabled={isSubmitting}
								className='flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
							>
								{isSubmitting ? (
									<>
										<div className='w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin' />
										Submitting...
									</>
								) : (
									<>
										<Send className='w-4 h-4' />
										Submit Support Request
									</>
								)}
							</button>
						</div>
					</form>
				</motion.div>
			</div>
		</div>
	);
};

export default SupportPage;
