import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useMessages } from '../contexts/MessageContext';
import { useAuth } from '../contexts/AuthContext';
import { FormattedMessage } from '../utils/messageFormatting';
import {
	Search,
	Send,
	ArrowLeft,
	User,
	Trash2,
	ChevronUp,
	ChevronDown,
	Plus,
	X,
	Reply,
} from 'lucide-react';
import { Message, Conversation, type MessageFolder } from '../services/messageService';
import { userService } from '../services/userService';
import courseService from '../services/courseService';
import PassQAButton from '../components/membership/PassQA';
import Alert from '../components/ui/Alert';
import api from '../services/api';
import { usePassQa } from '../components/membership/PassQA';
import { useNavigate, useSearchParams } from 'react-router-dom';
import messageService from '../services/messageService';
import {
	AttachButton,
	AttachmentView,
	ComposerHint,
	composerKeyDown,
	MessageMenu,
	PendingAttachment,
	PendingAttachmentChip,
	uploadAttachment,
} from '../components/messages/MessageParts';
import {
	FeedbackFlagControl,
	FeedbackFlagNotice,
	FeedbackFlagStatus,
	FlagFields,
} from '../components/messages/FeedbackFlagNotice';
import ContactPanel, { loadInstructorStatus, type InstructorStatus } from '../components/messages/ContactPanel';
import MessagingSwitch, { SourceChip } from '../components/messages/MessagingSwitch';

import FeedbackNotice from '../components/feedbackLicense/FeedbackNotice';
import MessageTestimonialBar from '../components/feedbackLicense/MessageTestimonialBar';
import feedbackLicenseService, { type MessageTestimonialStatus } from '../services/feedbackLicenseService';
const MessagesPage = () => {
	const {
		conversations,
		loading,
		getConversation,
		sendMessage,
		markConversationRead,
		deleteConversationForMe,
		deleteConversation,
		refreshConversations,
		getOrCreateConversation,
	} = useMessages();
	const { user } = useAuth();
	// Admin: per message, sent before/after consent and "Publish as testimonial"
	const [testimonialStatus, setTestimonialStatus] = useState<Record<number, MessageTestimonialStatus>>({});
	// Admin: read receipts on your own messages (message id -> read time, or '' if read before times were kept)
	const [seen, setSeen] = useState<Record<number, string>>({});
	const [selectedConversation, setSelectedConversation] =
		useState<Conversation | null>(null);
	const [messages, setMessages] = useState<Message[]>([]);
	const [messageText, setMessageText] = useState('');
	// The message being replied to (shown above the box until sent or cancelled)
	const [replyTo, setReplyTo] = useState<Message | null>(null);
	// Members: their Series Pass Q&A, for notices under messages flagged as feedback requests
	const { status: passQa, setStatus: setPassQa } = usePassQa();
	const navigate = useNavigate();
	// Folders: Messages (direct), Feedback (practice questions, Q&A), Support (?folder=)
	const [searchParams, setSearchParams] = useSearchParams();
	const folderParam = searchParams.get('folder');
	const folder: MessageFolder = folderParam === 'feedback' || folderParam === 'support' ? folderParam : 'direct';
	const openFolder = (f: MessageFolder) => {
		setSearchParams(f === 'direct' ? {} : { folder: f }, { replace: true });
		setSelectedConversation(null);
	};
	// Members: whether direct messaging with Jing Wu Pai is off, and until when
	const [myDirect, setMyDirect] = useState<InstructorStatus['direct'] | null>(null);

	// Members: how they can reach the instructor (Messages is for help; see ContactPanel)
	const [instructor, setInstructor] = useState<InstructorStatus | null>(null);
	const [showContact, setShowContact] = useState(false);
	// The Contact panel opened from the Feedback or Support folder shows only that part
	const [contactOnly, setContactOnly] = useState<'practice' | 'support' | undefined>(undefined);
	const updateMessage = (id: number, fields: Partial<FlagFields>) =>
		setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...fields } : m)));
	const composerRef = React.useRef<HTMLTextAreaElement>(null);
	useEffect(() => setReplyTo(null), [selectedConversation?.id]);
	const senderLabel = (senderId?: number | null, name?: string | null) =>
		senderId === user?.id ? 'You' : name || selectedConversation?.other_user?.name || 'Them';
	const jumpTo = (id?: number | null) => {
		const el = id ? document.getElementById(`msg-${id}`) : null;
		if (!el) return;
		el.scrollIntoView({ behavior: 'smooth', block: 'center' });
		el.classList.add('ring-2', 'ring-secondary-400');
		window.setTimeout(() => el.classList.remove('ring-2', 'ring-secondary-400'), 1500);
	};
	const [loadingMessages, setLoadingMessages] = useState(false);
	const [searchQuery, setSearchQuery] = useState('');
	const [showHideAlert, setShowHideAlert] = useState(false);
	const [showDeleteAlert, setShowDeleteAlert] = useState(false);
	const [showErrorAlert, setShowErrorAlert] = useState(false);
	const [errorMessage, setErrorMessage] = useState('');
	const [showDeleteNavbar, setShowDeleteNavbar] = useState(false);
	const [showUserSearch, setShowUserSearch] = useState(false);
	const [userSearchQuery, setUserSearchQuery] = useState('');
	const [allCommunityUsers, setAllCommunityUsers] = useState<any[]>([]);
	const [searchingUsers, setSearchingUsers] = useState(false);
	const messagesEndRef = React.useRef<HTMLDivElement>(null);
	const PAGE = 50;
	const [hasOlder, setHasOlder] = useState(false);
	const [loadingOlder, setLoadingOlder] = useState(false);
	const [editingId, setEditingId] = useState<number | null>(null);
	const [editText, setEditText] = useState('');
	const [pending, setPending] = useState<PendingAttachment | null>(null);
	const [sending, setSending] = useState(false);

	// Scroll the message list only (scrollIntoView also moved the page, which
	// pushed the conversation header under the top bar on phones)
	const scrollToBottom = () => {
		const box = messagesEndRef.current?.parentElement;
		if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
	};

	// Load community users (same logic as community page)
	const loadCommunityUsers = useCallback(async () => {
		if (!user?.id) return;

		try {
			setSearchingUsers(true);

			// Use the exact same API calls as community page
			const [usersResponse, , enrollmentsResponse] =
				await Promise.all([
					userService.getAllUsers(),
					courseService.getAllCourses(),
					courseService.getAllEnrollments(),
				]);

			const allUsers = usersResponse.users || usersResponse || [];
			const enrollments = enrollmentsResponse;

			let communityUsers: any[] = [];

			if (user.isAdmin) {
				// Admin can message everyone except themselves
				communityUsers = allUsers.filter(
					(u: any) => u.id !== user.id && u.email_notifications !== false
				);
			} else {
				// Students can message:
				// 1. All admin users
				// 2. Fellow students from same courses
				
				const adminUsers = allUsers.filter(
					(u: any) => u.is_admin && u.email_notifications !== false
				);

				// Get current user enrollments
				const currentUserEnrollments = enrollments.filter(
					(enrollment: any) => String(enrollment.user_id) === String(user.id)
				);

				// Get fellow students from same courses
				const fellowStudents: any[] = [];
				currentUserEnrollments.forEach((userEnrollment: any) => {
					const courseEnrollments = enrollments.filter(
						(enrollment: any) =>
							String(enrollment.course_id) === String(userEnrollment.course_id) &&
							String(enrollment.user_id) !== String(user.id)
					);

					courseEnrollments.forEach((enrollment: any) => {
						const student = allUsers.find(
							(u: any) =>
								String(u.id) === String(enrollment.user_id) && 
								!u.is_admin &&
								u.email_notifications !== false
						);
						if (
							student &&
							!fellowStudents.find((s: any) => s.id === student.id)
						) {
							fellowStudents.push(student);
						}
					});
				});

				// Admins aren't listed: members reach the instructor through "Contact Jing Wu Pai"
				void adminUsers;
				communityUsers = fellowStudents;
			}

			setAllCommunityUsers(communityUsers);
		} catch (error) {
			console.error('Failed to load community users:', error);
			setErrorMessage('Failed to load community data');
			setShowErrorAlert(true);
		} finally {
			setSearchingUsers(false);
		}
	}, [user?.id]);

	// Filter users based on search query
	const filteredUsers = useMemo(() => {
		if (!userSearchQuery.trim()) return [];

		const query = userSearchQuery.toLowerCase();
		return allCommunityUsers
			.filter(
				(user: any) =>
					user.name.toLowerCase().includes(query) ||
					user.username?.toLowerCase().includes(query)
			)
			.slice(0, 20);
	}, [allCommunityUsers, userSearchQuery]);

	// Handle starting a new conversation
	const handleStartConversation = async (selectedUser: any) => {
		if (!user?.id) return;

		try {
			const conversationId = await getOrCreateConversation(
				user.id,
				selectedUser.id
			);

			// Find or create the conversation object
			let conversation = conversations.find((c) => c.id === conversationId);
			if (!conversation) {
				// Create a new conversation object
				conversation = {
					id: conversationId,
					user1_id: user.id,
					user2_id: selectedUser.id,
					created_at: new Date().toISOString(),
					updated_at: new Date().toISOString(),
					other_user: {
						id: selectedUser.id,
						name: selectedUser.name,
						avatar: selectedUser.avatar,
					},
					unread_count: 0,
				};
			}

			setSelectedConversation(conversation);
			setShowUserSearch(false);
			setUserSearchQuery('');

			// Refresh conversations to get the latest data
			refreshConversations();
		} catch (error) {
			console.error('Failed to start conversation:', error);
			setErrorMessage('Failed to start conversation');
			setShowErrorAlert(true);
		}
	};

	// Load community users when modal opens
	useEffect(() => {
		if (showUserSearch && allCommunityUsers.length === 0) {
			loadCommunityUsers();
		}
	}, [showUserSearch, allCommunityUsers.length, loadCommunityUsers]);

	const loadMessages = useCallback(
		async (conversationId: number) => {
			try {
				setLoadingMessages(true);
				const conversationMessages = await getConversation(conversationId);
				setMessages(conversationMessages);
				setHasOlder(conversationMessages.length >= PAGE);
			} catch (error) {
				console.error('Failed to load messages:', error);
			} finally {
				setLoadingMessages(false);
			}
		},
		[getConversation]
	);

	// Refresh conversations when component mounts
	useEffect(() => {
		refreshConversations();
	}, []);

	// Load messages when conversation is selected
	useEffect(() => {
		if (selectedConversation) {
			loadMessages(selectedConversation.id).then(() => {
				// Mark conversation as read AFTER messages are loaded to avoid race condition
				markConversationRead(selectedConversation.id);
			});
		}
	}, [selectedConversation, loadMessages]); // Removed markConversationRead from dependencies to prevent infinite loop

	const loadTestimonialStatus = useCallback(async () => {
		if (!user?.isAdmin || !selectedConversation?.id) return;
		try {
			const list = await feedbackLicenseService.messageStatus(Number(selectedConversation.id));
			setTestimonialStatus(Object.fromEntries(list.map((s) => [s.message_id, s])));
		} catch {
			setTestimonialStatus({});
		}
	}, [user?.isAdmin, selectedConversation?.id]);
	useEffect(() => {
		loadTestimonialStatus();
	}, [loadTestimonialStatus, messages.length]);

	// Read receipts: check now and every 20 seconds while a conversation is open (admins only)
	useEffect(() => {
		if (!user?.isAdmin || !selectedConversation?.id) {
			setSeen({});
			return;
		}
		let cancelled = false;
		const check = async () => {
			if (document.visibilityState !== 'visible') return;
			try {
				const { data } = await api.get(`/conversations/${selectedConversation.id}/read-status`);
				if (cancelled) return;
				const next: Record<number, string> = {};
				for (const m of data as { id: number; message_status: string; read_at: string | null }[]) {
					if (m.message_status === 'read') next[m.id] = m.read_at || '';
				}
				setSeen(next);
			} catch {
				/* receipts are a nicety: keep what we have */
			}
		};
		check();
		const timer = window.setInterval(check, 20000);
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, [user?.isAdmin, selectedConversation?.id, messages.length]);

	// Scroll to the bottom when a newer message arrives (not when older ones load above)
	const lastId = messages.length ? messages[messages.length - 1].id : null;

	// Members: what they can send the person in this conversation (and the
	// Contact panel's options). Rechecked as messages come and go.
	const otherId = selectedConversation?.other_user?.id;
	const refreshInstructor = useCallback(() => {
		if (!user || user.isAdmin) return;
		loadInstructorStatus(otherId)
			.then(setInstructor)
			.catch(() => setInstructor(null));
	}, [user, otherId]);
	useEffect(() => {
		refreshInstructor();
	}, [refreshInstructor, lastId]);
	useEffect(() => {
		if (!user || user.isAdmin) return;
		loadInstructorStatus()
			.then((s) => setMyDirect(s.direct ?? null))
			.catch(() => setMyDirect(null));
	}, [user]);
	// The open conversation's folder; members write in Feedback and Support through their forms
	const openFolderOf = selectedConversation?.folder ?? 'direct';
	const memberFolderForm = !user?.isAdmin && openFolderOf !== 'direct';
	// Writing to the instructor: closed unless replying to their message
	// Series Pass members ask practice questions with their Q&A button, so
	// their contact button is plain Support
	const passMember = instructor?.practice === 'qa';
	const contactLabel = passMember ? 'Support' : 'Contact Jing Wu Pai';
	const openContact = () => {
		setContactOnly(undefined);
		return passMember ? navigate('/app/support') : setShowContact(true);
	};
	// Members, in the Feedback or Support folder: that folder's way to write
	const openFolderForm = (f: MessageFolder) => {
		if (f === 'support') return navigate('/app/support');
		setContactOnly('practice');
		setShowContact(true);
	};
	const composerClosed = !user?.isAdmin && !!instructor?.with_instructor && !instructor.direct?.allowed;
	useEffect(() => {
		scrollToBottom();
	}, [lastId]);

	const handleSendMessage = async () => {
		if (sending) return;
		if (pending && !pending.id) return; // still uploading (or failed)
		if (!messageText.trim() && !pending?.id) return;

		if (!selectedConversation?.other_user) {
			setErrorMessage(
				"Please select a conversation first, or visit a user's profile from the Community page to start a new conversation."
			);
			setShowErrorAlert(true);
			return;
		}

		setSending(true);
		try {
			const newMessage = await sendMessage(
				selectedConversation.other_user.id,
				messageText.trim(),
				replyTo?.id,
				pending?.id ? { id: pending.id, kind: pending.kind, name: pending.file.name } : null,
				openFolderOf
			);
			setMessages((prev) => (prev.some((m) => m.id === newMessage.id) ? prev : [...prev, newMessage]));
			setMessageText('');
			setReplyTo(null);
			setPending(null);
		} catch (error: any) {
			console.error('Failed to send message:', error);
			setErrorMessage(error?.response?.data?.error || 'Failed to send message. Please try again.');
			// Not allowed to write to the instructor: show the ways to reach them instead
			if (error?.response?.status === 403) refreshInstructor();
			setShowErrorAlert(true);
		} finally {
			setSending(false);
		}
	};

	// Attach: upload straight to private storage, then it goes with the next send
	const pickAttachment = async (file: File) => {
		const isImage = file.type.startsWith('image/');
		const preview = isImage && !/heic/i.test(file.type) ? URL.createObjectURL(file) : undefined;
		const base: PendingAttachment = { file, kind: isImage ? 'image' : 'file', progress: 0, preview };
		setPending(base);
		try {
			const { id, kind } = await uploadAttachment(file, (progress) =>
				setPending((p) => (p && p.file === file ? { ...p, progress } : p))
			);
			setPending((p) => (p && p.file === file ? { ...p, id, kind, progress: 100 } : p));
		} catch (err: any) {
			setPending((p) => (p && p.file === file ? { ...p, error: err?.message || 'The upload failed.' } : p));
		}
	};

	// Older messages, 50 at a time, keeping your place in the thread
	const loadOlder = async () => {
		if (!selectedConversation || !messages.length || loadingOlder) return;
		const box = messagesEndRef.current?.parentElement;
		const before = box ? box.scrollHeight - box.scrollTop : 0;
		setLoadingOlder(true);
		try {
			const older = await messageService.getConversationMessages(selectedConversation.id, PAGE, 0, {
				beforeId: messages[0].id,
			});
			setMessages((prev) => [...older.filter((o) => !prev.some((m) => m.id === o.id)), ...prev]);
			setHasOlder(older.length >= PAGE);
			requestAnimationFrame(() => {
				if (box) box.scrollTop = box.scrollHeight - before;
			});
		} catch (err) {
			console.error('Failed to load older messages:', err);
		} finally {
			setLoadingOlder(false);
		}
	};

	// New messages in the open conversation: check every 5 seconds while the tab is in view
	useEffect(() => {
		const id = selectedConversation?.id;
		if (!id) return;
		let cancelled = false;
		const check = async () => {
			if (document.visibilityState !== 'visible') return;
			const last = [...messages].reverse().find((m) => typeof m.id === 'number');
			if (!last) return;
			try {
				const fresh = await messageService.getConversationMessages(id, PAGE, 0, { afterId: last.id });
				if (cancelled || !fresh.length) return;
				setMessages((prev) => [...prev, ...fresh.filter((f) => !prev.some((m) => m.id === f.id))]);
				if (fresh.some((m) => m.sender_id !== user?.id)) markConversationRead(id);
			} catch {
				/* try again next time */
			}
		};
		const timer = window.setInterval(check, 5000);
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, [selectedConversation?.id, lastId]);

	const saveEdit = async (id: number) => {
		const text = editText.trim();
		if (!text) return;
		try {
			const updated = await messageService.editMessage(id, text);
			setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...updated } : m)));
			setEditingId(null);
		} catch (error: any) {
			setErrorMessage(error?.response?.data?.error || 'Could not edit the message.');
			setShowErrorAlert(true);
		}
	};

	const deleteForEveryone = async (id: number) => {
		try {
			await messageService.deleteMessage(id);
			setMessages((prev) =>
				prev.map((m) =>
					m.id === id ? { ...m, text: '[Message deleted]', attachment_id: null, attachment_url: null } : m
				)
			);
		} catch {
			setErrorMessage('Could not delete the message.');
			setShowErrorAlert(true);
		}
	};

	const deleteForMe = async (id: number) => {
		try {
			await messageService.deleteMessageForMe(id);
			setMessages((prev) => prev.filter((m) => m.id !== id));
		} catch {
			setErrorMessage('Could not delete the message.');
			setShowErrorAlert(true);
		}
	};

	const confirmHideConversation = async () => {
		if (!selectedConversation) return;

		try {
			await deleteConversationForMe(selectedConversation.id);
			// Force refresh to ensure UI updates immediately
			await refreshConversations();
			setSelectedConversation(null);
			setMessages([]);
			setShowHideAlert(false);
		} catch (error: any) {
			console.error('Failed to hide conversation:', error);
			console.error('Error details:', error.response?.data || error.message);
			setErrorMessage(
				`Failed to hide conversation: ${
					error.response?.data?.error || error.message || 'Unknown error'
				}`
			);
			setShowErrorAlert(true);
			setShowHideAlert(false);
		}
	};

	const confirmDeleteConversation = async () => {
		if (!selectedConversation) return;

		try {
			await deleteConversation(selectedConversation.id);
			// Force refresh to ensure UI updates immediately
			await refreshConversations();
			setSelectedConversation(null);
			setMessages([]);
			setShowDeleteAlert(false);
		} catch (error) {
			console.error('Failed to delete conversation:', error);
			const errorMsg = error instanceof Error ? error.message : 'Unknown error';
			const apiError = (error as any)?.response?.data?.error;
			console.error(
				'Error details:',
				(error as any)?.response?.data || errorMsg
			);
			setErrorMessage(
				`Failed to delete conversation permanently: ${apiError || errorMsg}`
			);
			setShowErrorAlert(true);
			setShowDeleteAlert(false);
		}
	};

	const handleKeyPress = (e: React.KeyboardEvent) => composerKeyDown(e, handleSendMessage);

	const formatTime = (timestamp: string) => {
		const date = new Date(timestamp);
		const now = new Date();
		const diff = now.getTime() - date.getTime();
		const days = Math.floor(diff / (1000 * 60 * 60 * 24));

		const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
		const yesterday = new Date(now);
		yesterday.setDate(now.getDate() - 1);
		if (date.toDateString() === now.toDateString()) return time;
		if (date.toDateString() === yesterday.toDateString()) return `Yesterday ${time}`;
		if (days < 7) return `${date.toLocaleDateString([], { weekday: 'short' })} ${time}`;
		return `${date.toLocaleDateString([], {
			month: 'short',
			day: 'numeric',
			...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
		})}, ${time}`;
	};

	const filteredConversations = conversations.filter(
		(conv) =>
			(conv.folder ?? 'direct') === folder &&
			conv.other_user?.name.toLowerCase().includes(searchQuery.toLowerCase())
	);
	const folderUnread = (f: MessageFolder) =>
		conversations
			.filter((c) => (c.folder ?? 'direct') === f)
			.reduce((n, c) => n + (Number(c.unread_count) || 0), 0);
	const FOLDERS: { key: MessageFolder; label: string }[] = [
		{ key: 'direct', label: 'Messages' },
		{ key: 'feedback', label: 'Feedback' },
		{ key: 'support', label: 'Support' },
	];

	// Full-page spinner only before anything has loaded: swapping the page out
	// later rebuilt the open thread and threw the reader back to the top
	if (loading && conversations.length === 0) {
		return (
			<div className='h-screen flex items-center justify-center'>
				<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600'></div>
			</div>
		);
	}

	return (
		<div className='h-[calc(100vh-4rem)] h-[calc(100dvh-4rem)] flex bg-gray-50 overflow-hidden'>
			{/* Conversations List */}
			<div
				className={`${
					selectedConversation ? 'hidden md:flex' : 'flex'
				} w-full md:w-80 flex-col bg-white border-r border-gray-200`}
			>
				{/* Header */}
				<div className='p-4 border-b border-gray-200'>
					<h1 className='text-xl font-semibold text-gray-900 mb-3'>Messages</h1>

					{/* Folders */}
					<div role='tablist' aria-label='Folders' className='grid grid-cols-3 gap-1 p-1 mb-3 rounded-lg bg-gray-100'>
						{FOLDERS.map((f) => {
							const n = folderUnread(f.key);
							return (
								<button
									key={f.key}
									type='button'
									role='tab'
									aria-selected={folder === f.key}
									onClick={() => openFolder(f.key)}
									className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
										folder === f.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
									}`}
								>
									{f.label}
									{n > 0 && (
										<span className='min-w-[1.25rem] rounded-full bg-secondary-600 px-1.5 text-xs leading-5 text-white'>{n}</span>
									)}
								</button>
							);
						})}
					</div>

					{/* Members: direct messaging with Jing Wu Pai is off for now */}
					{!user?.isAdmin && folder === 'direct' && myDirect?.restricted && (
						<p className='m-0 mb-3 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900'>
							Direct messages with Jing Wu Pai are off
							{myDirect.restricted_until
								? ` until ${new Date(myDirect.restricted_until).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`
								: ''}
							. Ask practice questions in{' '}
							<button type='button' onClick={() => openFolder('feedback')} className='underline font-medium'>
								Feedback
							</button>
							, and the site, your account or billing in{' '}
							<button type='button' onClick={() => openFolder('support')} className='underline font-medium'>
								Support
							</button>
							.
						</p>
					)}

					{/* Search */}
					<div className='relative mb-3'>
						<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
						<input
							type='text'
							placeholder='Search conversations...'
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
						/>
					</div>

					{/* Members: the ways to reach the instructor */}
					{!user?.isAdmin && folder !== 'direct' && (
						<button
							type='button'
							onClick={() => openFolderForm(folder)}
							className='w-full mb-2 flex items-center justify-center gap-2 py-2 px-4 bg-primary-600 text-white rounded-lg hover:bg-secondary-600 transition-colors'
						>
							<Plus className='w-4 h-4' />
							{folder === 'feedback' ? 'Ask a question' : 'New support request'}
						</button>
					)}
					{!user?.isAdmin && folder === 'direct' && (
						<button
							onClick={() => openContact()}
							className='w-full mb-2 flex items-center justify-center py-2 px-4 border border-secondary-600 text-secondary-700 rounded-lg hover:bg-secondary-50 transition-colors'
						>
							{contactLabel}
						</button>
					)}
					{/* Start New Conversation Button (direct messages only) */}
					{folder === 'direct' && (
					<button
						onClick={() => setShowUserSearch(true)}
						className='w-full flex items-center justify-center space-x-2 py-2 px-4 bg-primary-600 text-white rounded-lg hover:bg-secondary-600 transition-colors'
					>
						<Plus className='w-4 h-4' />
						<span>New Conversation</span>
					</button>
					)}
					{/* Series Pass members: the monthly Q&A session, answered here */}
					<PassQAButton className='w-full mt-2' />
				</div>

				{/* Conversations */}
				<div className='flex-1 overflow-y-auto'>
					{filteredConversations.length === 0 ? (
						<div className='flex flex-col items-center justify-center h-full text-gray-500'>
							<User className='w-12 h-12 mb-4' />
							<p className='text-center px-4'>
								{searchQuery
									? 'No conversations found'
									: folder === 'feedback'
									? 'No feedback yet'
									: folder === 'support'
									? 'No support requests yet'
									: 'No conversations yet'}
							</p>
							{!searchQuery && folder === 'direct' && (
								<p className='text-sm text-center px-4 mt-2'>
									Start a conversation from the Community page
								</p>
							)}
						</div>
					) : (
						filteredConversations.map((conversation) => (
							<div
								key={conversation.id}
								onClick={() => setSelectedConversation(conversation)}
								className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
									selectedConversation?.id === conversation.id
										? 'bg-blue-50 border-blue-200'
										: ''
								}`}
							>
								<div className='flex items-center space-x-3'>
									{conversation.other_user?.avatar ? (
										<img
											src={conversation.other_user.avatar}
											alt={conversation.other_user?.name}
											className='w-12 h-12 rounded-full object-cover'
											onError={(e) => {
												e.currentTarget.style.display = 'none';
												const fallback = e.currentTarget
													.nextElementSibling as HTMLElement;
												if (fallback) fallback.style.display = 'flex';
											}}
										/>
									) : null}
									<div
										className='w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center'
										style={{
											display: conversation.other_user?.avatar
												? 'none'
												: 'flex',
										}}
									>
										<User className='w-6 h-6 text-gray-600' />
									</div>
									<div className='flex-1 min-w-0'>
										<div className='flex items-center justify-between'>
											<h3 className='text-sm font-medium text-gray-900 truncate'>
												{conversation.other_user?.name}
											</h3>
											<span className='text-xs text-gray-500'>
												{conversation.last_message
													? formatTime(conversation.last_message.sent_at)
													: ''}
											</span>
										</div>
										<p className='text-sm text-gray-600 truncate mt-1'>
											{conversation.last_message?.text || 'No messages yet'}
										</p>
									</div>
									{(conversation.unread_count ?? 0) > 0 && (
										<div className='bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center'>
											{conversation.unread_count}
										</div>
									)}
								</div>
							</div>
						))
					)}
				</div>
			</div>

			{/* Chat Window */}
			<div
				className={`${
					selectedConversation ? 'flex' : 'hidden md:flex'
				} flex-1 flex-col`}
			>
				{selectedConversation ? (
					<>
						{/* Chat Header */}
						<div className='bg-white border-b border-gray-200 p-4 flex items-center justify-between'>
							<div className='flex items-center space-x-3'>
								<button
									onClick={() => setSelectedConversation(null)}
									className='md:hidden p-2 hover:bg-gray-100 rounded-lg'
								>
									<ArrowLeft className='w-5 h-5' />
								</button>
								{selectedConversation.other_user?.avatar ? (
									<img
										src={selectedConversation.other_user.avatar}
										alt={selectedConversation.other_user?.name}
										className='w-10 h-10 rounded-full object-cover'
										onError={(e) => {
											e.currentTarget.style.display = 'none';
											const fallback = e.currentTarget
												.nextElementSibling as HTMLElement;
											if (fallback) fallback.style.display = 'flex';
										}}
									/>
								) : null}
								<div
									className='w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center'
									style={{
										display: selectedConversation.other_user?.avatar
											? 'none'
											: 'flex',
									}}
								>
									<User className='w-6 h-6 text-gray-600' />
								</div>
								<div>
									<h2 className='font-medium text-gray-900'>
										{selectedConversation.other_user?.name}
									</h2>
									{user?.isAdmin && selectedConversation.other_user?.id && (
										<MessagingSwitch userId={selectedConversation.other_user.id} refreshKey={lastId} />
									)}
								</div>
							</div>
						</div>

						{/* Collapsible Delete Navbar */}
						<div className='bg-gray-100 border-b border-gray-200'>
							<button
								onClick={() => setShowDeleteNavbar(!showDeleteNavbar)}
								className='w-full px-4 py-2 flex items-center justify-between text-sm text-gray-700 hover:bg-gray-50 transition-colors'
							>
								<span>Message Actions</span>
								{showDeleteNavbar ? (
									<ChevronUp className='w-4 h-4' />
								) : (
									<ChevronDown className='w-4 h-4' />
								)}
							</button>

							{showDeleteNavbar && (
								<div className='px-4 pb-3 border-t border-gray-200 bg-white'>
									<div className='space-y-3'>
										<div className='flex items-center space-x-4 text-sm'>
											<button
												onClick={() => {
													setShowHideAlert(true);
													setShowDeleteNavbar(false);
												}}
												className='flex items-center space-x-2 px-3 py-2 text-yellow-700 hover:text-yellow-800 rounded-lg transition-colors'
											>
												<Trash2 className='w-4 h-4' />
												<span>Hide Conversation</span>
											</button>
											<div className='text-gray-500 text-xs'>
												Hide from your view only
											</div>
										</div>
										{user?.isAdmin && (
											<div className='flex items-center space-x-4 text-sm'>
												<button
													onClick={() => {
														setShowDeleteAlert(true);
														setShowDeleteNavbar(false);
													}}
													className='flex items-center space-x-2 px-3 py-2 text-red-700 hover:text-red-800 rounded-lg transition-colors border border-red-300'
												>
													<Trash2 className='w-4 h-4' />
													<span>Delete Permanently</span>
												</button>
												<div className='text-gray-500 text-xs'>
													Delete for everyone (Admin only)
												</div>
											</div>
										)}
									</div>
								</div>
							)}
						</div>

						{/* Messages */}
						<div className='flex-1 overflow-y-auto p-4 space-y-4 min-h-0 max-h-[calc(100vh-200px)] sm:max-h-[calc(100vh-250px)] md:max-h-[calc(100vh-300px)]'>
							{loadingMessages ? (
								<div className='flex items-center justify-center h-full'>
									<div className='animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600'></div>
								</div>
							) : messages.length === 0 ? (
								<div className='flex items-center justify-center h-full text-gray-500'>
									<p>No messages in this conversation yet</p>
								</div>
							) : (
								<>
								{hasOlder && (
									<div className='text-center'>
										<button
											type='button'
											onClick={loadOlder}
											disabled={loadingOlder}
											className='text-sm text-secondary-700 hover:underline disabled:opacity-50'
										>
											{loadingOlder ? 'Loading…' : 'Load earlier messages'}
										</button>
									</div>
								)}
								{messages.map((message) => (
									<div
										key={message.id}
										className={`flex flex-col ${
											message.sender_id === user?.id
												? 'items-end'
												: 'items-start'
										}`}
									>
										<div className='mb-1 flex items-center gap-1.5'>
											{user?.isAdmin && <SourceChip source={message.source} />}
											<p className='text-xs text-gray-500 px-1'>
												{message.sender_id === user?.id
													? 'You'
													: message.sender_name ||
													  selectedConversation?.other_user?.name}
											</p>
										</div>
										<div
											className={`flex items-center gap-1 ${
												message.sender_id === user?.id ? 'flex-row-reverse' : ''
											}`}
										>
										<div
											id={`msg-${message.id}`}
											className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg transition-shadow ${
												message.sender_id === user?.id
													? 'bg-primary-600 text-white'
													: 'bg-gray-200 text-gray-900'
											}`}
										>
											{message.reply_to_id && (
												<button
													type='button'
													onClick={() => jumpTo(message.reply_to_id)}
													className={`block w-full text-left mb-1.5 pl-2 border-l-2 text-xs rounded-sm ${
														message.sender_id === user?.id
															? 'border-white/60 text-blue-100'
															: 'border-gray-500 text-gray-600'
													}`}
												>
													<span className='font-medium'>
														{senderLabel(message.reply_to_sender_id, message.reply_to_sender_name)}
													</span>
													<span className='block line-clamp-2'>
														{message.reply_to_text === '[Message deleted]' || message.reply_to_text == null
															? 'Message deleted'
															: message.reply_to_text || 'Attachment'}
													</span>
												</button>
											)}
											<AttachmentView message={message} mine={message.sender_id === user?.id} />
											{message.text === '[Message deleted]' ? (
												<p className='text-sm italic opacity-70'>Message deleted</p>
											) : editingId === message.id ? (
												<div className='min-w-[14rem]'>
													<textarea
														value={editText}
														onChange={(e) => setEditText(e.target.value)}
														onKeyDown={(e) => {
															if (e.key === 'Escape') setEditingId(null);
															else composerKeyDown(e, () => saveEdit(message.id));
														}}
														rows={3}
														autoFocus
														className='w-full rounded-md px-2 py-1 text-sm text-gray-900'
													/>
													<div className='mt-1 flex justify-end gap-2 text-xs'>
														<button type='button' onClick={() => setEditingId(null)} className='underline opacity-80'>
															Cancel
														</button>
														<button type='button' onClick={() => saveEdit(message.id)} className='font-semibold underline'>
															Save
														</button>
													</div>
												</div>
											) : (
												message.text && <FormattedMessage text={message.text} className='text-sm' />
											)}
											<p
												className={`text-xs mt-1 ${
													message.sender_id === user?.id
														? 'text-blue-100'
														: 'text-gray-500'
												}`}
											>
												{formatTime(message.sent_at)}
												{message.edited_at && message.text !== '[Message deleted]' && ' · edited'}
												{user?.isAdmin && message.sender_id === user?.id && typeof message.id === 'number' && (
													<>
														{' · '}
														{message.id in seen
															? seen[message.id]
																? `Seen ${formatTime(seen[message.id])}`
																: 'Seen'
															: 'Not seen yet'}
													</>
												)}
											</p>
										</div>
										{typeof message.id === 'number' && (
											<button
												type='button'
												onClick={() => {
													setReplyTo(message);
													composerRef.current?.focus();
												}}
												className='p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100'
												title='Reply to this message'
												aria-label='Reply to this message'
											>
												<Reply className='w-4 h-4' />
											</button>
										)}
										{/* Flags ("should have been feedback") are for direct messages only */}
										{user?.isAdmin && openFolderOf === 'direct' && message.sender_id !== user?.id && typeof message.id === 'number' && (
											<FeedbackFlagControl message={message} onUpdate={(f) => updateMessage(message.id, f)} />
										)}
										{typeof message.id === 'number' && (
											<MessageMenu
												mine={message.sender_id === user?.id}
												canEdit={message.text !== '[Message deleted]' && !!message.text}
												onEdit={() => {
													setEditingId(message.id);
													setEditText(message.text);
												}}
												onDeleteForEveryone={() => deleteForEveryone(message.id)}
												onDeleteForMe={() => deleteForMe(message.id)}
											/>
										)}
										</div>
										{user?.isAdmin ? (
											<FeedbackFlagStatus message={message} onUpdate={(f) => updateMessage(message.id, f)} />
										) : (
											message.sender_id === user?.id &&
											message.feedback_flagged_at && (
												<FeedbackFlagNotice
													message={message}
													qa={passQa}
													onQaSent={setPassQa}
													onUpdate={(f) => updateMessage(message.id, f)}
												/>
											)
										)}
										{user?.isAdmin && message.sender_id !== user?.id && (
											<MessageTestimonialBar
												text={message.text}
												status={testimonialStatus[message.id]}
												onChanged={loadTestimonialStatus}
											/>
										)}
									</div>
								))}
								</>
							)}
							<div ref={messagesEndRef} />
						</div>

						{/* Message Input */}
						{memberFolderForm && instructor ? (
							<div className='bg-gray-50 border-t border-gray-200 p-3 md:p-4 flex-shrink-0 max-h-[50vh] overflow-y-auto'>
								<ContactPanel
									status={instructor}
									only={openFolderOf === 'feedback' ? 'practice' : 'support'}
									onQaChange={setPassQa}
									onSent={() => {
										refreshConversations();
										if (selectedConversation) loadMessages(selectedConversation.id);
									}}
								/>
							</div>
						) : composerClosed && instructor ? (
							<>
								{/* Phones: one button, so the messages keep the screen */}
								<div className='md:hidden bg-gray-50 border-t border-gray-200 p-3 flex-shrink-0'>
									<button
										type='button'
										onClick={() => openContact()}
										className='w-full rounded-lg border border-secondary-600 bg-white py-2.5 font-medium text-secondary-700'
									>
										{passMember ? 'Support' : 'How to reach Jing Wu Pai'}
									</button>
								</div>
								<div className='hidden md:block bg-gray-50 border-t border-gray-200 p-4 flex-shrink-0 max-h-[60vh] overflow-y-auto'>
									<ContactPanel
										status={instructor}
										onQaChange={setPassQa}
										onSent={() => selectedConversation && loadMessages(selectedConversation.id)}
									/>
								</div>
							</>
						) : (
						<div className='bg-white border-t border-gray-200 p-3 md:p-4 flex-shrink-0'>
							{!user?.isAdmin && instructor?.with_instructor && instructor.direct?.reply_until && (
								<p className='m-0 mb-2 text-xs text-gray-500'>
									You can reply to Jing Wu Pai's message until{' '}
									{new Date(instructor.direct.reply_until).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.{' '}
									<button type='button' onClick={() => openContact()} className='text-secondary-700 underline'>
										Other ways to get help
									</button>
								</p>
							)}
							{replyTo && (
								<div className='flex items-start gap-2 mb-2 pl-3 pr-1 py-1.5 border-l-4 border-secondary-500 bg-gray-50 rounded-r-lg text-sm'>
									<button type='button' onClick={() => jumpTo(replyTo.id)} className='flex-1 min-w-0 text-left'>
										<span className='text-xs font-medium text-secondary-700'>
											Replying to {senderLabel(replyTo.sender_id, replyTo.sender_name)}
										</span>
										<span className='block text-gray-600 truncate'>
											{replyTo.text || replyTo.attachment_name || 'Attachment'}
										</span>
									</button>
									<button
										type='button'
										onClick={() => setReplyTo(null)}
										className='p-1 text-gray-400 hover:text-gray-700'
										aria-label='Cancel reply'
									>
										<X className='w-4 h-4' />
									</button>
								</div>
							)}
							{pending && <PendingAttachmentChip a={pending} onRemove={() => setPending(null)} />}
							<div className='flex items-end space-x-2'>
								<AttachButton onPick={pickAttachment} disabled={sending} />
								<div className='flex-1'>
									<textarea
										ref={composerRef}
										value={messageText}
										onChange={(e) => setMessageText(e.target.value)}
										onKeyDown={handleKeyPress}
										placeholder='Type a message...'
										rows={3}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-secondary-500 resize-y'
										style={{ minHeight: '80px', maxHeight: '300px' }}
									/>
									<ComposerHint />
									{!user?.isAdmin && <FeedbackNotice className='mt-1' />}
								</div>
								<button
									onClick={handleSendMessage}
									disabled={sending || (pending ? !pending.id : !messageText.trim())}
									aria-label='Send'
									className='btn-primary p-2 mb-[5px] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
								>
									<Send className='w-5 h-5' />
								</button>
							</div>
						</div>
						)}
					</>
				) : !user?.isAdmin && folder !== 'direct' && instructor ? (
					<div className='flex-1 min-h-0 overflow-y-auto bg-gray-50 p-6'>
						<div className='max-w-lg mx-auto'>
							<h2 className='text-lg font-semibold text-gray-900 mb-1'>{folder === 'feedback' ? 'Feedback' : 'Support'}</h2>
							<p className='text-sm text-gray-600 mb-4'>
								{folder === 'feedback'
									? 'Questions about practice or the course material, and the answers. Pick one on the left, or ask a new one.'
									: 'Your support requests and the answers. Pick one on the left, or send a new request.'}
							</p>
							<ContactPanel
								status={instructor}
								only={folder === 'feedback' ? 'practice' : 'support'}
								onQaChange={setPassQa}
								onSent={() => refreshConversations()}
							/>
						</div>
					</div>
				) : (
					<div className='flex-1 flex flex-col min-h-0'>
						<div className='flex-1 flex items-center justify-center min-h-0 bg-gray-50'>
							<div className='text-center'>
								<User className='w-16 h-16 text-gray-400 mx-auto mb-4' />
								<h3 className='text-lg font-medium text-gray-900 mb-2'>
									Select a conversation
								</h3>
								{!user?.isAdmin && (
									<button
										type='button'
										onClick={() => openContact()}
										className='mb-2 text-secondary-700 underline'
									>
										{contactLabel}
									</button>
								)}
								<p className='text-gray-500'>
									Choose a conversation from the sidebar to start messaging
								</p>
							</div>
						</div>

						{/* Always available message input */}
						<div className='bg-white border-t border-gray-200 p-3 md:p-4 flex-shrink-0'>
							<div className='flex items-end space-x-2'>
								<div className='flex-1'>
									<textarea
										value={messageText}
										onChange={(e) => setMessageText(e.target.value)}
										onKeyDown={handleKeyPress}
										placeholder='Start a new conversation...'
										rows={3}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-secondary-500 resize-y'
										style={{ minHeight: '80px', maxHeight: '300px' }}
									/>
									{!user?.isAdmin && <FeedbackNotice className='mt-1' />}
								</div>
								<button
									onClick={handleSendMessage}
									disabled={!messageText.trim()}
									className='btn-primary p-2 mb-[5px] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
								>
									<Send className='w-5 h-5' />
								</button>
							</div>
							<p className='text-xs text-gray-500 mt-2'>
								To start a new conversation, first visit a user's profile from
								the Community page
							</p>
						</div>
					</div>
				)}
			</div>

			{/* Members: the ways to reach the instructor */}
			{showContact && instructor && (
				<div
					className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'
					onClick={(e) => e.target === e.currentTarget && setShowContact(false)}
				>
					<div className='w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-gray-50 p-5 shadow-2xl'>
						<ContactPanel
							status={instructor}
							only={contactOnly}
							onQaChange={setPassQa}
							onSent={() => {
								refreshConversations();
								if (selectedConversation) loadMessages(selectedConversation.id);
							}}
						/>
						<button type='button' onClick={() => setShowContact(false)} className='mt-4 w-full rounded-lg border border-gray-300 bg-white py-2 text-gray-700 hover:bg-gray-100'>
							Close
						</button>
					</div>
				</div>
			)}

			{/* Error Alert */}
			{showErrorAlert && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='max-w-md mx-4'>
						<Alert
							type='error'
							title='Error'
							message={errorMessage}
							actions={
								<button
									onClick={() => setShowErrorAlert(false)}
									className='px-4 py-2 btn-primary rounded-lg transition-colors'
								>
									OK
								</button>
							}
							onClose={() => setShowErrorAlert(false)}
						/>
					</div>
				</div>
			)}

			{/* Hide Conversation Alert */}
			{showHideAlert && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='max-w-md mx-4'>
						<Alert
							type='warning'
							title='Hide Conversation'
							message={`This will hide the conversation with ${selectedConversation?.other_user?.name} from your view only. The other user will still see the conversation.`}
							actions={
								<div className='flex space-x-3'>
									<button
										onClick={confirmHideConversation}
										className='px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors'
									>
										Hide for Me
									</button>
									<button
										onClick={() => setShowHideAlert(false)}
										className='px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors'
									>
										Cancel
									</button>
								</div>
							}
							onClose={() => setShowHideAlert(false)}
						/>
					</div>
				</div>
			)}

			{/* Delete Permanently Alert */}
			{showDeleteAlert && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='max-w-md mx-4'>
						<Alert
							type='error'
							title='Delete Conversation Permanently'
							message={`This will permanently delete the conversation with ${selectedConversation?.other_user?.name} for EVERYONE. This action cannot be undone.`}
							actions={
								<div className='flex space-x-3'>
									<button
										onClick={confirmDeleteConversation}
										className='px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors'
									>
										Delete Permanently
									</button>
									<button
										onClick={() => setShowDeleteAlert(false)}
										className='px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors'
									>
										Cancel
									</button>
								</div>
							}
							onClose={() => setShowDeleteAlert(false)}
						/>
					</div>
				</div>
			)}

			{/* User Search Modal */}
			{showUserSearch && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg shadow-xl w-full max-w-md max-h-96 flex flex-col'>
						{/* Modal Header */}
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h2 className='text-lg font-semibold text-gray-900'>
								Start New Conversation
							</h2>
							<button
								onClick={() => {
									setShowUserSearch(false);
									setUserSearchQuery('');
								}}
								className='text-gray-400 hover:text-gray-600'
							>
								<X className='w-5 h-5' />
							</button>
						</div>

						{/* Search Input */}
						<div className='p-4 border-b border-gray-200'>
							<div className='relative'>
								<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
								<input
									type='text'
									placeholder='Search users by name or username...'
									value={userSearchQuery}
									onChange={(e) => setUserSearchQuery(e.target.value)}
									className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
									autoFocus
								/>
							</div>
						</div>

						{/* Search Results */}
						<div className='flex-1 overflow-y-auto p-4'>
							{searchingUsers ? (
								<div className='flex items-center justify-center py-8'>
									<div className='animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600'></div>
								</div>
							) : userSearchQuery.trim().length < 2 ? (
								<div className='text-center py-8 text-gray-500'>
									<User className='w-8 h-8 mx-auto mb-2' />
									<p>Enter at least 2 characters to search</p>
								</div>
							) : filteredUsers.length === 0 ? (
								<div className='text-center py-8 text-gray-500'>
									<User className='w-8 h-8 mx-auto mb-2' />
									<p>No users found</p>
								</div>
							) : (
								<div className='space-y-2'>
									{filteredUsers.map((user) => (
										<div
											key={user.id}
											onClick={() => handleStartConversation(user)}
											className='flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors'
										>
											{user.avatar ? (
												<img
													src={user.avatar}
													alt={user.name}
													className='w-10 h-10 rounded-full object-cover'
												/>
											) : (
												<div className='w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center'>
													<User className='w-5 h-5 text-gray-600' />
												</div>
											)}
											<div className='flex-1 min-w-0'>
												<p className='font-medium text-gray-900 truncate'>
													{user.name}
												</p>
												<p className='text-sm text-gray-500 truncate'>
													@{user.username}
												</p>
												{user.location && (
													<p className='text-xs text-gray-400 truncate'>
														{user.location}
													</p>
												)}
											</div>
										</div>
									))}
								</div>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default MessagesPage;
