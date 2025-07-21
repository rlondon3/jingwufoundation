import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AnimatePresence } from 'framer-motion';
import Toast, { ToastProps } from '../components/ui/Toast';

interface ToastContextType {
	showToast: (message: string, type: ToastProps['type'], duration?: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
	const context = useContext(ToastContext);
	if (!context) {
		throw new Error('useToast must be used within a ToastProvider');
	}
	return context;
};

interface ToastProviderProps {
	children: ReactNode;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
	const [toasts, setToasts] = useState<ToastProps[]>([]);

	const showToast = (message: string, type: ToastProps['type'], duration = 3000) => {
		const id = Math.random().toString(36).substr(2, 9);
		const newToast: ToastProps = {
			id,
			message,
			type,
			duration,
			onClose: removeToast,
		};
		setToasts((prev) => [...prev, newToast]);
	};

	const removeToast = (id: string) => {
		setToasts((prev) => prev.filter((toast) => toast.id !== id));
	};

	return (
		<ToastContext.Provider value={{ showToast }}>
			{children}
			
			{/* Toast Container */}
			<div className="fixed top-4 right-4 z-[10000] space-y-2 pointer-events-none">
				<AnimatePresence>
					{toasts.map((toast) => (
						<Toast key={toast.id} {...toast} />
					))}
				</AnimatePresence>
			</div>
		</ToastContext.Provider>
	);
};

export default ToastContext;