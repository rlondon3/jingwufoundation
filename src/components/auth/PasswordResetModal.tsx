import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail } from 'lucide-react';
import passwordResetService from '../../services/passwordResetService';

interface PasswordResetModalProps {
	isOpen: boolean;
	onClose: () => void;
}

/**
 * Forgot password: we email a one-time link to the account's address. The
 * answer is the same whether or not the email has an account.
 */
const PasswordResetModal: React.FC<PasswordResetModalProps> = ({ isOpen, onClose }) => {
	const [email, setEmail] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState<string | null>(null);

	const handleClose = () => {
		setEmail('');
		setError(null);
		setSent(null);
		onClose();
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!email.trim()) return;
		setLoading(true);
		setError(null);
		try {
			setSent(await passwordResetService.requestResetLink(email.trim()));
		} catch (err: any) {
			setError(err.message || 'Could not send the email. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
					onClick={(e) => {
						if (e.target === e.currentTarget) handleClose();
					}}
				>
					<motion.div
						initial={{ scale: 0.95, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						exit={{ scale: 0.95, opacity: 0 }}
						className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
					>
						<div className="p-6">
							<div className="flex items-center justify-between mb-6">
								<h2 className="text-xl font-bold text-gray-900">Password Reset</h2>
								<button onClick={handleClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
									<X className="w-6 h-6" />
								</button>
							</div>

							{error && (
								<div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
									<p className="text-red-800 text-sm">{error}</p>
								</div>
							)}

							{sent ? (
								<div className="space-y-4 text-center">
									<Mail className="w-12 h-12 text-secondary-500 mx-auto" />
									<p className="text-sm text-gray-700">{sent}</p>
									<p className="text-xs text-gray-500">
										Don't see it? Check your spam folder, or try again in a few minutes.
									</p>
									<button type="button" onClick={handleClose} className="w-full btn-secondary rounded-lg py-2">
										Close
									</button>
								</div>
							) : (
								<form onSubmit={handleSubmit} className="space-y-4">
									<div className="text-center mb-4">
										<Mail className="w-12 h-12 text-secondary-500 mx-auto mb-2" />
										<h3 className="text-lg font-semibold text-gray-900">Reset Password</h3>
										<p className="text-sm text-gray-600">
											Enter your account's email address and we'll send you a link to choose a new password.
										</p>
									</div>
									<div>
										<label htmlFor="reset-email" className="sr-only">
											Email address
										</label>
										<input
											id="reset-email"
											type="email"
											required
											value={email}
											onChange={(e) => setEmail(e.target.value)}
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
											placeholder="Enter your email address"
										/>
									</div>
									<button
										type="submit"
										disabled={loading || !email.trim()}
										className="w-full btn-secondary rounded-lg py-2 disabled:opacity-50 disabled:cursor-not-allowed"
									>
										{loading ? 'Sending...' : 'Email me a reset link'}
									</button>
								</form>
							)}
						</div>
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	);
};

export default PasswordResetModal;
