import api from './api';

/**
 * Public newsletter sign-up and the free-ebook gift code it emails.
 * The code is remembered in this browser (from the email's ?gift= link or
 * typed in) until it is used.
 */

const GIFT_STORAGE_KEY = 'jwfGiftCode';

export interface GiftInfo {
	code: string;
	/** Masked address the book will be sent to, e.g. j•••@gmail.com */
	email: string;
}

export const apiError = (error: unknown, fallback: string): string =>
	(error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

let offerRequest: Promise<boolean> | null = null;

const newsletterService = {
	/** Whether the free-ebook gift is running (admin switch and limit) */
	offerActive(): Promise<boolean> {
		offerRequest ??= api
			.get('/newsletter/offer')
			.then((res) => Boolean(res.data.active))
			.catch(() => false);
		return offerRequest;
	},

	async subscribe(email: string, source: string, website = ''): Promise<string> {
		const res = await api.post('/newsletter/subscribe', { email, source, website });
		return res.data.message;
	},

	async checkGift(code: string): Promise<GiftInfo> {
		const res = await api.get(`/shop/gift/${encodeURIComponent(code)}`);
		return res.data;
	},

	async redeemGift(code: string, resourceId: number): Promise<{ email: string; title: string }> {
		const res = await api.post('/shop/redeem-gift', { code, resource_id: resourceId });
		return res.data;
	},

	storedGift(): GiftInfo | null {
		try {
			const raw = localStorage.getItem(GIFT_STORAGE_KEY);
			return raw ? (JSON.parse(raw) as GiftInfo) : null;
		} catch {
			return null;
		}
	},

	storeGift(gift: GiftInfo) {
		localStorage.setItem(GIFT_STORAGE_KEY, JSON.stringify(gift));
		window.dispatchEvent(new Event('jwf-gift-change'));
	},

	clearGift() {
		localStorage.removeItem(GIFT_STORAGE_KEY);
		window.dispatchEvent(new Event('jwf-gift-change'));
	},
};

export default newsletterService;
