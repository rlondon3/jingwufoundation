import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import learningInterestService, {
	LEARNING_INTEREST_OPTIONS,
	type LearningInterest,
} from '../../services/learningInterestService';

/**
 * After sign-in, members who haven't said what they'd like to learn must
 * answer before going on (no close button). The answer updates their learning
 * interest (the admin's "What members want to learn" card).
 */
const LearningInterestPrompt = () => {
	const { user, updateUserData } = useAuth();
	const { showToast } = useToast();
	const [saving, setSaving] = useState<LearningInterest | null>(null);

	if (
		!user ||
		user.isAdmin ||
		user.learningInterest ||
		user.requiresTermsAcceptance ||
		user.requiresFeedbackProfile ||
		user.requiresPasswordChange
	) {
		return null;
	}

	const choose = async (interest: LearningInterest) => {
		setSaving(interest);
		try {
			await learningInterestService.save(user.id, interest);
			updateUserData({ learningInterest: interest });
			showToast('Thank you! Noted.', 'success');
		} catch {
			showToast("Couldn't save your answer. Please try again.", 'error');
		} finally {
			setSaving(null);
		}
	};

	return (
		<div
			className='fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4'
			role='dialog'
			aria-modal='true'
			aria-labelledby='learning-interest-title'
		>
			<div className='relative bg-white rounded-xl shadow-xl max-w-md w-full p-6'>
				<h2 id='learning-interest-title' className='text-xl font-bold text-gray-900 mb-2'>
					What would you like to learn?
				</h2>
				<p className='text-gray-600 mb-5'>
					The e-learning platform intends to provide more content on the subjects of Xingyiquan,
					Taijiquan, and Neigong. Which would you be more interested in?
				</p>
				<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
					{LEARNING_INTEREST_OPTIONS.map(({ value, label }) => (
						<button
							key={value}
							type='button'
							disabled={saving !== null}
							onClick={() => choose(value)}
							className={`px-4 py-3 rounded-lg border font-medium transition-colors disabled:opacity-60 ${
								value === 'not_sure'
									? 'border-gray-300 text-gray-700 hover:bg-gray-50'
									: 'border-secondary-500 text-secondary-700 hover:bg-secondary-50'
							}`}
						>
							{saving === value ? 'Saving…' : label}
						</button>
					))}
				</div>
			</div>
		</div>
	);
};

export default LearningInterestPrompt;
