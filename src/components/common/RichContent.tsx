import React from 'react';
import { toRichHtml } from '../../utils/richText';
import { safeHtml } from '../../utils/safeHtml';

/**
 * Shows text-editor content (cleaned by the server when saved). Older plain
 * text shows as paragraphs.
 */
const RichContent: React.FC<{ html?: string | null; className?: string }> = ({ html, className = '' }) => (
	<div className={`article-content max-w-none ${className}`} dangerouslySetInnerHTML={{ __html: safeHtml(toRichHtml(html)) }} />
);

export default RichContent;
