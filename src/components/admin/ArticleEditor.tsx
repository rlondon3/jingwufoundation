import React, { useState, useEffect } from 'react';
import { Eye, Code } from 'lucide-react';
import type { Lesson } from '../../types';
import { safeHtml } from '../../utils/safeHtml';

// Component to handle both HTML and plain text content for preview
const ArticlePreview = ({ content }: { content: string }) => {
  // Check if content contains HTML tags
  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  if (isHtml) {
    // Render HTML content safely
    return (
      <div 
        className="article-content prose prose-lg max-w-none text-gray-700 p-4 border border-gray-300 rounded-lg bg-gray-50 min-h-[300px]"
        dangerouslySetInnerHTML={{ __html: safeHtml(content) }}
      />
    );
  } else {
    // Render plain text with preserved formatting
    return (
      <div className="whitespace-pre-wrap text-gray-700 leading-relaxed p-4 border border-gray-300 rounded-lg bg-gray-50 min-h-[300px]">
        {content || <span className="text-gray-400">Preview will appear here...</span>}
      </div>
    );
  }
};

interface ArticleEditorProps {
	content: Lesson['content'];
	onChange: (content: Lesson['content']) => void;
}

const ArticleEditor = ({ content, onChange }: ArticleEditorProps) => {
	const [text, setText] = useState(content.text || '');
	const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

	// Update local state when content prop changes (e.g., after refresh)
	useEffect(() => {
		setText(content.text || '');
	}, [content.text]);

	const handleTextBlur = () => {
		onChange({
			...content,
			text,
		});
	};

	const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
		setText(e.target.value);
	};

	return (
		<div>
			<div className="flex items-center justify-between mb-3">
				<label className='block text-sm font-medium text-gray-700'>
					Article Content
				</label>
				
				{/* Tab buttons */}
				<div className="flex bg-gray-100 rounded-lg p-1">
					<button
						type="button"
						onClick={() => setActiveTab('edit')}
						className={`flex items-center px-3 py-1 rounded-md text-sm transition-colors ${
							activeTab === 'edit'
								? 'bg-white text-gray-900 shadow-sm'
								: 'text-gray-600 hover:text-gray-900'
						}`}
					>
						<Code className="w-4 h-4 mr-1" />
						Edit
					</button>
					<button
						type="button"
						onClick={() => setActiveTab('preview')}
						className={`flex items-center px-3 py-1 rounded-md text-sm transition-colors ${
							activeTab === 'preview'
								? 'bg-white text-gray-900 shadow-sm'
								: 'text-gray-600 hover:text-gray-900'
						}`}
					>
						<Eye className="w-4 h-4 mr-1" />
						Preview
					</button>
				</div>
			</div>

			{activeTab === 'edit' ? (
				<div className="space-y-2">
					<textarea
						value={text}
						onChange={handleTextChange}
						onBlur={handleTextBlur}
						className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono text-sm'
						rows={15}
						placeholder='Write your article content here. You can use plain text or HTML...'
					/>
					<div className="text-xs text-gray-500">
						<strong>Tip:</strong> You can use HTML tags for rich formatting (e.g., &lt;h1&gt;, &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;, &lt;li&gt;, etc.) or just write plain text.
					</div>
				</div>
			) : (
				<ArticlePreview content={text} />
			)}
		</div>
	);
};

export default ArticleEditor;
