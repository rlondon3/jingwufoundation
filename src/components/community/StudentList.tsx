import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
	Users,
	Lock,
	MessageSquare,
	Edit,
	Trash2,
	ChevronDown,
	ChevronUp,
	User,
	Check,
	X,
	UserX,
	UserPlus,
	Copy,
	Star,
	MailMinus,
	Mail,
	Gift,
	Unlock,
	Crown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ChatWindow from './ChatWindow';
import { termsOfServiceService } from '../../services/termsOfServiceService';
import { userService } from '../../services/userService';
import { useToast } from '../../contexts/ToastContext';
import { LEARNING_INTEREST_OPTIONS, type LearningInterest } from '../../services/learningInterestService';
import peopleService, { type Person } from '../../services/peopleService';
import { membershipService } from '../../services/membershipService';
import { NewsletterSubscriber } from '../../services/newsletterService';

interface EnrolledCourseDetails {
	courseId: string;
	courseName: string;
	progress: number;
	startDate: string;
	isSeries?: boolean;
}

const SeriesTag = () => (
	<span className='ml-2 px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-semibold uppercase tracking-wide align-middle'>
		Series
	</span>
);

/** "2026-12-14" as the reader's local date; '' when there's no date */
const formatDay = (day?: string) => {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day || '');
	if (!m) return day ? new Date(day).toLocaleDateString() : '';
	return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString();
};

interface Privacy {
	profile: 'public' | 'private';
	progress: 'public' | 'private';
	courses: 'public' | 'private';
}

interface Student {
	id: string;
	name: string;
	email: string;
	avatar: string;
	progress?: number;
	privacy: Privacy;
	enrolledCoursesDetails?: EnrolledCourseDetails[];
	role?: string;
	city?: string;
	country?: string;
	martialArt?: string;
	experience?: number;
	username?: string;
	martial_art?: string;
	current_courses?: any[];
	termsAccepted?: boolean;
	is_active?: boolean;
	deletion_requested?: boolean;
	newsletter_unsubscribed_at?: string | null;
	/** Their answer to "What would you like to learn?" (shown to admins) */
	learning_interest?: LearningInterest | null;
	/** Admin only: playlists this person unlocked (by inviting a friend, or as that friend) */
	unlocked_playlists?: {
		id: number;
		title: string;
		unlocked_at: string;
		/** They were invited by this person */
		invited_by?: { id: number; name: string } | null;
		/** Friends they invited who confirmed */
		invited?: { id: number; name: string }[];
	}[];
	/** Admin only: their Series Pass, if it gives access now */
	series_pass?: {
		state: 'active' | 'ending' | 'payment_failing' | 'given';
		until: string | null;
		provider: 'stripe' | 'paypal' | 'granted';
		price_cents: number | null;
		plan?: 'monthly' | 'yearly';
	} | null;
	created_at?: string;
	signup_date?: string;
}

const EBOOK_HOW: Record<string, string> = { stripe: 'card', paypal: 'PayPal', gift: 'gift', member: 'in a course' };
const shortDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : '');

/** Admin: what a person bought, their classes and bookings, and other emails merged into them */
const PersonActivity = ({ person }: { person: Person | undefined }) => {
	if (!person) return null;
	const rows: [string, string][] = [];
	if (person.ebooks.length)
		rows.push(['Ebooks', person.ebooks.map((e) => `${e.title || `#${e.resource_id}`} (${EBOOK_HOW[e.how] || e.how}, ${shortDate(e.at)})`).join('; ')]);
	if (person.classes.length) rows.push(['Classes', person.classes.map((c) => `${c.title} (${c.status})`).join('; ')]);
	if (person.bookings.length)
		rows.push(['Bookings', person.bookings.map((b) => `${b.type.replace(/_/g, ' ')} ${shortDate(b.at)}`).join('; ')]);
	const others = person.emails.filter((e) => e !== person.email);
	if (others.length) rows.push(['Other emails', others.join(', ')]);
	return (
		<div>
			<h4 className='font-medium text-gray-900 mb-2'>Purchases &amp; activity</h4>
			{rows.length ? (
				<dl className='space-y-1 text-sm'>
					{rows.map(([label, value]) => (
						<div key={label} className='flex gap-3'>
							<dt className='text-gray-600 shrink-0 w-28'>{label}:</dt>
							<dd className='m-0 text-gray-900'>{value}</dd>
						</div>
					))}
				</dl>
			) : (
				<p className='m-0 text-sm text-gray-500'>No ebooks, classes or bookings.</p>
			)}
		</div>
	);
};

interface StudentListProps {
	students: Student[];
	/** Admin only: website newsletter sign-ups without an account */
	newsletterSubscribers?: NewsletterSubscriber[];
	isAdminView: boolean;
	currentUserId: string;
	onEditUser?: (
		user: Student,
		reactivateFunction?: (student: Student) => Promise<void>
	) => void;
	onDeleteUser?: (user: Student) => void;
	onDeleteRequest?: (user: Student) => void;
	onCancelDeleteRequest?: (user: Student) => void;
}


const passDate = (d: string | null) =>
	d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';

/** Hover text for the Series Pass pill */
const seriesPassTitle = (pass: NonNullable<Student['series_pass']>) => {
	const paid = `${pass.provider === 'paypal' ? 'PayPal' : 'Card'}${
		pass.price_cents ? `, $${(pass.price_cents / 100).toFixed(2)}/${pass.plan === 'yearly' ? 'year' : 'month'}` : ''
	}`;
	if (pass.state === 'given') return `Series Pass given by you, until ${passDate(pass.until)}`;
	if (pass.state === 'payment_failing') return `Series Pass: last payment failed, retrying (${paid})`;
	if (pass.state === 'ending') return `Series Pass: cancelled, access until ${passDate(pass.until)} (${paid})`;
	return `${pass.plan === 'yearly' ? 'Yearly' : 'Monthly'} Series Pass: renews ${passDate(pass.until)} (${paid})`;
};

const StudentList = ({
	students,
	newsletterSubscribers = [],
	isAdminView,
	currentUserId,
	onEditUser,
	onDeleteUser,
	onDeleteRequest,
	onCancelDeleteRequest,
}: StudentListProps) => {
	const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
	const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
	const [termsStatus, setTermsStatus] = useState<Record<string, boolean>>({});
	const [reactivatingUsers, setReactivatingUsers] = useState<Set<string>>(
		new Set()
	);
	const [copySuccess, setCopySuccess] = useState(false);
	const [copyNotEnrolledSuccess, setCopyNotEnrolledSuccess] = useState(false);
	const [copyNoTOSSuccess, setCopyNoTOSSuccess] = useState(false);
	const [copyNewsletterSuccess, setCopyNewsletterSuccess] = useState(false);
	// Admin: show everyone, only students, or only newsletter sign-ups
	const [searchParams] = useSearchParams();
	const [audienceFilter, setAudienceFilter] = useState<'all' | 'students' | 'series_pass' | 'newsletter'>(
		searchParams.get('show') === 'series_pass' ? 'series_pass' : 'all'
	);
	const { showToast } = useToast();

	// Admin: Passes given or removed here, shown before the list reloads
	const [passChanges, setPassChanges] = useState<Record<string, Student['series_pass']>>({});
	const passOf = (student: Student) =>
		student.id in passChanges ? passChanges[student.id] : student.series_pass;
	const [giveUntil, setGiveUntil] = useState(() => {
		const d = new Date();
		d.setMonth(d.getMonth() + 1);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	});
	const [passBusy, setPassBusy] = useState<string | null>(null);
	const givePass = async (student: Student) => {
		setPassBusy(student.id);
		try {
			const membership = await membershipService.give(Number(student.id), giveUntil);
			setPassChanges((c) => ({
				...c,
				[student.id]: { state: 'given', until: membership.current_period_end, provider: 'granted', price_cents: 0 },
			}));
			showToast(`Monthly Pass given to ${student.name} until ${passDate(membership.current_period_end)}`, 'success');
		} catch (err: any) {
			showToast(err?.response?.data?.error || 'Could not give the Pass', 'error');
		} finally {
			setPassBusy(null);
		}
	};
	const removePass = async (student: Student) => {
		setPassBusy(student.id);
		try {
			await membershipService.removeGiven(Number(student.id));
			setPassChanges((c) => ({ ...c, [student.id]: null }));
			showToast(`Pass removed from ${student.name}`, 'success');
		} catch (err: any) {
			showToast(err?.response?.data?.error || 'Could not remove the Pass', 'error');
		} finally {
			setPassBusy(null);
		}
	};

	// Admin: everyone's purchases, classes and bookings, merged by email
	const [people, setPeople] = useState<Person[]>([]);
	useEffect(() => {
		if (!isAdminView) return;
		peopleService.list().then(setPeople).catch(() => {});
	}, [isAdminView]);
	const personByMember = useMemo(
		() => new Map(people.filter((p) => p.member).map((p) => [String(p.member!.id), p])),
		[people]
	);
	const personByEmail = (email: string) => {
		const e = email.trim().toLowerCase();
		return people.find((p) => p.emails.includes(e));
	};

	// Fetch terms of service status for all students
	useEffect(() => {
		const fetchTermsStatus = async () => {
			if (!isAdminView) return;

			const statusPromises = students.map(async (student) => {
				try {
					const status = await termsOfServiceService.getStatus(student.id);
					return { id: student.id, accepted: !status.requiresAcceptance };
				} catch (error) {
					return { id: student.id, accepted: false };
				}
			});

			const results = await Promise.all(statusPromises);
			const statusMap = results.reduce((acc, result) => {
				acc[result.id] = result.accepted;
				return acc;
			}, {} as Record<string, boolean>);

			setTermsStatus(statusMap);
		};

		fetchTermsStatus();
	}, [students, isAdminView]);

	// Handle account reactivation
	const handleReactivateAccount = async (student: Student) => {
		if (!student.id) return;

		setReactivatingUsers((prev) => new Set(prev).add(student.id));
		try {
			await userService.reactivateAccount(student.id);
			showToast(
				`Account for ${student.name} has been reactivated successfully`,
				'success'
			);

			// Update the student's status locally
			student.is_active = true;
		} catch (error: any) {
			showToast(
				error.response?.data?.error || 'Failed to reactivate account',
				'error'
			);
		} finally {
			setReactivatingUsers((prev) => {
				const newSet = new Set(prev);
				newSet.delete(student.id);
				return newSet;
			});
		}
	};

	// Handle copying all user emails
	const copyAllEmails = async (studentsList: Student[]) => {
		try {
			// Filter out students without emails and format for Gmail
			const emails = studentsList
				.filter((student) => student.email && student.email.trim() !== '')
				.map((student) => student.email.trim())
				.join(', ');

			if (emails.length === 0) {
				showToast('No email addresses found to copy', 'warning');
				return;
			}

			await navigator.clipboard.writeText(emails);
			setCopySuccess(true);
			showToast(
				`Copied ${studentsList.length} email addresses to clipboard`,
				'success'
			);

			// Reset copy success after 2 seconds
			setTimeout(() => setCopySuccess(false), 2000);
		} catch (error) {
			showToast('Failed to copy email addresses', 'error');
		}
	};

	// Handle copying emails of users not enrolled in any courses
	const copyNotEnrolledEmails = async (studentsList: Student[]) => {
		try {
			const notEnrolledStudents = studentsList.filter((student) => 
				student.role !== 'admin' && isNotEnrolled(student)
			);
			
			const emails = notEnrolledStudents
				.filter((student) => student.email && student.email.trim() !== '')
				.map((student) => student.email.trim())
				.join(', ');

			if (emails.length === 0) {
				showToast('No not-enrolled users found to copy', 'warning');
				return;
			}

			await navigator.clipboard.writeText(emails);
			setCopyNotEnrolledSuccess(true);
			showToast(
				`Copied ${notEnrolledStudents.length} not-enrolled email addresses to clipboard`,
				'success'
			);

			// Reset copy success after 2 seconds
			setTimeout(() => setCopyNotEnrolledSuccess(false), 2000);
		} catch (error) {
			showToast('Failed to copy not-enrolled email addresses', 'error');
		}
	};

	// Handle copying emails of users who haven't accepted terms of service
	const copyNoTOSEmails = async (studentsList: Student[]) => {
		try {
			const noTOSStudents = studentsList.filter((student) => 
				student.role !== 'admin' && !termsStatus[student.id]
			);
			
			const emails = noTOSStudents
				.filter((student) => student.email && student.email.trim() !== '')
				.map((student) => student.email.trim())
				.join(', ');

			if (emails.length === 0) {
				showToast('No users without TOS acceptance found to copy', 'warning');
				return;
			}

			await navigator.clipboard.writeText(emails);
			setCopyNoTOSSuccess(true);
			showToast(
				`Copied ${noTOSStudents.length} no-TOS email addresses to clipboard`,
				'success'
			);

			// Reset copy success after 2 seconds
			setTimeout(() => setCopyNoTOSSuccess(false), 2000);
		} catch (error) {
			showToast('Failed to copy no-TOS email addresses', 'error');
		}
	};

	// Copy the emails of newsletter sign-ups who are still subscribed
	const copyNewsletterEmails = async () => {
		const active = newsletterSubscribers.filter((s) => !s.unsubscribed_at);
		if (active.length === 0) {
			showToast('No active newsletter subscribers to copy', 'warning');
			return;
		}
		try {
			await navigator.clipboard.writeText(active.map((s) => s.email).join(', '));
			setCopyNewsletterSuccess(true);
			showToast(`Copied ${active.length} subscriber email addresses to clipboard`, 'success');
			setTimeout(() => setCopyNewsletterSuccess(false), 2000);
		} catch (error) {
			showToast('Failed to copy email addresses', 'error');
		}
	};

	// Helper function to check if user is early adopter (signed up before August 1st)
	const isEarlyAdopter = (student: Student): boolean => {
		const signupDate = student.created_at || student.signup_date;
		if (!signupDate) return false;
		
		const userSignupDate = new Date(signupDate);
		const earlyAdopterCutoff = new Date('2025-08-01'); // August 1st, 2025
		return userSignupDate < earlyAdopterCutoff;
	};

	// Helper function to check if user is not enrolled in any courses
	const isNotEnrolled = (student: Student): boolean => {
		// Check if enrolledCoursesDetails exists and has courses
		const enrolledCourses = student.enrolledCoursesDetails;
		return !enrolledCourses || enrolledCourses.length === 0;
	};

	// Helper function to get signup date for sorting and display
	const getSignupDate = (student: Student): Date => {
		const signupDate = student.created_at || student.signup_date;
		return signupDate ? new Date(signupDate) : new Date(0); // Default to epoch if no date
	};

	// Sort students by signup date (most recent first) and separate by role
	const instructors = students
		.filter((student) => student.role === 'admin')
		.sort((a, b) => getSignupDate(b).getTime() - getSignupDate(a).getTime());
	
	const regularStudents = students
		.filter((student) => student.role !== 'admin')
		.sort((a, b) => getSignupDate(b).getTime() - getSignupDate(a).getTime());
	const passHolders = regularStudents.filter((student) => passOf(student));

	const container = {
		hidden: { opacity: 0 },
		show: {
			opacity: 1,
			transition: {
				staggerChildren: 0.1,
			},
		},
	};

	const item = {
		hidden: { opacity: 0, y: 20 },
		show: { opacity: 1, y: 0 },
	};

	const renderStudentInfo = (student: Student) => {
		if (
			isAdminView ||
			student.privacy.profile === 'public' ||
			student.role === 'admin'
		) {
			return (
				<motion.div
					initial={{ opacity: 0, x: -10 }}
					animate={{ opacity: 1, x: 0 }}
					transition={{ duration: 0.3 }}
				>
					<h3 className='font-medium'>{student.name}</h3>
					{student.email && (
						<p className='text-sm text-gray-500'>{student.email}</p>
					)}
				</motion.div>
			);
		}
		return (
			<motion.div
				className='flex items-center gap-2'
				initial={{ opacity: 0, x: -10 }}
				animate={{ opacity: 1, x: 0 }}
			>
				<Lock className='w-4 h-4 text-gray-400' />
				<span className='text-gray-500'>Private Profile</span>
			</motion.div>
		);
	};

	const renderProgress = (student: Student) => {
		// Don't show progress bars for student view
		if (!isAdminView) return null;

		if (student.role === 'admin') return null;

		return (
			<div className='space-y-4 min-w-[300px]'>
				{student.enrolledCoursesDetails?.map((course, index) => (
					<motion.div
						key={course.courseId}
						initial={{ opacity: 0, x: 20 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ delay: index * 0.1 }}
						className='w-full'
					>
						<div className='flex items-center justify-between mb-1'>
							<span className='text-sm font-medium'>
								{course.courseName}
								{course.isSeries && <SeriesTag />}
							</span>
							<span className='text-sm text-gray-500'>{course.progress}%</span>
						</div>
						<motion.div
							className='w-full h-2 bg-gray-100 rounded-full overflow-hidden'
							initial={{ opacity: 0, scaleX: 0 }}
							animate={{ opacity: 1, scaleX: 1 }}
							transition={{ duration: 0.5 }}
						>
							<motion.div
								className='h-full bg-secondary-500 rounded-full origin-left'
								initial={{ scaleX: 0 }}
								animate={{ scaleX: course.progress / 100 }}
								transition={{ duration: 0.8, delay: 0.2 }}
							/>
						</motion.div>
					</motion.div>
				))}
			</div>
		);
	};

	// Members reach the instructor through Messages' "Contact Jing Wu Pai",
	// not a new chat, so there's no chat button on an admin for them
	const canStartChat = (student: Student) => {
		if (isAdminView) return true;
		if (student.role === 'admin') return false;
		return student.privacy.profile === 'public';
	};


	const sourceLabel = (source: string | null) =>
		source === 'home' ? 'Homepage' : source === 'footer' ? 'Footer' : source || 'Website';

	// A newsletter sign-up without an account: email only, in brand colours
	const renderNewsletterRow = (subscriber: NewsletterSubscriber, index: number) => (
		<motion.div
			key={`newsletter-${subscriber.id}`}
			variants={item}
			className='m-2 p-4 rounded-lg !border-2 !border-secondary-500'
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -20 }}
			transition={{ delay: Math.min(index, 10) * 0.05 }}
		>
			<div className={`flex items-center gap-4 ${subscriber.unsubscribed_at ? 'opacity-70' : ''}`}>
				<div className='w-10 h-10 rounded-full bg-secondary-100 flex items-center justify-center shrink-0'>
					<Mail className='w-5 h-5 text-secondary-600' />
				</div>
				<div className='min-w-0'>
					<h3 className='font-medium text-primary-800 break-all'>{subscriber.email}</h3>
					<p className='text-sm text-primary-600'>
						Newsletter · {sourceLabel(subscriber.source)} · signed up{' '}
						{new Date(subscriber.created_at).toLocaleDateString()}
					</p>
				</div>
				<div className='flex flex-wrap items-center gap-2 ml-auto'>
					{/* What they bought (newsletter sign-ups matching a member are already left out of this list) */}
					{(() => {
						const person = personByEmail(subscriber.email);
						if (!person) return null;
						const bought = person.ebooks.filter((e) => e.how !== 'gift');
						return (
							<>
								{bought.length > 0 && (
									<span
										className='flex items-center gap-1 px-2 py-1 bg-green-50 text-green-800 rounded-full text-xs font-medium'
										title={bought.map((e) => `${e.title || `#${e.resource_id}`} (${shortDate(e.at)})`).join('\n')}
									>
										<span>
											{bought.length === 1 ? `Bought: ${bought[0].title || 'an ebook'}` : `Bought ${bought.length} ebooks`}
										</span>
									</span>
								)}
							</>
						);
					})()}
					{subscriber.gift_claimed_at ? (
						<span
							className='flex items-center gap-1 px-2 py-1 bg-secondary-100 text-primary-800 rounded-full text-xs font-medium'
							title={`Claimed ${new Date(subscriber.gift_claimed_at).toLocaleDateString()}`}
						>
							<Gift className='w-3 h-3' />
							<span>Free ebook: {subscriber.gift_title || 'claimed'}</span>
						</span>
					) : subscriber.gift_sent_at ? (
						<span className='flex items-center gap-1 px-2 py-1 bg-secondary-50 text-primary-700 rounded-full text-xs font-medium'>
							<Gift className='w-3 h-3' />
							<span>Gift code sent</span>
						</span>
					) : null}
					{subscriber.unsubscribed_at && (
						<span
							className='flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded-full text-xs font-medium'
							title={`Unsubscribed on ${new Date(subscriber.unsubscribed_at).toLocaleDateString()}`}
						>
							<MailMinus className='w-3 h-3' />
							<span>Unsubscribed</span>
						</span>
					)}
				</div>
			</div>
		</motion.div>
	);

	const renderStudentRow = (student: Student, index: number) => (
		<motion.div
			key={student.id}
			variants={item}
			className='p-4 cursor-pointer'
			initial={{ opacity: 0, y: 20 }}
			animate={{
				opacity: 1,
				y: 0,
				height: expandedStudent === student.id ? 'auto' : 'auto',
			}}
			exit={{ opacity: 0, y: -20 }}
			transition={{ delay: index * 0.1 }}
			whileHover={{
				scale: 1.02,
				backgroundColor: 'rgba(0, 0, 0, 0.02)',
				transition: { duration: 0.2 },
			}}
		>
			<div
				className={`flex items-center gap-6 ${
					student.is_active === false ? 'opacity-60' : ''
				}`}
			>
				<div className='flex items-center gap-4 min-w-[250px]'>
					<div className='relative'>
						<motion.div
							whileHover={{ scale: 1.1 }}
							whileTap={{ scale: 0.95 }}
							transition={{
								type: 'spring',
								stiffness: 400,
								damping: 17,
							}}
						>
							{isAdminView ||
							student.privacy.profile === 'public' ||
							student.role === 'admin' ? (
								<>
									{student.avatar ? (
										<motion.img
											src={student.avatar}
											alt={student.name}
											className='w-10 h-10 rounded-full object-cover'
											whileHover={{ rotate: 5 }}
											onError={(e) => {
												e.currentTarget.style.display = 'none';
												const fallback = e.currentTarget.nextElementSibling as HTMLElement;
												if (fallback) fallback.style.display = 'flex';
											}}
										/>
									) : null}
									{/* Fallback with icon for when avatar fails to load or doesn't exist */}
									<motion.div
										className='w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center'
										style={{ display: student.avatar ? 'none' : 'flex' }}
										whileHover={{ rotate: 5 }}
									>
										<User className='w-6 h-6 text-gray-600' />
									</motion.div>
								</>
							) : (
								<motion.div
									className='w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center'
									whileHover={{ rotate: 5 }}
								>
									<Users className='w-6 h-6 text-gray-400' />
								</motion.div>
							)}
							{student.deletion_requested && (
								<div className='absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center'>
									<X className='w-2.5 h-2.5 text-white' />
								</div>
							)}
							{!student.deletion_requested &&
								student.is_active === false && (
									<div className='absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center'>
										<UserX className='w-2.5 h-2.5 text-white' />
									</div>
								)}
						</motion.div>
					</div>
					<div className="flex items-center gap-2">
						{renderStudentInfo(student)}
						{/* Early Adopter Icon - Only visible to admins and not for admin users themselves */}
						{isAdminView && isEarlyAdopter(student) && student.role !== 'admin' && (
							<motion.div
								className="flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-medium"
								title="Early Adopter - Joined before August 1st"
								whileHover={{ scale: 1.05 }}
							>
								<Star className="w-3 h-3 fill-current" />
								<span>Early Adopter</span>
							</motion.div>
						)}
						{/* Not Enrolled Icon - Only visible to admins and not for admin users themselves */}
						{isAdminView && isNotEnrolled(student) && student.role !== 'admin' && (
							<motion.div
								className="flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium"
								title="Not Enrolled - No course enrollments"
								whileHover={{ scale: 1.05 }}
							>
								<UserX className="w-3 h-3" />
								<span>Not Enrolled</span>
							</motion.div>
						)}
						{/* Series Pass - Only visible to admins */}
						{isAdminView && passOf(student) && (
							<motion.div
								className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
									passOf(student)!.state === 'payment_failing'
										? 'bg-amber-100 text-amber-800'
										: passOf(student)!.state === 'ending'
											? 'bg-gray-100 text-gray-700'
											: 'bg-primary-100 text-primary-800'
								}`}
								title={seriesPassTitle(passOf(student)!)}
								whileHover={{ scale: 1.05 }}
							>
								<Crown className="w-3 h-3" />
								<span>
									{passOf(student)!.state === 'payment_failing'
										? 'Series Pass · payment failing'
										: passOf(student)!.state === 'ending'
											? 'Series Pass · ending'
											: passOf(student)!.state === 'given'
												? 'Series Pass · given'
												: 'Series Pass'}
								</span>
							</motion.div>
						)}
						{/* Unlocked a playlist - Only visible to admins */}
						{isAdminView && student.unlocked_playlists && student.unlocked_playlists.length > 0 && (
							<motion.div
								className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium"
								title={`Unlocked: ${student.unlocked_playlists
									.map((p) => `${p.title} (${new Date(p.unlocked_at).toLocaleDateString()})`)
									.join(', ')}`}
								whileHover={{ scale: 1.05 }}
							>
								<Unlock className="w-3 h-3" />
								<span>
									{student.unlocked_playlists.length === 1
										? `Unlocked: ${student.unlocked_playlists[0].title}`
										: `Unlocked ${student.unlocked_playlists.length} playlists`}
								</span>
							</motion.div>
						)}
						{/* What they want to learn - Only visible to admins */}
						{isAdminView && student.learning_interest && (
							<motion.div
								className="flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium"
								title='Their answer to "What would you like to learn?"'
								whileHover={{ scale: 1.05 }}
							>
								<span>
									Wants:{' '}
									{LEARNING_INTEREST_OPTIONS.find((o) => o.value === student.learning_interest)?.label ??
										student.learning_interest}
								</span>
							</motion.div>
						)}
						{/* Unsubscribed from news emails - Only visible to admins */}
						{isAdminView && student.newsletter_unsubscribed_at && (
							<motion.div
								className="flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded-full text-xs font-medium"
								title={`Unsubscribed from news emails on ${new Date(student.newsletter_unsubscribed_at).toLocaleDateString()}`}
								whileHover={{ scale: 1.05 }}
							>
								<MailMinus className="w-3 h-3" />
								<span>Unsubscribed</span>
							</motion.div>
						)}
					</div>
				</div>

				<div className='flex items-center justify-between flex-1 gap-4'>
					{renderProgress(student)}
					<div className='flex items-center gap-2 ml-auto'>
						{isAdminView && (
							<>
								<motion.button
									onClick={(e) => {
										e.stopPropagation();
										onEditUser?.(student, handleReactivateAccount);
									}}
									className='p-2 text-gray-500 hover:text-secondary-500 transition-colors'
									whileHover={{ scale: 1.1 }}
									whileTap={{ scale: 0.95 }}
									title='Edit User'
								>
									<Edit className='w-4 h-4' />
								</motion.button>
								<motion.button
									onClick={(e) => {
										e.stopPropagation();
										if (student.deletion_requested) {
											// If deletion is requested, admin can confirm delete
											onDeleteUser?.(student);
										} else {
											// Normal users request deletion
											onDeleteRequest?.(student);
										}
									}}
									className={`p-2 transition-colors ${
										student.deletion_requested
											? 'text-red-500 hover:text-red-700'
											: 'text-gray-500 hover:text-red-500'
									}`}
									whileHover={{ scale: 1.1 }}
									whileTap={{ scale: 0.95 }}
									title={
										student.deletion_requested
											? 'Confirm Delete or Cancel Request'
											: 'Request Delete'
									}
								>
									<Trash2 className='w-4 h-4' />
								</motion.button>
							</>
						)}
						{student.id !== currentUserId && canStartChat(student) && (
							<motion.button
								onClick={(e) => {
									e.stopPropagation();
									setSelectedStudent(student);
								}}
								className='p-2 text-gray-500 hover:text-primary-500 transition-colors'
								whileHover={{ scale: 1.1 }}
								whileTap={{ scale: 0.95 }}
								title='Send Message'
							>
								<MessageSquare className='w-5 h-5' />
							</motion.button>
						)}
						{/* Only show expand/collapse button if not admin in student view */}
						{!(student.role === 'admin' && !isAdminView) && (
							<motion.button
								onClick={(e) => {
									e.stopPropagation();
									setExpandedStudent(
										expandedStudent === student.id ? null : student.id
									);
								}}
								className='p-2 text-gray-500 hover:text-gray-700 transition-colors'
								whileHover={{ scale: 1.1 }}
								whileTap={{ scale: 0.95 }}
								title={
									expandedStudent === student.id
										? 'Hide details'
										: 'Show details'
								}
							>
								{expandedStudent === student.id ? (
									<ChevronUp className='w-4 h-4' />
								) : (
									<ChevronDown className='w-4 h-4' />
								)}
							</motion.button>
						)}
					</div>
				</div>
			</div>

			{/* Expanded Profile Details */}
			<AnimatePresence>
				{expandedStudent === student.id &&
					(isAdminView || student.privacy.profile === 'public') &&
					!(student.role === 'admin' && !isAdminView) && (
						<motion.div
							initial={{ opacity: 0, height: 0 }}
							animate={{ opacity: 1, height: 'auto' }}
							exit={{ opacity: 0, height: 0 }}
							transition={{ duration: 0.3 }}
							className='mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200'
						>
							<div className='space-y-4'>
								{isAdminView ? (
									<>
									<div className='grid grid-cols-2 gap-4'>
										<div>
											<h4 className='font-medium text-gray-900 mb-2'>
												Profile Information
											</h4>
											<div className='space-y-2 text-sm'>
												{student.username && (
													<div className='flex justify-between'>
														<span className='text-gray-600'>
															Username:
														</span>
														<span className='font-medium'>
															{student.username}
														</span>
													</div>
												)}
												{/* Signup Date */}
												{(student.created_at || student.signup_date) && (
													<div className='flex justify-between'>
														<span className='text-gray-600'>
															Signup Date:
														</span>
														<span className='font-medium'>
															{getSignupDate(student).toLocaleDateString()}
														</span>
													</div>
												)}
												{student.city && (
													<div className='flex justify-between'>
														<span className='text-gray-600'>City:</span>
														<span className='font-medium'>
															{student.city}
														</span>
													</div>
												)}
												{student.country && (
													<div className='flex justify-between'>
														<span className='text-gray-600'>
															Country:
														</span>
														<span className='font-medium'>
															{student.country}
														</span>
													</div>
												)}
												{(student.martialArt ||
													student.martial_art) && (
													<div className='flex justify-between'>
														<span className='text-gray-600'>
															Martial Art:
														</span>
														<span className='font-medium'>
															{student.martialArt ||
																student.martial_art}
														</span>
													</div>
												)}
												{student.experience !== undefined && (
													<div className='flex justify-between'>
														<span className='text-gray-600'>
															Experience:
														</span>
														<span className='font-medium'>
															{student.experience} years
														</span>
													</div>
												)}
												{student.current_courses &&
													student.current_courses.length > 0 && (
														<div className='flex justify-between'>
															<span className='text-gray-600'>
																Current Courses:
															</span>
															<span className='font-medium'>
																{student.current_courses.length}
															</span>
														</div>
													)}
											</div>
										</div>

										<div>
											<h4 className='font-medium text-gray-900 mb-2'>
												Privacy Settings
											</h4>
											<div className='space-y-2 text-sm'>
												<div className='flex justify-between'>
													<span className='text-gray-600'>
														Profile:
													</span>
													<span
														className={`px-2 py-1 rounded text-xs font-medium ${
															student.privacy.profile === 'public'
																? 'bg-green-100 text-green-800'
																: 'bg-red-100 text-red-800'
														}`}
													>
														{student.privacy.profile}
													</span>
												</div>
												<div className='flex justify-between'>
													<span className='text-gray-600'>
														Progress:
													</span>
													<span
														className={`px-2 py-1 rounded text-xs font-medium ${
															student.privacy.progress === 'public'
																? 'bg-green-100 text-green-800'
																: 'bg-red-100 text-red-800'
														}`}
													>
														{student.privacy.progress}
													</span>
												</div>
												<div className='flex justify-between'>
													<span className='text-gray-600'>
														Courses:
													</span>
													<span
														className={`px-2 py-1 rounded text-xs font-medium ${
															student.privacy.courses === 'public'
																? 'bg-green-100 text-green-800'
																: 'bg-red-100 text-red-800'
														}`}
													>
														{student.privacy.courses}
													</span>
												</div>
												<div className='flex justify-between'>
													<span className='text-gray-600'>
														Terms Accepted:
													</span>
													<span
														className={`flex items-center justify-center w-6 h-6 rounded-full ${
															termsStatus[student.id]
																? 'bg-green-100 text-green-600'
																: 'bg-red-100 text-red-600'
														}`}
													>
														{termsStatus[student.id] ? (
															<Check className='w-4 h-4' />
														) : (
															<X className='w-4 h-4' />
														)}
													</span>
												</div>
												<div className='flex justify-between'>
													<span className='text-gray-600'>
														Account Status:
													</span>
													<span
														className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
															student.deletion_requested
																? 'bg-red-100 text-red-800'
																: student.is_active !== false
																? 'bg-green-100 text-green-800'
																: 'bg-yellow-100 text-yellow-800'
														}`}
													>
														{student.deletion_requested ? (
															<>
																<X className='w-3 h-3' />
																Deletion Requested
															</>
														) : student.is_active !== false ? (
															<>
																<Check className='w-3 h-3' />
																Active
															</>
														) : (
															<>
																<UserX className='w-3 h-3' />
																Deactivated
															</>
														)}
													</span>
												</div>
											</div>
										</div>
									</div>
									<PersonActivity person={personByMember.get(String(student.id))} />
									{student.role !== 'admin' && (
										<div>
											<h4 className='font-medium text-gray-900 mb-2'>Series Pass</h4>
											{passOf(student)?.state === 'given' ? (
												<div className='flex flex-wrap items-center gap-3 text-sm'>
													<span className='text-gray-700'>Given by you, until {passDate(passOf(student)!.until)}</span>
													<button
														type='button'
														onClick={() => removePass(student)}
														disabled={passBusy === student.id}
														className='px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-60'
													>
														Remove
													</button>
												</div>
											) : passOf(student) ? (
												<p className='m-0 text-sm text-gray-700'>{seriesPassTitle(passOf(student)!)}</p>
											) : (
												<div className='flex flex-wrap items-center gap-2 text-sm'>
													<label htmlFor={`give-until-${student.id}`} className='text-gray-600'>
														Until
													</label>
													<input
														id={`give-until-${student.id}`}
														type='date'
														value={giveUntil}
														onChange={(e) => setGiveUntil(e.target.value)}
														className='px-2 py-1 border border-gray-300 rounded-lg'
													/>
													<button
														type='button'
														onClick={() => givePass(student)}
														disabled={passBusy === student.id || !giveUntil}
														className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-60'
													>
														<Crown className='w-4 h-4' />
														Give Monthly Pass
													</button>
												</div>
											)}
										</div>
									)}
									</>
								) : (
									<div className='text-center'>
										<h4 className='font-medium text-gray-900 mb-2'>
											Profile Information
										</h4>
										<div className='space-y-2 text-sm'>
											{student.country && (
												<div className='flex justify-center'>
													<span className='text-gray-600'>
														Country:&nbsp;
													</span>
													<span className='font-medium'>
														{student.country}
													</span>
												</div>
											)}
											{(student.martialArt || student.martial_art) && (
												<div className='flex justify-center'>
													<span className='text-gray-600'>
														Martial Art:&nbsp;
													</span>
													<span className='font-medium'>
														{student.martialArt || student.martial_art}
													</span>
												</div>
											)}
											{student.experience !== undefined && (
												<div className='flex justify-center'>
													<span className='text-gray-600'>
														Experience:&nbsp;
													</span>
													<span className='font-medium'>
														{student.experience} years
													</span>
												</div>
											)}
										</div>
									</div>
								)}

								{/* Course Progress Section */}
								{student.enrolledCoursesDetails &&
									student.enrolledCoursesDetails.length > 0 && (
										<div>
											<h4 className='font-medium text-gray-900 mb-2'>
												Course Progress
											</h4>
											<div className='space-y-3'>
												{student.enrolledCoursesDetails.map(
													(course, index) => (
														<div
															key={index}
															className='bg-white p-3 rounded border'
														>
															<div className='flex items-center justify-between mb-2'>
																<span className='text-sm font-medium text-gray-900'>
																	{course.courseName}
																	{course.isSeries && <SeriesTag />}
																</span>
																<span className='text-sm text-gray-600'>
																	{course.progress}%
																</span>
															</div>
															<div className='w-full bg-gray-200 rounded-full h-2'>
																<div
																	className='bg-secondary-500 h-2 rounded-full transition-all duration-300'
																	style={{
																		width: `${course.progress}%`,
																	}}
																></div>
															</div>
															<div className='text-xs text-gray-500 mt-1'>
																Started: {formatDay(course.startDate)}
															</div>
														</div>
													)
												)}
											</div>
										</div>
									)}

								{/* Unlocked playlists, and who each came through - admins only */}
								{isAdminView && student.unlocked_playlists && student.unlocked_playlists.length > 0 && (
									<div>
										<h4 className='font-medium text-gray-900 mb-2'>Playlists</h4>
										<div className='space-y-3'>
											{student.unlocked_playlists.map((playlist) => (
												<div key={playlist.id} className='bg-white p-3 rounded border'>
													<div className='flex items-center gap-2 text-sm font-medium text-gray-900'>
														<Unlock className='w-4 h-4 text-green-700' />
														{playlist.title}
													</div>
													<div className='text-xs text-gray-600 mt-1'>
														{playlist.invited_by
															? `Invited by ${playlist.invited_by.name}`
															: playlist.invited && playlist.invited.length > 0
															? `Invited ${playlist.invited.map((f) => f.name).join(', ')}`
															: 'Unlocked'}
													</div>
													<div className='text-xs text-gray-500 mt-0.5'>
														Unlocked: {new Date(playlist.unlocked_at).toLocaleDateString()}
													</div>
												</div>
											))}
										</div>
									</div>
								)}
							</div>
						</motion.div>
					)}
			</AnimatePresence>
		</motion.div>
	);

	type ListEntry =
		| { kind: 'student'; student: Student; date: number }
		| { kind: 'newsletter'; subscriber: NewsletterSubscriber; date: number };

	// Students and newsletter sign-ups in one list, newest first
	const renderStudentList = (
		students: Student[],
		title: string,
		subscribers: NewsletterSubscriber[] = []
	) => {
		const entries: ListEntry[] = [
			...students.map((student) => ({
				kind: 'student' as const,
				student,
				date: getSignupDate(student).getTime(),
			})),
			...subscribers.map((subscriber) => ({
				kind: 'newsletter' as const,
				subscriber,
				date: new Date(subscriber.created_at).getTime(),
			})),
		].sort((a, b) => b.date - a.date);
		return (
		<motion.div
			className='bg-white rounded-lg border border-gray-200 overflow-hidden mb-6'
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.5 }}
		>
			<motion.div
				className='p-4 border-b border-gray-200'
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.2 }}
			>
				<div className='flex items-center justify-between'>
					<h2 className='text-lg font-semibold'>{title}</h2>
					<div className='flex items-center gap-4'>
						{/* Copy buttons for All Students in admin view */}
						{isAdminView && title === 'All Students' && (
							<>
								<motion.button
									onClick={() => copyAllEmails(students)}
									className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
										copySuccess
											? 'bg-green-100 text-green-700'
											: 'bg-primary-700 text-white hover:bg-secondary-500'
									}`}
									whileHover={{ scale: 1.05 }}
									whileTap={{ scale: 0.95 }}
									title='Copy all email addresses for Gmail'
								>
									{copySuccess ? (
										<>
											<Check className='w-4 h-4' />
											<span>Copied!</span>
										</>
									) : (
										<>
											<Copy className='w-4 h-4' />
											<span>Copy Emails</span>
										</>
									)}
								</motion.button>
								
								<motion.button
									onClick={() => copyNotEnrolledEmails(students)}
									className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
										copyNotEnrolledSuccess
											? 'bg-green-100 text-green-700'
											: 'bg-primary-700 text-white hover:bg-secondary-500'
									}`}
									whileHover={{ scale: 1.05 }}
									whileTap={{ scale: 0.95 }}
									title='Copy email addresses of users not enrolled in any courses'
								>
									{copyNotEnrolledSuccess ? (
										<>
											<Check className='w-4 h-4' />
											<span>Copied!</span>
										</>
									) : (
										<>
											<Copy className='w-4 h-4' />
											<span>Copy Not Enrolled</span>
										</>
									)}
								</motion.button>
								
								<motion.button
									onClick={() => copyNoTOSEmails(students)}
									className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
										copyNoTOSSuccess
											? 'bg-green-100 text-green-700'
											: 'bg-primary-700 text-white hover:bg-secondary-500'
									}`}
									whileHover={{ scale: 1.05 }}
									whileTap={{ scale: 0.95 }}
									title='Copy email addresses of users who have not accepted terms of service'
								>
									{copyNoTOSSuccess ? (
										<>
											<Check className='w-4 h-4' />
											<span>Copied!</span>
										</>
									) : (
										<>
											<Copy className='w-4 h-4' />
											<span>Copy No TOS</span>
										</>
									)}
								</motion.button>
							</>
						)}
						{isAdminView && title === 'Newsletter Subscribers' && (
							<motion.button
								onClick={copyNewsletterEmails}
								className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
									copyNewsletterSuccess
										? 'bg-green-100 text-green-700'
										: 'bg-primary-700 text-white hover:bg-secondary-500'
								}`}
								whileHover={{ scale: 1.05 }}
								whileTap={{ scale: 0.95 }}
								title='Copy the email addresses of subscribers who have not unsubscribed'
							>
								{copyNewsletterSuccess ? (
									<>
										<Check className='w-4 h-4' />
										<span>Copied!</span>
									</>
								) : (
									<>
										<Copy className='w-4 h-4' />
										<span>Copy Emails</span>
									</>
								)}
							</motion.button>
						)}
						<div className='flex items-center gap-2 text-sm text-gray-500'>
							<Users className='w-4 h-4' />
							<span>{entries.length}</span>
						</div>
					</div>
				</div>
			</motion.div>

			<motion.div
				className='divide-y divide-gray-200'
				variants={container}
				initial='hidden'
				animate='show'
			>
				<AnimatePresence>
					{entries.map((entry, index) =>
						entry.kind === 'student'
							? renderStudentRow(entry.student, index)
							: renderNewsletterRow(entry.subscriber, index)
					)}
				</AnimatePresence>
			</motion.div>
		</motion.div>
		);
	};

	return (
		<>
			{isAdminView && (
				<div className='flex flex-wrap items-center gap-2 mb-4' role='group' aria-label='Show'>
					{(
						[
							['all', 'All', regularStudents.length + newsletterSubscribers.length],
							['students', 'Students', regularStudents.length],
							['series_pass', 'Series Pass', passHolders.length],
							['newsletter', 'Newsletter', newsletterSubscribers.length],
						] as const
					).map(([value, label, count]) => (
						<button
							key={value}
							type='button'
							aria-pressed={audienceFilter === value}
							onClick={() => setAudienceFilter(value)}
							className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
								audienceFilter === value
									? value === 'newsletter'
										? 'bg-secondary-500 border-secondary-500 text-white'
										: 'bg-primary-700 border-primary-700 text-white'
									: 'bg-white border-gray-300 text-gray-700 hover:border-secondary-500'
							}`}
						>
							{label} <span className='opacity-75'>({count})</span>
						</button>
					))}
				</div>
			)}
			{(audienceFilter === 'all' || audienceFilter === 'students') &&
				instructors.length > 0 &&
				renderStudentList(instructors, 'Instructors')}
			{audienceFilter === 'all' &&
				regularStudents.length + newsletterSubscribers.length > 0 &&
				renderStudentList(
					regularStudents,
					isAdminView ? 'All Students' : 'Course Students',
					newsletterSubscribers
				)}
			{audienceFilter === 'students' &&
				regularStudents.length > 0 &&
				renderStudentList(regularStudents, 'All Students')}
			{audienceFilter === 'series_pass' &&
				(passHolders.length > 0 ? (
					renderStudentList(passHolders, 'Series Pass')
				) : (
					<p className='py-10 text-center text-gray-500'>No one has a Series Pass yet.</p>
				))}
			{audienceFilter === 'newsletter' &&
				renderStudentList([], 'Newsletter Subscribers', newsletterSubscribers)}

			{selectedStudent && (
				<ChatWindow
					recipient={selectedStudent}
					currentUserId={currentUserId}
					onClose={() => setSelectedStudent(null)}
				/>
			)}
		</>
	);
};

export default StudentList;
