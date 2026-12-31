import React from 'react';
import { isHtmlNewsBody } from '../../utils/richText';
import { safeHtml } from '../../utils/safeHtml';

/**
 * A news article's body: formatted text from the editor, or an older
 * plain-text body shown the way it always was (`plain` decides how).
 */
const NewsBody: React.FC<{ body?: string | null; className?: string; plain: (body: string) => React.ReactNode }> = ({
	body,
	className = '',
	plain,
}) => {
	if (!body) return null;
	if (isHtmlNewsBody(body)) {
		// Cleaned by the server when saved, and again here like all admin-written HTML
		return <div className={`article-content ${className}`} dangerouslySetInnerHTML={{ __html: safeHtml(body) }} />;
	}
	return <>{plain(body)}</>;
};

export default NewsBody;
