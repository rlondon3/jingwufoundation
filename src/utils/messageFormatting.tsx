/**
 * Message text, shown safely: built from React elements (never as HTML), so
 * nothing a member types can run on the page. Keeps line breaks, and turns
 * web addresses into links, **bold** into bold, "=====Title=====" lines into
 * headings, "━━━━━━━━━━" lines into a rule and "1. " numbers into bold.
 */
import React from 'react';

const URL_OR_BOLD = /(\*\*[^*\n]+\*\*)|((?:https?:\/\/|www\.)[^\s<>"']+)/g;

const linkHref = (raw: string) => (raw.startsWith('www.') ? `https://${raw}` : raw);

const inline = (line: string, key: string): React.ReactNode[] => {
	const out: React.ReactNode[] = [];
	let last = 0;
	let i = 0;
	for (const m of line.matchAll(URL_OR_BOLD)) {
		const at = m.index ?? 0;
		if (at > last) out.push(line.slice(last, at));
		if (m[1]) {
			out.push(<strong key={`${key}-b${i++}`}>{m[1].slice(2, -2)}</strong>);
			last = at + m[0].length;
		} else {
			// Leave closing punctuation outside the link: "see https://x.org/a." -> link to https://x.org/a
			const url = m[2].replace(/[.,!?;:)\]]+$/, '');
			out.push(
				<a
					key={`${key}-a${i++}`}
					href={linkHref(url)}
					target='_blank'
					rel='noopener noreferrer nofollow'
					className='underline break-all hover:opacity-80'
				>
					{url}
				</a>
			);
			last = at + url.length;
		}
	}
	if (last < line.length) out.push(line.slice(last));
	return out;
};

export interface FormattedMessageProps {
	text: string;
	className?: string;
}

export const FormattedMessage: React.FC<FormattedMessageProps> = ({ text, className = '' }) => {
	const lines = String(text ?? '').split('\n');
	return (
		<div className={`whitespace-pre-wrap break-words ${className}`}>
			{lines.map((line, n) => {
				const key = `l${n}`;
				const end = n < lines.length - 1 ? '\n' : '';
				const heading = /^=====(.*)=====$/.exec(line.trim());
				if (heading) {
					return (
						<strong key={key} className='block mb-1 mt-2'>
							{heading[1].trim()}
						</strong>
					);
				}
				if (/^━{10,}$/.test(line.trim())) return <hr key={key} className='border-current opacity-30 my-2' />;
				const numbered = /^(\d+)\.\s(.*)$/.exec(line);
				return (
					<React.Fragment key={key}>
						{numbered ? (
							<>
								<strong>{numbered[1]}.</strong> {inline(numbered[2], key)}
							</>
						) : (
							inline(line, key)
						)}
						{end}
					</React.Fragment>
				);
			})}
		</div>
	);
};
