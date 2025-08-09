export interface Course {
	id: number;
	title: string;
	regular_price: number;
	thumbnail_url?: string;
	instructor_name: string;
	category: string;
}

export interface User {
	id: number;
	name: string;
	email: string;
}

export interface Order {
	id?: number;
	user_id: number;
	course_id: number;
	course_price: number;
	order_status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';
	payment_method: string;
	stripe_payment_intent_id?: string;
	paypal_order_id?: string;
	order_number?: string;
	notes?: string;
	created_at?: string;
	updated_at?: string;
}

export interface PaymentIntent {
	id: string;
	client_secret: string;
	amount: number;
	currency: string;
	status: string;
}

export interface PayPalOrder {
	id: string;
	approvalUrl: string;
	status: string;
}

export interface PaymentComponentProps {
	course: Course;
	user: User;
	onPaymentSuccess: (order: Order) => void;
	onPaymentError: (error: string) => void;
	onClose?: () => void;
}
