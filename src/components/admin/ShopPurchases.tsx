import React, { useState, useEffect } from 'react';
import { Mail, Send, CheckCircle, AlertCircle, ShoppingBag, MessageSquareQuote } from 'lucide-react';
import { requestReaderFeedback } from '../../services/publicationFeedbackService';
import shopPurchaseService, { ShopPurchase } from '../../services/shopPurchaseService';
import resourceService, { Resource } from '../../services/resourceService';
import { useToast } from '../../contexts/ToastContext';

const errorMessage = (error: unknown, fallback: string) =>
	(error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

const purchaseKey = (p: ShopPurchase) => `${p.provider}-${p.id}`;

const formatDate = (d: string) =>
	new Date(d).toLocaleString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
	});

/**
 * Shop purchases with their emailed PDF status, plus sending any
 * resource's PDF to any email address.
 */
const ShopPurchases: React.FC = () => {
	const { showToast } = useToast();
	const [purchases, setPurchases] = useState<ShopPurchase[]>([]);
	const [resources, setResources] = useState<Resource[]>([]);
	const [loading, setLoading] = useState(true);
	// Per-row email edits, keyed by purchaseKey
	const [emails, setEmails] = useState<Record<string, string>>({});
	const [sendingKey, setSendingKey] = useState<string | null>(null);

	const [copyResourceId, setCopyResourceId] = useState('');
	const [copyEmail, setCopyEmail] = useState('');
	const [sendingCopy, setSendingCopy] = useState(false);

	const loadPurchases = async () => {
		const data = await shopPurchaseService.getPurchases();
		setPurchases(data);
		setEmails(Object.fromEntries(data.map((p) => [purchaseKey(p), p.buyer_email || ''])));
	};

	useEffect(() => {
		Promise.all([loadPurchases(), resourceService.getAdminResources()])
			.then(([, allResources]) =>
				// Ebooks and articles; imported 'pdf' resources were AI Sifu's
				// knowledge base, and videos/audio have no text to turn into a PDF
				setResources(allResources.filter((r) => r.type === 'manual' || r.type === 'blog'))
			)
			.catch((error) => {
				// An expired login is handled by sending you to sign in
				if ((error as { response?: { status?: number } })?.response?.status === 401) return;
				showToast('Failed to load shop purchases', 'error');
			})
			.finally(() => setLoading(false));
	}, []);

	const resend = async (purchase: ShopPurchase) => {
		const key = purchaseKey(purchase);
		setSendingKey(key);
		try {
			// Member add-ons have no shop order to resend: send the copy directly
			if (purchase.provider === 'member') await shopPurchaseService.sendCopy(purchase.resource_id, emails[key].trim());
			else await shopPurchaseService.resend(purchase, emails[key].trim());
			showToast(`PDF sent to ${emails[key].trim()}`, 'success');
		} catch (error) {
			showToast(errorMessage(error, 'Failed to send PDF'), 'error');
		} finally {
			await loadPurchases().catch(() => {});
			setSendingKey(null);
		}
	};

	const sendCopy = async (e: React.FormEvent) => {
		e.preventDefault();
		setSendingCopy(true);
		try {
			await shopPurchaseService.sendCopy(parseInt(copyResourceId), copyEmail.trim());
			showToast(`PDF sent to ${copyEmail.trim()}`, 'success');
			setCopyEmail('');
		} catch (error) {
			showToast(errorMessage(error, 'Failed to send PDF'), 'error');
		} finally {
			setSendingCopy(false);
		}
	};

	return (
		<div className='bg-white rounded-xl shadow-lg p-6 mb-8'>
			<div className='flex items-center gap-2 mb-1'>
				<ShoppingBag className='w-5 h-5 text-primary-600' />
				<h3 className='text-xl font-bold text-gray-900'>Shop Purchases</h3>
			</div>
			<p className='text-sm text-gray-600 mb-6'>
				Buyers are emailed a PDF copy automatically after paying. Resend it here, or send any
				resource to anyone.
			</p>

			{/* Send any resource */}
			<form
				onSubmit={sendCopy}
				className='flex flex-col md:flex-row gap-2 p-4 mb-6 bg-gray-50 border border-gray-200 rounded-lg'
			>
				<select
					value={copyResourceId}
					onChange={(e) => setCopyResourceId(e.target.value)}
					required
					className='md:w-1/3 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white'
				>
					<option value=''>Choose a resource…</option>
					{resources.map((r) => (
						<option key={r.id} value={r.id}>
							{r.title}
							{r.price ? ` ($${r.price})` : ''}
						</option>
					))}
				</select>
				<input
					type='email'
					value={copyEmail}
					onChange={(e) => setCopyEmail(e.target.value)}
					required
					placeholder='Their email address'
					className='flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm'
				/>
				<button
					type='submit'
					disabled={sendingCopy}
					className='flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 text-sm font-medium'
				>
					<Send className='w-4 h-4' />
					{sendingCopy ? 'Sending…' : 'Send PDF'}
				</button>
			</form>

			{/* Purchases */}
			{loading ? (
				<div className='flex justify-center py-8'>
					<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600'></div>
				</div>
			) : purchases.length === 0 ? (
				<p className='text-center py-8 text-gray-500'>No shop purchases recorded yet.</p>
			) : (
				<div className='divide-y divide-gray-100 border border-gray-200 rounded-lg max-h-[32rem] overflow-y-auto'>
					{purchases.map((p) => {
						const key = purchaseKey(p);
						const email = emails[key] || '';
						return (
							<div key={key} className='p-4 flex flex-col lg:flex-row lg:items-center gap-3'>
								<div className='lg:w-2/5 min-w-0'>
									<p className='font-medium text-gray-900 truncate'>
										{p.resource_title || `Resource #${p.resource_id}`}
									</p>
									<p className='text-xs text-gray-500'>
										{formatDate(p.created_at)} · ${p.amount} {p.currency} ·{' '}
										{p.provider === 'paypal'
											? 'PayPal'
											: p.provider === 'gift'
											? 'Newsletter gift'
											: p.provider === 'member'
											? 'Member (course add-on)'
											: 'Card'}
									</p>
									{p.emailed_at ? (
										<p className='flex items-center gap-1 text-xs text-green-700 mt-1'>
											<CheckCircle className='w-3 h-3' />
											Emailed {formatDate(p.emailed_at)}
										</p>
									) : p.email_error ? (
										<p className='flex items-start gap-1 text-xs text-red-700 mt-1'>
											<AlertCircle className='w-3 h-3 mt-0.5 shrink-0' />
											<span className='break-words'>Not sent: {p.email_error}</span>
										</p>
									) : p.provider === 'member' ? null : (
										<p className='text-xs text-gray-500 mt-1'>Not emailed yet</p>
									)}
								</div>
								<div className='flex-1 flex gap-2'>
									<div className='relative flex-1'>
										<Mail className='w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2' />
										<input
											type='email'
											value={email}
											onChange={(e) => setEmails((prev) => ({ ...prev, [key]: e.target.value }))}
											placeholder='No email given'
											className='w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm'
										/>
									</div>
									<button
										onClick={() => resend(p)}
										disabled={sendingKey !== null || !email.trim()}
										className='px-4 py-2 border border-primary-600 text-primary-700 rounded-lg hover:bg-primary-50 transition-colors disabled:opacity-50 text-sm font-medium whitespace-nowrap'
									>
										{sendingKey === key ? 'Sending…' : p.emailed_at ? 'Resend' : 'Send'}
									</button>
									<button
										type='button'
										onClick={() => requestReaderFeedback(p.resource_id, email.trim())}
										disabled={!email.trim()}
										title='Ask this reader for feedback (opens Reader feedback below)'
										className='inline-flex items-center gap-1 px-3 py-2 border border-secondary-500 text-secondary-700 rounded-lg hover:bg-secondary-50 transition-colors disabled:opacity-50 text-sm font-medium whitespace-nowrap'
									>
										<MessageSquareQuote className='w-4 h-4' />
										Ask for feedback
									</button>
								</div>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
};

export default ShopPurchases;
