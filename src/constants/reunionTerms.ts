/**
 * Deposit terms shown in the reunion deposit modal.
 *
 * The backend holds the canonical copy in src/config/reunionTerms.js and rejects
 * checkout when the version sent from here doesn't match, so that we never record
 * consent to wording the payer didn't actually see. Bump the version on both
 * sides together whenever the text changes.
 */
export const REUNION_TERMS_VERSION = '2026-08-02';

export const REUNION_TERMS_TEXT =
	'This is deposit 1/2 — and used to reserve class time and banquet with Grandmaster Li Yujie. It is non-refundable.';
