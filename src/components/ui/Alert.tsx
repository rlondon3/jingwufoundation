import React from 'react';
import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from 'lucide-react';

export interface AlertProps {
	type: 'success' | 'error' | 'warning' | 'info';
	title: string;
	message?: string;
	onClose?: () => void;
	actions?: React.ReactNode;
}

const Alert: React.FC<AlertProps> = ({ type, title, message, onClose, actions }) => {
	const alertVariants = {
		success: 'bg-green-50 border-green-200',
		error: 'bg-red-50 border-red-200',
		warning: 'bg-yellow-50 border-yellow-200',
		info: 'bg-blue-50 border-blue-200',
	};

	const titleColors = {
		success: 'text-green-800',
		error: 'text-red-800',
		warning: 'text-yellow-800',
		info: 'text-blue-800',
	};

	const messageColors = {
		success: 'text-green-700',
		error: 'text-red-700',
		warning: 'text-yellow-700',
		info: 'text-blue-700',
	};

	const iconColors = {
		success: 'text-green-600',
		error: 'text-red-600',
		warning: 'text-yellow-600',
		info: 'text-blue-600',
	};

	const icons = {
		success: CheckCircle,
		error: AlertCircle,
		warning: AlertTriangle,
		info: Info,
	};

	const Icon = icons[type];

	return (
		<div className={`border rounded-lg p-4 ${alertVariants[type]}`}>
			<div className="flex items-start space-x-3">
				<Icon className={`w-5 h-5 mt-0.5 ${iconColors[type]}`} />
				<div className="flex-1">
					<h4 className={`text-sm font-medium mb-1 ${titleColors[type]}`}>
						{title}
					</h4>
					{message && (
						<p className={`text-sm ${messageColors[type]}`}>
							{message}
						</p>
					)}
					{actions && (
						<div className="mt-3">
							{actions}
						</div>
					)}
				</div>
				{onClose && (
					<button
						onClick={onClose}
						className="p-1 hover:bg-gray-100 rounded-full transition-colors"
					>
						<X className="w-4 h-4 text-gray-500" />
					</button>
				)}
			</div>
		</div>
	);
};

export default Alert;