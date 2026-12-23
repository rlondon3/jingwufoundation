import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import type { Message } from '../../services/messageService';

const SOURCE_LABEL: Record<string, string> = {
	support: 'Support request',
	feedback: 'Feedback question',
	qa: 'Series Pass Q&A',
	welcome: 'Automatic welcome',
	automated: 'Automatic',
};

/** Admin: where a message came from (Support page, feedback, Q&A, automatic) */
export const SourceChip = ({ source }: { source?: Message['source'] }) =>
	source ? (
		<span className='rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600'>{SOURCE_LABEL[source]}</span>
	) : null;

interface MessagingState {
	messaging_restricted_at: string | null;
	messaging_restricted_reason: 'flags' | 'admin' | null;
	flags_30_days: number;
}

/**
 * Admin, in a conversation: whether this member can message you directly.
 * Two feedback flags in 30 days turn it off automatically; switch it back
 * on (or off) here.
 */
const MessagingSwitch: React.FC<{ userId: number; refreshKey?: unknown }> = ({ userId, refreshKey }) => {
	const [state, setState] = useState<MessagingState | null>(null);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		let gone = false;
		api
			.get(`/admin/users/${userId}/messaging`)
			.then(({ data }) => !gone && setState(data))
			.catch(() => !gone && setState(null));
		return () => {
			gone = true;
		};
	}, [userId, refreshKey]);

	if (!state) return null;
	const off = !!state.messaging_restricted_at;
	const toggle = async () => {
		setBusy(true);
		try {
			const { data } = off ? await api.delete(`/admin/users/${userId}/messaging`) : await api.put(`/admin/users/${userId}/messaging`);
			setState({ ...state, ...data });
		} finally {
			setBusy(false);
		}
	};
	return (
		<p className='m-0 text-xs text-gray-500'>
			{off
				? `Direct messaging off${state.messaging_restricted_reason === 'flags' ? ' (2 feedback flags in 30 days)' : ''}`
				: `Direct messaging on · ${state.flags_30_days} flag${state.flags_30_days === 1 ? '' : 's'} in 30 days`}
			{' · '}
			<button type='button' onClick={toggle} disabled={busy} className='text-secondary-700 underline disabled:opacity-50'>
				{off ? 'Turn back on' : 'Turn off'}
			</button>
		</p>
	);
};

export default MessagingSwitch;
