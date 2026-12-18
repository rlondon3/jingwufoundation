import api from './api';

export interface ShopPurchase {
	/** member: an add-on bought inside a course, with the member's account email */
	provider: 'stripe' | 'paypal' | 'gift' | 'member';
	id: number;
	order_ref: string;
	resource_id: number;
	resource_title: string | null;
	amount: string;
	currency: string;
	buyer_email: string | null;
	emailed_at: string | null;
	email_error: string | null;
	created_at: string;
}

const shopPurchaseService = {
	async getPurchases(): Promise<ShopPurchase[]> {
		const response = await api.get('/admin/shop-purchases');
		return response.data;
	},

	// Resend an order's PDF, optionally to a corrected address
	async resend(purchase: ShopPurchase, email: string): Promise<void> {
		await api.post(`/admin/shop-purchases/${purchase.provider}/${purchase.id}/send`, { email });
	},

	// Email any resource's PDF to any address
	async sendCopy(resourceId: number, email: string): Promise<void> {
		await api.post('/admin/shop-purchases/send', { resource_id: resourceId, email });
	},
};

export default shopPurchaseService;
