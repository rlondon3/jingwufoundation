import { FEEDBACK_NOTICE_TEXT } from '../../services/feedbackLicenseService';

/**
 * Shown directly under every box where a member writes to the instructor or
 * leaves a review or comment. Always visible (not a tooltip, not collapsed).
 */
const FeedbackNotice = ({ className = '', tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) => (
	<p className={`text-xs leading-snug ${tone === 'dark' ? 'text-white/80' : 'text-gray-500'} ${className}`}>{FEEDBACK_NOTICE_TEXT}</p>
);

export default FeedbackNotice;
