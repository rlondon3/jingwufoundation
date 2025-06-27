import React, { createContext, useContext, useState } from 'react';

interface StripeContextType {
	publishableKey: string;
	apiEndpoint: string;
	isLoading: boolean;
	setLoading: (loading: boolean) => void;
}

const StripeContext = createContext<StripeContextType | undefined>(undefined);

interface StripeProviderProps {
	children: React.ReactNode;
	publishableKey: string;
	apiEndpoint: string;
}

export const StripeProvider: React.FC<StripeProviderProps> = ({
	children,
	publishableKey,
	apiEndpoint,
}) => {
	const [isLoading, setIsLoading] = useState(false);

	const setLoading = (loading: boolean) => {
		setIsLoading(loading);
	};

	return (
		<StripeContext.Provider
			value={{
				publishableKey,
				apiEndpoint,
				isLoading,
				setLoading,
			}}
		>
			{children}
		</StripeContext.Provider>
	);
};

export const useStripe = () => {
	const context = useContext(StripeContext);
	if (context === undefined) {
		throw new Error('useStripe must be used within a StripeProvider');
	}
	return context;
};
