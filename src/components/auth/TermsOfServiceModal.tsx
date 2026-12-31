import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Check, AlertTriangle } from 'lucide-react';
import { termsOfServiceService } from '../../services/termsOfServiceService';

interface TermsOfServiceModalProps {
	isOpen: boolean;
	onClose: () => void;
	onAccept: () => void;
	// Omitted at sign-up, before the account exists; the form records acceptance
	userId?: string;
	isRequired?: boolean;
}

const TermsOfServiceModal: React.FC<TermsOfServiceModalProps> = ({
	isOpen,
	onClose,
	onAccept,
	userId,
	isRequired = false,
}) => {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [accepted, setAccepted] = useState(false);
	// Accepting unlocks once the reader has scrolled to the end of the Terms
	const [readToEnd, setReadToEnd] = useState(false);
	const scrollRef = useRef<HTMLDivElement>(null);
	const checkEnd = () => {
		const el = scrollRef.current;
		if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setReadToEnd(true);
	};
	useEffect(() => {
		if (!isOpen) return;
		// Opened again (e.g. after unticking the Terms box): start fresh
		setReadToEnd(false);
		setAccepted(false);
		setLoading(false);
		setError(null);
		const t = setTimeout(checkEnd, 300); // short enough to fit: nothing to scroll
		return () => clearTimeout(t);
	}, [isOpen]);

	const handleClose = () => {
		if (!isRequired) {
			onClose();
		}
	};

	const handleAccept = async () => {
		if (!accepted) {
			setError('Please check the box to agree to the terms of service');
			return;
		}

		setLoading(true);
		setError(null);

		try {
			if (userId) {
				await termsOfServiceService.acceptTerms(userId);
			}
			setLoading(false);
			onAccept(); // This will handle the toast and closing
		} catch (err: any) {
			setError(
				err.response?.data?.error || 'Failed to accept terms of service'
			);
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
					className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
					onClick={(e) => {
						if (e.target === e.currentTarget && !isRequired) {
							handleClose();
						}
					}}
				>
					<motion.div
						initial={{ scale: 0.95, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						exit={{ scale: 0.95, opacity: 0 }}
						className='bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden'
					>
						<div className='p-6 border-b border-gray-200'>
							<div className='flex items-center justify-between'>
								<div className='flex items-center gap-2'>
									<FileText className='w-6 h-6 text-secondary-500' />
									<h2 className='text-xl font-bold text-gray-900'>
										Jing Wu Method Online - Terms of Service
									</h2>
								</div>
								{!isRequired && (
									<button
										onClick={handleClose}
										className='text-gray-400 hover:text-gray-600'
									>
										<X className='w-6 h-6' />
									</button>
								)}
							</div>
							{isRequired && (
								<p className='text-sm text-amber-600 mt-2 flex items-center gap-2'>
									<AlertTriangle className='w-4 h-4' />
									You must accept the terms of service to continue using our
									platform.
								</p>
							)}
						</div>

						<div ref={scrollRef} onScroll={checkEnd} className='p-6 overflow-y-auto max-h-[60vh]'>
							<div className='prose prose-sm max-w-none text-gray-700 leading-relaxed'>
								<div className='text-center mb-6'>
									<h1 className='text-2xl font-bold text-gray-900 mb-2'>
										JING WU METHOD ONLINE
									</h1>
									<h2 className='text-xl font-bold text-gray-800 mb-2'>
										TERMS OF SERVICE
									</h2>
									<p className='text-sm text-gray-600'>
										Version 2.0 · Effective Date: 01/01/2027
									</p>
								</div>

								<div className='space-y-6'>
									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											1. ACCEPTANCE OF TERMS
										</h3>
										<p className='mb-3'>
											Welcome to Jing Wu Method Online ("
											<strong>Platform</strong>"), operated by Jing Wu Pai
											Incorporated, DBA Jing Wu Foundation ("
											<strong>Foundation</strong>," "<strong>we</strong>," "
											<strong>us</strong>," or "<strong>our</strong>"), a
											California 501(c)(3) nonprofit corporation. These Terms of
											Service ("<strong>Terms</strong>") govern your use of our
											website at www.jingwupai.org and related services.
										</p>
										<p className='mb-3'>
											By accessing or using our Platform, you agree to be bound
											by these Terms. If you do not agree to these Terms, you
											may not use our Platform.
										</p>
										<p className='font-bold text-red-600'>
											IMPORTANT: These Terms include a binding arbitration
											clause and class action waiver in Section 11. Please read
											carefully.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											2. ORGANIZATIONAL MISSION & EDUCATIONAL PURPOSE
										</h3>
										<p>
											The Foundation is a nonprofit organization dedicated to
											preserving and advancing traditional Chinese culture
											through rigorous research and education in Chinese
											Internal Martial Arts. Our mission is to make authentic
											traditional knowledge accessible through systematic,
											evidence-based instruction.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											3. ELIGIBILITY
										</h3>
										<p className='mb-2'>To use this Platform, you must:</p>
										<ul className='list-disc list-inside space-y-1 ml-4'>
											<li>
												Be at least 18 years old, or have parental/guardian
												consent
											</li>
											<li>Provide accurate registration information</li>
											<li>Comply with all applicable laws</li>
											<li>
												Understand that martial arts training involves inherent
												physical risks
											</li>
										</ul>
										<p className='mt-3'>
											<strong>International Users:</strong> While we primarily
											serve US-based students, international users are welcome.
											You are responsible for compliance with your local laws
											and regulations.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											4. ACCOUNT REGISTRATION & SECURITY
										</h3>
										<h4 className='font-bold mb-2'>4.1 Account Creation</h4>
										<p className='mb-2'>
											You must create an account to access most Platform
											features. You agree to:
										</p>
										<ul className='list-disc list-inside space-y-1 ml-4 mb-3'>
											<li>Provide accurate, current information</li>
											<li>Maintain the security of your login credentials</li>
											<li>Notify us immediately of unauthorized access</li>
											<li>
												Accept responsibility for all activities under your
												account
											</li>
										</ul>
										<h4 className='font-bold mb-2'>4.2 Account Termination</h4>
										<p>
											You may deactivate your account at any time through your
											account settings. We may suspend or terminate accounts
											that violate these Terms or applicable law.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											5. COURSE CONTENT & EDUCATIONAL MATERIALS
										</h3>
										<h4 className='font-bold mb-2'>5.1 Our Content</h4>
										<p className='mb-3'>
											All course materials, including videos, text, images, and
											instructional content ("
											<strong>Educational Content</strong>"), are protected by
											copyright and trademark laws. Educational Content is
											licensed to you for personal, non-commercial educational
											use only.
										</p>
										<h4 className='font-bold mb-2'>5.2 The Jing Wu Method™</h4>
										<p className='mb-3'>
											The instructional methodology and systematic approach
											presented in our courses ("<strong>Jing Wu Method</strong>
											") is proprietary to the Foundation and protected by
											intellectual property laws. Unauthorized reproduction or
											commercial use is prohibited.
										</p>
										<h4 className='font-bold mb-2'>
											5.3 Traditional Knowledge
										</h4>
										<p className='mb-3'>
											While we teach traditional Chinese martial arts, our
											specific pedagogical approach, sequencing, and
											instructional materials are original works of the
											Foundation.
										</p>
										<h4 className='font-bold mb-2'>
											5.4 Third-Party Resources
										</h4>
										<p>
											We may reference public blogs, YouTube videos, and other
											third-party educational resources. Such materials remain
											the property of their respective owners and are used under
											fair use principles.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											6. PERMITTED USES & RESTRICTIONS
										</h3>
										<h4 className='font-bold mb-2'>6.1 You May:</h4>
										<ul className='list-disc list-inside space-y-1 ml-4 mb-3'>
											<li>
												Access the courses you purchased, and the Series and courses
												your Series Pass opens while it is active, for personal
												learning
											</li>
											<li>
												Download materials designated as downloadable for
												offline study
											</li>
											<li>
												Share general feedback and participate in permitted
												community features
											</li>
											<li>
												Reference our teachings in academic or personal contexts
												with proper attribution
											</li>
										</ul>
										<h4 className='font-bold mb-2'>6.2 You May Not:</h4>
										<ul className='list-disc list-inside space-y-1 ml-4'>
											<li>Record, copy, or redistribute our video content</li>
											<li>Share login credentials with others</li>
											<li>
												Use our content for commercial purposes without written
												permission
											</li>
											<li>
												Reverse engineer or attempt to extract our proprietary
												methods
											</li>
											<li>Violate intellectual property rights</li>
											<li>Engage in any illegal or harmful activities</li>
										</ul>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											7. TRADITIONAL CHINESE PRACTICES & ASSUMPTION OF RISK
										</h3>
										<h4 className='font-bold mb-2'>7.1 Inherent Risks</h4>
										<div className='bg-red-50 border-l-4 border-red-400 p-4 mb-3'>
											<p className='font-bold text-red-800 mb-2'>WARNING:</p>
											<p className='text-red-700'>
												Traditional Chinese practices including martial arts,
												meditation, qigong, tai chi, and related mind-body
												disciplines involve inherent risks including but not
												limited to:
											</p>
										</div>
										<div className='mb-3'>
											<p className='font-bold mb-2'>Physical Risks:</p>
											<ul className='list-disc list-inside space-y-1 ml-4'>
												<li>
													Injury, strain, or physical harm from movement
													practices
												</li>
												<li>Falls, balance issues, or coordination problems</li>
												<li>Cardiovascular stress or breathing difficulties</li>
												<li>Aggravation of pre-existing medical conditions</li>
												<li>Disability or death in extreme cases</li>
											</ul>
										</div>
										<div className='mb-3'>
											<p className='font-bold mb-2'>
												Psychological/Energetic Risks:
											</p>
											<ul className='list-disc list-inside space-y-1 ml-4'>
												<li>
													Emotional releases or psychological effects from
													meditation
												</li>
												<li>Spiritual or consciousness-altering experiences</li>
												<li>Energy cultivation effects from qigong practice</li>
												<li>Dizziness, disorientation, or altered states</li>
												<li>Unexpected emotional or mental responses</li>
											</ul>
										</div>
										<h4 className='font-bold mb-2'>7.2 Medical Clearance</h4>
										<p className='mb-3'>
											You should consult with a physician before beginning any
											traditional Chinese practice program. Do not attempt any
											techniques if you have medical, psychological, or physical
											conditions that could be aggravated by these activities.
										</p>
										<h4 className='font-bold mb-2'>
											7.3 Personal Responsibility
										</h4>
										<p className='mb-2'>You are solely responsible for:</p>
										<ul className='list-disc list-inside space-y-1 ml-4 mb-3'>
											<li>
												Determining your physical, mental, and emotional
												capabilities and limitations
											</li>
											<li>
												Practicing in a safe environment appropriate for the
												activities
											</li>
											<li>Using proper safety equipment when appropriate</li>
											<li>
												Stopping activity immediately if you experience pain,
												discomfort, or adverse effects
											</li>
											<li>
												Seeking professional medical or psychological help if
												needed
											</li>
											<li>
												Understanding that these are traditional practices that
												may affect you physically, mentally, and energetically
											</li>
										</ul>
										<h4 className='font-bold mb-2'>
											7.4 Limitation of Liability
										</h4>
										<p className='font-bold text-red-600'>
											THE FOUNDATION ASSUMES NO RESPONSIBILITY FOR ANY INJURIES,
											ADVERSE EFFECTS, OR CONSEQUENCES RESULTING FROM YOUR
											PARTICIPATION IN ANY TRADITIONAL CHINESE PRACTICES TAUGHT
											THROUGH OUR PLATFORM. YOU PARTICIPATE ENTIRELY AT YOUR OWN
											RISK.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											8. FEEDBACK
										</h3>
										<p className='mb-3'>
											Any comments, messages, reviews, suggestions or other
											feedback you send us about the platform, courses or
											publications is given voluntarily. You grant the Jing Wu
											Foundation a perpetual, irrevocable, worldwide,
											royalty-free right to use, reproduce, edit for length and
											publish that feedback for any purpose, including
											advertising and promotion, without payment or further
											permission.
										</p>
										<p className='mb-3'>
											We may publish your feedback together with the first name,
											last initial, art and years of training you provided at
											registration.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											9. PAYMENT TERMS & ALL SALES FINAL POLICY
										</h3>
										<h4 className='font-bold mb-2'>9.1 Pricing</h4>
										<p className='mb-3'>
											Prices are displayed in US dollars and reflect our mission-driven
											approach to education. As a 501(c)(3) organization,
											our pricing supports cultural preservation and educational
											research rather than profit maximization. Prices may change
											without notice, with current pricing applying at the time of
											purchase. Subscription price changes are covered in 9.4.
										</p>
										<h4 className='font-bold mb-2'>9.2 Payment Processing</h4>
										<p className='mb-3'>
											Payments are processed through Stripe or PayPal. By paying
											through either, you agree to its terms of service and
											privacy policy.
										</p>
										<h4 className='font-bold mb-2'>
											9.3 ALL SALES FINAL POLICY
										</h4>
										<div className='bg-amber-50 border-l-4 border-amber-400 p-4 mb-3'>
											<p className='font-bold text-amber-800 flex items-center gap-2 mb-2'>
												<AlertTriangle className='w-5 h-5' />
												IMPORTANT NOTICE: ALL PAYMENTS ARE FINAL. NO REFUNDS WILL BE PROVIDED.
											</p>
											<p className='text-amber-700 mb-2'>
												This includes courses, publications, shop items, Q&amp;A
												sessions, class fees, deposits, and every subscription
												payment, including any unused part of a month or year. This
												policy:
											</p>
											<ul className='list-disc list-inside space-y-1 ml-4 text-amber-700'>
												<li>Protects our educational content from abuse</li>
												<li>Ensures fair access for all students</li>
												<li>Supports our nonprofit educational mission</li>
												<li>
													Allows us to invest revenue in research and content
													development
												</li>
											</ul>
										</div>
										<h4 className='font-bold mb-2'>9.4 Subscriptions</h4>
										<p className='mb-3'>
											Subscriptions, including the Series Pass and mentorship,
											renew automatically at the end of each month or year, and
											you are charged the price shown when you subscribed until
											you cancel. You can cancel at any time from your account or
											by contacting admin@jingwupai.org. Cancelling stops future
											renewals; you keep access until the end of the month or year
											you paid for. If we change a subscription's price, the new
											price applies to new subscriptions; we will not change the
											price of your existing subscription without notifying you in
											advance.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											10. THE SERIES PASS
										</h3>
										<h4 className='font-bold mb-2'>10.1 What It Opens</h4>
										<p className='mb-3'>
											A Series is offered only through the Series Pass; it has no
											price of its own and is not sold separately. The yearly Pass
											opens every published Series and course. The monthly Pass
											opens one Series of your choice, which you may switch once a
											month, and one course, which opens one module a month, with
											up to three course switches a year. A Series you switch away
											from keeps the lessons released while it was yours; lessons
											released after you switched open if you pick it again.
										</p>
										<h4 className='font-bold mb-2'>10.2 Moving to Yearly</h4>
										<p className='mb-3'>
											If you move from the monthly to the yearly Pass, your
											monthly Pass ends when the yearly payment goes through. No
											refund or credit is given for the rest of that month.
										</p>
										<h4 className='font-bold mb-2'>10.3 When a Pass Ends</h4>
										<p className='mb-3'>
											When your Pass ends, whether you cancelled or a payment
											failed, the Series and courses it opened close. Your
											progress is kept, and they open again if you rejoin. Courses
											you purchased outright are not affected.
										</p>
										<h4 className='font-bold mb-2'>10.4 Changes to the Pass</h4>
										<p className='mb-3'>
											The Series and courses offered, and their release schedule,
											may change over time as we add, revise or retire content.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											11. DISPUTE RESOLUTION
										</h3>
										<h4 className='font-bold mb-2'>11.1 Informal Resolution</h4>
										<p className='mb-3'>
											Before filing any claim, you agree to contact us at
											admin@jingwupai.org to attempt informal resolution.
										</p>
										<h4 className='font-bold mb-2'>11.2 Binding Arbitration</h4>
										<p className='mb-3'>
											Any dispute arising from these Terms or your use of the
											Platform shall be resolved through binding arbitration
											rather than in court, except for disputes that qualify for
											small claims court.
										</p>
										<h4 className='font-bold mb-2'>11.3 Class Action Waiver</h4>
										<p className='font-bold text-red-600'>
											YOU WAIVE ANY RIGHT TO PARTICIPATE IN A CLASS ACTION
											LAWSUIT OR CLASS-WIDE ARBITRATION AGAINST THE FOUNDATION.
										</p>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											12. GENERAL PROVISIONS
										</h3>
										<h4 className='font-bold mb-2'>12.1 Contact Information</h4>
										<p className='mb-1'>
											For questions about these Terms, contact us at:
										</p>
										<div className='ml-4 space-y-1'>
											<p>
												<strong>
													Jing Wu Pai Incorporated, DBA Jing Wu Foundation
												</strong>
											</p>
											<p>
												<strong>Email:</strong> admin@jingwupai.org
											</p>
											<p>
												<strong>Phone:</strong> (916) 707-4373
											</p>
											<p>
												<strong>Address:</strong> Shasta Lake, CA
											</p>
										</div>
									</section>

									<section>
										<h3 className='text-lg font-bold text-gray-900 mb-3'>
											13. EFFECTIVE DATE & ACCEPTANCE
										</h3>
										<p className='mb-3'>
											These Terms (version 2.0) are effective as of 01/01/2027.
											By using our Platform after this date, you agree to be
											bound by these Terms. Earlier versions were effective from
											07/14/2025.
										</p>
										<p className='mb-3'>
											<strong>Last Updated:</strong> 01/01/2027
										</p>
										<p className='text-sm text-gray-600'>
											© 2025 Jing Wu Pai Incorporated. All rights reserved. Jing
											Wu Method™ is a trademark of Jing Wu Pai Incorporated.
										</p>
									</section>
								</div>
							</div>
						</div>

						<div className='p-6 border-t border-gray-200 bg-gray-50'>
							{error && (
								<div className='bg-red-50 border border-red-200 rounded-lg p-3 mb-4'>
									<p className='text-red-800 text-sm'>{error}</p>
								</div>
							)}

							<div className='flex items-center gap-3 mb-4'>
								<label className='flex items-center gap-2 cursor-pointer'>
									<input
										type='checkbox'
										checked={accepted}
										disabled={!readToEnd}
										onChange={(e) => setAccepted(e.target.checked)}
										className='w-4 h-4 text-secondary-500 bg-gray-100 border-gray-300 rounded focus:ring-secondary-500 focus:ring-2'
									/>
									<span className={`text-sm ${readToEnd ? 'text-gray-700' : 'text-gray-400'}`}>
										I have read and agree to the Terms of Service
									</span>
								</label>
								{!readToEnd && <span className='text-xs text-gray-500'>Scroll to the end to accept.</span>}
							</div>

							<div className='flex gap-3'>
								{!isRequired && (
									<button
										type='button'
										onClick={handleClose}
										disabled={loading}
										className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50'
									>
										Cancel
									</button>
								)}
								<button
									type='button'
									onClick={handleAccept}
									disabled={loading || !accepted || !readToEnd}
									className={`${
										isRequired ? 'w-full' : 'flex-1'
									} btn-secondary rounded-lg py-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
								>
									{loading ? (
										'Accepting...'
									) : (
										<>
											<Check className='w-4 h-4' />I Accept
										</>
									)}
								</button>
							</div>
						</div>
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	);
};

export default TermsOfServiceModal;
