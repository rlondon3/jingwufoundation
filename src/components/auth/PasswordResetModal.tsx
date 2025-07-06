import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import passwordResetService, {
	SecurityQuestions,
	SecurityAnswers,
	ResetRequestResult,
} from '../../services/passwordResetService';

interface PasswordResetModalProps {
	isOpen: boolean;
	onClose: () => void;
	onTempPasswordReceived: (result: ResetRequestResult) => void;
	onAutoLogin?: (username: string, tempPassword: string) => void;
}

type Step = 'email' | 'security' | 'tempPassword';

const PasswordResetModal: React.FC<PasswordResetModalProps> = ({
	isOpen,
	onClose,
	onTempPasswordReceived,
	onAutoLogin,
}) => {
	const [step, setStep] = useState<Step>('email');
	const [email, setEmail] = useState('');
	const [securityQuestions, setSecurityQuestions] =
		useState<SecurityQuestions | null>(null);
	const [securityAnswers, setSecurityAnswers] = useState<SecurityAnswers>({
		username: '',
		city: '',
		country: '',
	});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [showTempPassword, setShowTempPassword] = useState(false);
	const [tempPasswordResult, setTempPasswordResult] =
		useState<ResetRequestResult | null>(null);
	const [copySuccess, setCopySuccess] = useState(false);

	const resetModal = () => {
		setStep('email');
		setEmail('');
		setSecurityQuestions(null);
		setSecurityAnswers({ username: '', city: '', country: '' });
		setError(null);
		setTempPasswordResult(null);
		setShowTempPassword(false);
		setCopySuccess(false);
	};

	const handleClose = () => {
		resetModal();
		onClose();
	};

	const handleEmailSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!email.trim()) return;

		setLoading(true);
		setError(null);

		try {
			const questions = await passwordResetService.getSecurityQuestions(email);
			setSecurityQuestions(questions);
			setStep('security');
		} catch (err: any) {
			setError(
				err.response?.data?.error || 'Failed to retrieve security questions'
			);
		} finally {
			setLoading(false);
		}
	};

	const handleSecuritySubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (
			!securityAnswers.username.trim() ||
			!securityAnswers.city.trim() ||
			!securityAnswers.country.trim()
		) {
			setError('Please fill in all security answers');
			return;
		}

		setLoading(true);
		setError(null);

		try {
			const result = await passwordResetService.requestPasswordReset(
				email,
				securityAnswers
			);
			setTempPasswordResult(result);
			setStep('tempPassword');
			onTempPasswordReceived(result); // This will pre-fill the login form but not close modal
		} catch (err: any) {
			setError(err.response?.data?.error || 'Security verification failed');
		} finally {
			setLoading(false);
		}
	};

	const handleSecurityAnswerChange = (field: keyof SecurityAnswers, value: string) => {
		setSecurityAnswers((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	const copyToClipboard = async (text: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopySuccess(true);
			// Reset copy success message after 3 seconds
			setTimeout(() => setCopySuccess(false), 3000);
		} catch (err) {
			console.error('Failed to copy to clipboard:', err);
			// Fallback for older browsers
			const textArea = document.createElement('textarea');
			textArea.value = text;
			document.body.appendChild(textArea);
			textArea.select();
			try {
				document.execCommand('copy');
				setCopySuccess(true);
				setTimeout(() => setCopySuccess(false), 3000);
			} catch (fallbackErr) {
				console.error('Fallback copy failed:', fallbackErr);
			}
			document.body.removeChild(textArea);
		}
	};

	const renderEmailStep = () => (
		<form onSubmit={handleEmailSubmit} className="space-y-4">
			<div className="text-center mb-4">
				<Mail className="w-12 h-12 text-secondary-500 mx-auto mb-2" />
				<h3 className="text-lg font-semibold text-gray-900">Reset Password</h3>
				<p className="text-sm text-gray-600">
					Enter your email address to begin password reset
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
				{loading ? 'Getting Questions...' : 'Continue'}
			</button>
		</form>
	);

	const renderSecurityStep = () => (
		<form onSubmit={handleSecuritySubmit} className="space-y-4">
			<div className="text-center mb-4">
				<Lock className="w-12 h-12 text-secondary-500 mx-auto mb-2" />
				<h3 className="text-lg font-semibold text-gray-900">Security Verification</h3>
				<p className="text-sm text-gray-600">
					Answer these questions to verify your identity
				</p>
			</div>

			<div className="space-y-3">
				<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">
						What is your username?
					</label>
					{securityQuestions?.hints && (
						<p className="text-xs text-gray-500 mb-1">
							Hint: {securityQuestions.hints.username}
						</p>
					)}
					<input
						type="text"
						required
						value={securityAnswers.username}
						onChange={(e) =>
							handleSecurityAnswerChange('username', e.target.value)
						}
						className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
						placeholder="Enter your username"
					/>
				</div>

				<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">
						What city are you in?
					</label>
					{securityQuestions?.hints && (
						<p className="text-xs text-gray-500 mb-1">
							Hint: {securityQuestions.hints.city}
						</p>
					)}
					<input
						type="text"
						required
						value={securityAnswers.city}
						onChange={(e) =>
							handleSecurityAnswerChange('city', e.target.value)
						}
						className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
						placeholder="Enter your city"
					/>
				</div>

				<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">
						What country are you in?
					</label>
					{securityQuestions?.hints && (
						<p className="text-xs text-gray-500 mb-1">
							Hint: {securityQuestions.hints.country}
						</p>
					)}
					<input
						type="text"
						required
						value={securityAnswers.country}
						onChange={(e) =>
							handleSecurityAnswerChange('country', e.target.value)
						}
						className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
						placeholder="Enter your country"
					/>
				</div>
			</div>

			<div className="flex gap-3">
				<button
					type="button"
					onClick={() => setStep('email')}
					disabled={loading}
					className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
				>
					Back
				</button>
				<button
					type="submit"
					disabled={loading}
					className="flex-1 btn-secondary rounded-lg py-2 disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{loading ? 'Verifying...' : 'Verify'}
				</button>
			</div>
		</form>
	);

	const renderTempPasswordStep = () => (
		<div className="space-y-4">
			<div className="text-center mb-4">
				<div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
					<Lock className="w-6 h-6 text-green-600" />
				</div>
				<h3 className="text-lg font-semibold text-gray-900">
					Temporary Password Generated
				</h3>
				<p className="text-sm text-gray-600">
					Use this temporary password to log in, then set a new password
				</p>
			</div>

			{tempPasswordResult && (
				<div className="space-y-3">
					<div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
						<div className="flex items-center justify-between mb-2">
							<label className="text-sm font-medium text-gray-700">
								Temporary Password:
							</label>
							<button
								type="button"
								onClick={() => setShowTempPassword(!showTempPassword)}
								className="text-gray-500 hover:text-gray-700"
							>
								{showTempPassword ? (
									<EyeOff className="w-4 h-4" />
								) : (
									<Eye className="w-4 h-4" />
								)}
							</button>
						</div>
						<div className="flex items-center gap-2">
							<code className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded text-lg font-mono">
								{showTempPassword
									? tempPasswordResult.tempPassword
									: '••••••••••••'}
							</code>
							<button
								type="button"
								onClick={() =>
									copyToClipboard(tempPasswordResult.tempPassword)
								}
								className={`px-3 py-2 text-sm rounded transition-colors ${
									copySuccess
										? 'bg-green-500 text-white'
										: 'bg-secondary-500 text-white hover:bg-secondary-600'
								}`}
							>
								{copySuccess ? 'Copied!' : 'Copy'}
							</button>
						</div>
					</div>

					<div className="text-xs text-gray-600 space-y-1">
						<p>
							<strong>Username:</strong> {tempPasswordResult.user.username}
						</p>
						<p>
							<strong>Expires:</strong>{' '}
							{new Date(tempPasswordResult.expiresAt).toLocaleString()}
						</p>
						<p className="text-amber-600">
							⚠️ This password expires in 30 minutes and can only be used once.
						</p>
					</div>
				</div>
			)}

			<button
				type="button"
				onClick={() => {
					if (tempPasswordResult && onAutoLogin) {
						onAutoLogin(tempPasswordResult.user.username, tempPasswordResult.tempPassword);
					}
					handleClose();
				}}
				className="w-full btn-secondary rounded-lg py-2"
			>
				Close & Login
			</button>
		</div>
	);

	return (
		<AnimatePresence>
			{isOpen && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
					onClick={(e) => {
						if (e.target === e.currentTarget) {
							handleClose();
						}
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
								<div className="flex items-center gap-2">
									<h2 className="text-xl font-bold text-gray-900">
										Password Reset
									</h2>
								</div>
								<button
									onClick={handleClose}
									className="text-gray-400 hover:text-gray-600"
								>
									<X className="w-6 h-6" />
								</button>
							</div>

							{error && (
								<div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
									<p className="text-red-800 text-sm">{error}</p>
								</div>
							)}

							{step === 'email' && renderEmailStep()}
							{step === 'security' && renderSecurityStep()}
							{step === 'tempPassword' && renderTempPasswordStep()}
						</div>
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	);
};

export default PasswordResetModal;