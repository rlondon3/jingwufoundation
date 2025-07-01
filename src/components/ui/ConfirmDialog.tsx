import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export interface ConfirmDialogProps {
	isOpen: boolean;
	title: string;
	message: string;
	confirmText?: string;
	cancelText?: string;
	onConfirm: () => void;
	onCancel: () => void;
	variant?: 'danger' | 'warning' | 'info';
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
	isOpen,
	title,
	message,
	confirmText = 'Confirm',
	cancelText = 'Cancel',
	onConfirm,
	onCancel,
	variant = 'warning'
}) => {
	if (!isOpen) return null;

	const variantStyles = {
		danger: {
			icon: 'text-red-600',
			button: 'bg-red-600 hover:bg-red-700',
		},
		warning: {
			icon: 'text-yellow-600',
			button: 'bg-yellow-600 hover:bg-yellow-700',
		},
		info: {
			icon: 'text-blue-600',
			button: 'bg-blue-600 hover:bg-blue-700',
		},
	};

	const currentVariant = variantStyles[variant];

	return (
		<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
			<div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
				<div className="flex items-center justify-between p-6 border-b border-gray-200">
					<div className="flex items-center space-x-3">
						<AlertTriangle className={`w-6 h-6 ${currentVariant.icon}`} />
						<h2 className="text-lg font-semibold text-gray-900">{title}</h2>
					</div>
					<button
						onClick={onCancel}
						className="p-2 hover:bg-gray-100 rounded-full transition-colors"
					>
						<X className="w-5 h-5 text-gray-500" />
					</button>
				</div>
				<div className="p-6">
					<p className="text-gray-700 mb-6">{message}</p>
					<div className="flex justify-end space-x-3">
						<button
							onClick={onCancel}
							className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors"
						>
							{cancelText}
						</button>
						<button
							onClick={onConfirm}
							className={`px-4 py-2 text-white rounded-lg font-medium transition-colors ${currentVariant.button}`}
						>
							{confirmText}
						</button>
					</div>
				</div>
			</div>
		</div>
	);
};

export default ConfirmDialog;