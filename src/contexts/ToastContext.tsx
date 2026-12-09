import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AUTH_ERROR_EVENT } from '../services/api';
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

/**
 * After a login ends (expired, or signed out in another tab), panels that
 * were loading fail one after another on the way to the sign-in page. Their
 * error pop-ups say nothing useful, so hold them back for a moment.
 */
const AUTH_ERROR_QUIET_MS = 4000;
let quietUntil = 0;

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
	const [toasts, setToasts] = useState<ToastProps[]>([]);

	useEffect(() => {
		const onAuthError = () => {
			quietUntil = Date.now() + AUTH_ERROR_QUIET_MS;
			// Also clear error pop-ups that beat the sign-out by a moment
			setToasts((prev) => prev.filter((toast) => toast.type !== 'error'));
		};
		window.addEventListener(AUTH_ERROR_EVENT, onAuthError);
		return () => window.removeEventListener(AUTH_ERROR_EVENT, onAuthError);
	}, []);

	const showToast = (message: string, type: ToastProps['type'], duration = 3000) => {
		if (type === 'error' && Date.now() < quietUntil) return;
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