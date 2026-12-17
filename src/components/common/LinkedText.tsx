/**
 * Plain text (descriptions typed into the admin) with any web addresses in
 * it made clickable: https://…, http://… and www.… . Trailing punctuation
 * (a full stop after a link) stays outside the link.
 */

/** Links on our own site open in the same tab; others in a new one */
export const linkProps = (href: string) => {
	try {
		if (
			new URL(href, window.location.href).hostname.replace(/^www\./, '') ===
			window.location.hostname.replace(/^www\./, '')
		)
			return {};
	} catch {
		/* not a full address: treat as external */
	}
	return { target: '_blank', rel: 'noopener noreferrer' };
};

// One capture group, so split() puts each address at the odd positions
const ADDRESS = /((?:https?:\/\/|www\.)[^\s<]+[^\s<.,;:!?)\]'"])/gi;

const LinkedText = ({
	text,
	linkClassName = 'text-primary-700 underline break-all',
}: {
	text: string;
	linkClassName?: string;
}) => (
	<>
		{text.split(ADDRESS).map((part, i) => {
			if (i % 2 === 0) return part;
			const href = /^www\./i.test(part) ? `https://${part}` : part;
			return (
				<a key={i} href={href} {...linkProps(href)} className={linkClassName}>
					{part}
				</a>
			);
		})}
	</>
);

export default LinkedText;
