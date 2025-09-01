/*
 * WARNING: This file appears to be DEAD CODE
 * 
 * Analysis shows this configuration is not used anywhere in the codebase:
 * - No imports of this file found across the entire project
 * - stripeProducts array is never referenced
 * - Helper functions getProductByPriceId() and getProductById() are unused
 * - Predefined product IDs and prices are not used in actual payment flows
 * 
 * The actual payment system uses dynamic pricing from database records:
 * - Course payments: use course.pricing.regular from database
 * - Shop payments: use resource.price from database
 * 
 * Consider removing this file after confirming it's truly unused.
 */

export interface StripeProduct {
	id: string;
	priceId: string;
	name: string;
	description: string;
	mode: 'payment' | 'subscription';
	price: number;
}

export const stripeProducts: StripeProduct[] = [
	{
		id: 'prod_SZcs90j9aZB0GB',
		priceId: 'price_1ReTciB8nUXBSOoDYW7yFDm6',
		name: 'Subscription',
		description:
			'Ongoing access to all eligible courses, series, and exclusive content on the platform. Perfect for learners who want flexibility, continuous learning, and member-only benefits. Billed monthly or annually — cancel anytime.',
		mode: 'subscription',
		price: 59.0,
	},
	{
		id: 'prod_SZcrWPDbpugxuu',
		priceId: 'price_1ReTbfB8nUXBSOoDHxMt1ujn',
		name: 'Series',
		description:
			'A multi-class learning experience structured around a core subject or skill. Each series includes several sessions that build on each other, providing in-depth understanding over time. Ideal for learners seeking a comprehensive, step-by-step journey through a topic.',
		mode: 'payment',
		price: 349.0,
	},
	{
		id: 'prod_SZcq2IRiroORtu',
		priceId: 'price_1ReTaRB8nUXBSOoDSDCmrqlZ',
		name: 'Course',
		description:
			'A single, one-time class designed for quick and focused learning. This is not a series or subscription — just a standalone course covering a specific topic, skill, or concept. Great for learners who want to explore one subject at a time without long-term commitments.',
		mode: 'payment',
		price: 119.0,
	},
];

export const getProductByPriceId = (
	priceId: string
): StripeProduct | undefined => {
	return stripeProducts.find((product) => product.priceId === priceId);
};

export const getProductById = (id: string): StripeProduct | undefined => {
	return stripeProducts.find((product) => product.id === id);
};
