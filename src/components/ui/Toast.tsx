import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, AlertCircle, Info } from 'lucide-react';

export interface ToastProps {
	id: string;
	message: string;
	type: 'success' | 'error' | 'warning' | 'info';
	duration?: number;
	onClose: (id: string) => void;
}

const Toast: React.FC<ToastProps> = ({ id, message, type, duration = 5000, onClose }) => {
	useEffect(() => {
		const timer = setTimeout(() => {
			onClose(id);
		}, duration);

		return () => clearTimeout(timer);
	}, [id, duration, onClose]);

	const getIcon = () => {
		switch (type) {
			case 'success':
				return <CheckCircle className="w-5 h-5 text-green-500" />;
			case 'error':
				return <XCircle className="w-5 h-5 text-red-500" />;
			case 'warning':
				return <AlertCircle className="w-5 h-5 text-yellow-500" />;
			case 'info':
				return <Info className="w-5 h-5 text-blue-500" />;
			default:
				return <Info className="w-5 h-5 text-blue-500" />;
		}
	};

	const getBackgroundColor = () => {
		switch (type) {
			case 'success':
				return 'bg-green-50 border-green-200 text-green-800';
			case 'error':
				return 'bg-red-50 border-red-200 text-red-800';
			case 'warning':
				return 'bg-yellow-50 border-yellow-200 text-yellow-800';
			case 'info':
				return 'bg-blue-50 border-blue-200 text-blue-800';
			default:
				return 'bg-blue-50 border-blue-200 text-blue-800';
		}
	};

	return (
		<motion.div
			initial={{ opacity: 0, y: -50, scale: 0.9 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			exit={{ opacity: 0, y: -50, scale: 0.9 }}
			className={`max-w-md w-full ${getBackgroundColor()} border rounded-lg shadow-lg pointer-events-auto`}
		>
			<div className="p-4">
				<div className="flex items-center">
					<div className="flex-shrink-0">
						{getIcon()}
					</div>
					<div className="ml-3">
						<p className="text-sm font-medium">
							{message}
						</p>
					</div>
					<div className="ml-auto pl-3">
						<div className="-mx-1.5 -my-1.5">
							<button
								onClick={() => onClose(id)}
								className="inline-flex rounded-md p-1.5 text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
							>
								<span className="sr-only">Dismiss</span>
								<XCircle className="w-5 h-5" />
							</button>
						</div>
					</div>
				</div>
			</div>
		</motion.div>
	);
};

export default Toast;