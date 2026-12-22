import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import TermsOfServiceModal from './TermsOfServiceModal';
import { termsOfServiceService } from '../../services/termsOfServiceService';
import FeedbackProfileGate from '../feedbackLicense/FeedbackProfileGate';

interface TermsOfServiceGuardProps {
	children: React.ReactNode;
}

const TermsOfServiceGuard: React.FC<TermsOfServiceGuardProps> = ({ children }) => {
	const { user, updateUserData } = useAuth();
	const { showToast } = useToast();
	const [isAccepting, setIsAccepting] = useState(false);

	const handleTermsAccepted = async () => {
		if (!user) return;
		
		setIsAccepting(true);
		try {
			await termsOfServiceService.acceptTerms(user.id.toString());
			
			// Update user data to reflect terms acceptance
			updateUserData({ requiresTermsAcceptance: false });
			
			// Show success toast
			showToast('Terms of service accepted successfully!', 'success');
			
		} catch (error) {
			console.error('Error accepting terms:', error);
			showToast('Failed to accept terms of service. Please try again.', 'error');
		} finally {
			setIsAccepting(false);
		}
	};

	// Updated Terms with the feedback license: the member confirms their details,
	// the feedback consent and the Terms on one screen, before anything else
	if (user?.requiresFeedbackProfile) {
		return <FeedbackProfileGate />;
	}

	// If user requires terms acceptance, show the modal
	if (user?.requiresTermsAcceptance) {
		return (
			<>
				{children}
				<TermsOfServiceModal
					isOpen={true}
					onClose={() => {}} // Cannot close when required
					onAccept={handleTermsAccepted}
					userId={user.id.toString()}
					isRequired={true}
				/>
			</>
		);
	}

	// User doesn't need terms acceptance, render children normally
	return <>{children}</>;
};

export default TermsOfServiceGuard;