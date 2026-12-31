import React, { useState, useEffect, useMemo } from 'react';
import {
	Calendar,
	Clock,
	Users,
	DollarSign,
	MapPin,
	Plus,
	Pencil,
	Trash2,
	Eye,
	Filter,
	Star,
	List,
	Heart,
	FileText,
	ExternalLink,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BILLING_PERIOD_LABELS, type BillingPeriod } from '../../utils/classes';
import classService, {
	Class,
	CreateClassData,
	ClassSession,
	ClassEnrollment,
} from '../../services/classService';
import ConfirmDialog from '../ui/ConfirmDialog';
import ClassDocumentModal from './ClassDocumentModal';
import RichTextEditor from '../common/LazyRichTextEditor';
import RichContent from '../common/RichContent';
import { htmlToText } from '../../seo/content';
import { CLASS_DOCUMENTS, ClassDocumentDef, classDocumentPath } from '../../utils/classDocuments';
import { useToast } from '../../contexts/ToastContext';
import { Link } from 'react-router-dom';
import { ADMIN_SYLLABI_PATH, adminSyllabusPath } from '../../services/syllabusService';

/** Same limit as the server (models/class.js CLASS_DESCRIPTION_MAX): visible characters, not HTML */
const CLASS_DESCRIPTION_MAX = 5000;

const FIELD_NAMES: Record<string, string> = {
	class_name: 'Class name',
	description: 'Description',
	instructor_name: 'Instructor',
	location: 'Location',
	skill_focus: 'Skill focus',
	age_restrictions: 'Age restrictions',
	class_duration: 'Duration (minutes)',
	max_capacity: 'Max capacity',
	price: 'Price',
	video_embed_url: 'Video embed URL',
	start_time: 'Start time',
	end_time: 'End time',
	day_of_week: 'Day',
};

/** The server's validation message in plain words: "Description: at most 5000 characters" */
const friendlyClassError = (message?: string) => {
	if (!message) return "Couldn't save the class. Please try again.";
	const m = /^"(?:sessions\[(\d+)\]\.)?([a-z_]+)" (.*)$/.exec(message);
	if (!m) return `Couldn't save the class: ${message}`;
	const [, session, field, rest] = m;
	const name = `${FIELD_NAMES[field] || field}${session !== undefined ? ` (session ${Number(session) + 1})` : ''}`;
	const reason = rest
		.replace(/^length must be less than or equal to (\d+) characters long$/, 'can be at most $1 characters')
		.replace(/^is not allowed to be empty$/, 'is required')
		.replace(/^must be less than or equal to (\d+)$/, 'can be at most $1')
		.replace(/^must be greater than or equal to (\d+)$/, 'must be at least $1');
	return `Couldn't save the class. ${name} ${reason}.`;
};

interface ClassManagementProps {
	className?: string;
}

const ClassManagement: React.FC<ClassManagementProps> = ({
	className = '',
}) => {
	const { showToast } = useToast();
	const [classes, setClasses] = useState<Class[]>([]);
	// Syllabus / grading rubric being added or edited, and one waiting for delete confirmation
	type DocTarget = { classItem: Class; doc: ClassDocumentDef };
	const [docEditing, setDocEditing] = useState<DocTarget | null>(null);
	const [docToDelete, setDocToDelete] = useState<DocTarget | null>(null);

	const updateDocLocally = (id: number, doc: ClassDocumentDef, html: string | null, updatedAt: string | null) =>
		setClasses((prev) =>
			prev.map((c) =>
				c.id === id ? { ...c, [doc.column]: html, [`${doc.column}_updated_at`]: updatedAt } : c
			)
		);

	const confirmDeleteDoc = async () => {
		const target = docToDelete;
		setDocToDelete(null);
		if (!target) return;
		try {
			await classService.deleteDocument(target.classItem.id, target.doc.kind);
			updateDocLocally(target.classItem.id, target.doc, null, null);
			showToast(`${target.doc.label} deleted`, 'success');
		} catch (error: any) {
			showToast(error?.response?.data?.error || `Failed to delete the ${target.doc.name}`, 'error');
		}
	};
	const [loading, setLoading] = useState(false);
	const [showModal, setShowModal] = useState(false);
	const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>(
		'create'
	);
	const [selectedClass, setSelectedClass] = useState<Class | null>(null);
	const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
	const [showDeleteDialog, setShowDeleteDialog] = useState(false);
	const [classToDelete, setClassToDelete] = useState<Class | null>(null);
	const [activeTab, setActiveTab] = useState<'details' | 'enrollments'>(
		'details'
	);
	const [enrollments, setEnrollments] = useState<ClassEnrollment[]>([]);
	const [loadingEnrollments, setLoadingEnrollments] = useState(false);
	const [showAddStudentModal, setShowAddStudentModal] = useState(false);
	const [enrollingStudent, setEnrollingStudent] = useState(false);
	const [studentFormData, setStudentFormData] = useState({
		name: '',
		email: '',
		phone: '',
		notes: '',
	});

	const [formData, setFormData] = useState<CreateClassData>({
		class_name: '',
		description: '',
		instructor_name: '',
		location: '',
		class_type: 'beginner',
		skill_focus: '',
		class_duration: 60,
		max_capacity: 12,
		price: 0,
		billing_period: 'month',
		age_restrictions: 'All ages',
		requires_membership: false,
		waitlist_enabled: true,
		is_published: false,
		video_embed_url: '',
		sessions: [
			{
				day_of_week: 'monday',
				start_time: '',
				end_time: '',
			},
		],
	});
	// Visible characters in the description (the limit ignores formatting)
	const descriptionLength = useMemo(() => htmlToText(formData.description || '').length, [formData.description]);

	const dayOptions = [
		{ value: 'monday', label: 'Monday' },
		{ value: 'tuesday', label: 'Tuesday' },
		{ value: 'wednesday', label: 'Wednesday' },
		{ value: 'thursday', label: 'Thursday' },
		{ value: 'friday', label: 'Friday' },
		{ value: 'saturday', label: 'Saturday' },
		{ value: 'sunday', label: 'Sunday' },
	];

	const classTypeOptions = [
		{ value: 'beginner', label: 'Beginner' },
		{ value: 'intermediate', label: 'Intermediate' },
		{ value: 'advanced', label: 'Advanced' },
		{ value: 'open_level', label: 'Open Level' },
	];

	useEffect(() => {
		fetchClasses();
	}, []);

	const fetchClasses = async () => {
		try {
			setLoading(true);
			const allClasses = await classService.getAllClasses();
			setClasses(allClasses);
		} catch (error) {
			console.error('Error fetching classes:', error);
		} finally {
			setLoading(false);
		}
	};

	const handleCreate = () => {
		setModalMode('create');
		setSelectedClass(null);
		setFormData({
			class_name: '',
			description: '',
			instructor_name: '',
			location: '',
			class_type: 'beginner',
			skill_focus: '',
			class_duration: 60,
			max_capacity: 12,
			price: 0,
			billing_period: 'month',
			age_restrictions: 'All ages',
			requires_membership: false,
			waitlist_enabled: true,
			is_published: false,
			video_embed_url: '',
			sessions: [
				{
					day_of_week: 'monday',
					start_time: '',
					end_time: '',
				},
			],
		});
		setShowModal(true);
	};

	const fetchEnrollments = async (classId: number) => {
		try {
			setLoadingEnrollments(true);
			const classEnrollments = await classService.getClassEnrollments(classId);
			setEnrollments(classEnrollments);
		} catch (error) {
			console.error('Error fetching enrollments:', error);
			setEnrollments([]);
		} finally {
			setLoadingEnrollments(false);
		}
	};

	const handleAddStudent = async () => {
		if (!studentFormData.name || !studentFormData.email || !selectedClass)
			return;

		try {
			setEnrollingStudent(true);
			await classService.adminEnrollStudent(selectedClass.id, studentFormData);
			await fetchEnrollments(selectedClass.id);
			await fetchClasses(); // Refresh class list to update enrollment count
			setShowAddStudentModal(false);
			setStudentFormData({ name: '', email: '', phone: '', notes: '' });
		} catch (error) {
			console.error('Error enrolling student:', error);
			alert('Error enrolling student. Please try again.');
		} finally {
			setEnrollingStudent(false);
		}
	};

	const handleRemoveUser = async (userId: number) => {
		if (!selectedClass) return;

		if (
			confirm('Are you sure you want to remove this student from the class?')
		) {
			try {
				await classService.adminRemoveUser(selectedClass.id, userId);
				await fetchEnrollments(selectedClass.id);
				await fetchClasses(); // Refresh class list to update enrollment count
			} catch (error) {
				console.error('Error removing user:', error);
				alert('Error removing user. Please try again.');
			}
		}
	};

	const handleEdit = (classItem: Class) => {
		setModalMode('edit');
		setSelectedClass(classItem);
		setActiveTab('details');
		setEnrollments([]);
		setFormData({
			class_name: classItem.class_name,
			description: classItem.description || '',
			instructor_name: classItem.instructor_name,
			location: classItem.location,
			class_type: classItem.class_type,
			skill_focus: classItem.skill_focus,
			class_duration: classItem.class_duration,
			max_capacity: classItem.max_capacity,
			price: classItem.price,
			billing_period: classItem.billing_period || 'month',
			age_restrictions: classItem.age_restrictions || 'All ages',
			requires_membership: classItem.requires_membership,
			waitlist_enabled: classItem.waitlist_enabled,
			is_published: classItem.is_published,
			video_embed_url: classItem.video_embed_url || '',
			// Handle sessions - use existing sessions or create from legacy data
			sessions:
				classItem.sessions && classItem.sessions.length > 0
					? classItem.sessions
					: classItem.day_of_week && classItem.start_time && classItem.end_time
					? [
							{
								day_of_week: classItem.day_of_week,
								start_time: classItem.start_time,
								end_time: classItem.end_time,
							},
					  ]
					: [
							{
								day_of_week: 'monday',
								start_time: '',
								end_time: '',
							},
					  ],
		});
		setShowModal(true);
		// Fetch enrollments when opening edit modal
		fetchEnrollments(classItem.id);
	};

	const handleView = (classItem: Class) => {
		setModalMode('view');
		setSelectedClass(classItem);
		setShowModal(true);
	};

	const handleDelete = (classItem: Class) => {
		setClassToDelete(classItem);
		setShowDeleteDialog(true);
	};

	const confirmDeleteClass = async () => {
		if (!classToDelete) return;

		try {
			setLoading(true);
			await classService.deleteClass(classToDelete.id);
			await fetchClasses();
			setShowDeleteDialog(false);
			setClassToDelete(null);
		} catch (error) {
			console.error('Error deleting class:', error);
			// Handle error - maybe show an error dialog
		} finally {
			setLoading(false);
		}
	};

	const handleTogglePublish = async (classItem: Class) => {
		try {
			setLoading(true);
			const newStatus = classItem.is_published ? 'draft' : 'published';
			await classService.updateClassStatus(classItem.id, newStatus as any);
			await fetchClasses();
		} catch (error) {
			console.error('Error updating class status:', error);
			// Handle error - maybe show an error dialog
			console.error('Error updating class status. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			setLoading(true);

			if (modalMode === 'create') {
				await classService.createClass(formData);
				showToast('Class has been successfully created', 'success');
			} else if (modalMode === 'edit' && selectedClass) {
				await classService.updateClass(selectedClass.id, formData);
				showToast('Class has been successfully updated', 'success');
			}

			setShowModal(false);
			await fetchClasses();
		} catch (error: any) {
			console.error('Error saving class:', error);
			// Say what was wrong (e.g. a field too long), not just that it failed
			showToast(friendlyClassError(error?.response?.data?.error), 'error');
		} finally {
			setLoading(false);
		}
	};

	const filteredClasses = classes.filter((classItem) => {
		if (filter === 'all') return true;
		if (filter === 'published') return classItem.is_published;
		if (filter === 'draft') return !classItem.is_published;
		return true;
	});

	const getClassTypeColor = (type: string) => {
		switch (type) {
			case 'beginner':
				return 'bg-green-100 text-green-800';
			case 'intermediate':
				return 'bg-yellow-100 text-yellow-800';
			case 'advanced':
				return 'bg-red-100 text-red-800';
			case 'open_level':
				return 'bg-primary-100 text-primary-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	};

	return (
		<div className={`bg-white rounded-xl shadow-lg p-4 sm:p-6 ${className}`}>
			<div className='flex flex-wrap items-center justify-between gap-3 mb-6'>
				<div>
					<h3 className='text-xl font-bold text-gray-900'>Class Management</h3>
				</div>
				<button
					onClick={handleCreate}
					className='flex items-center gap-2 px-4 py-2 bg-primary-700 text-white rounded-lg hover:bg-primary-400 transition-colors'
				>
					<Plus className='w-4 h-4' />
					New Class
				</button>
			</div>

			{/* Filter */}
			<div className='flex items-center gap-2 mb-4'>
				<Filter className='w-4 h-4 text-gray-500' />
				<select
					value={filter}
					onChange={(e) => setFilter(e.target.value as any)}
					className='px-3 py-1 border border-gray-300 rounded-lg text-sm'
				>
					<option value='all'>All Classes</option>
					<option value='published'>Published</option>
					<option value='draft'>Draft</option>
				</select>
				<span className='text-sm text-gray-500'>
					({filteredClasses.length}{' '}
					{filteredClasses.length === 1 ? 'class' : 'classes'})
				</span>
			</div>

			{/* Classes List */}
			<div className='space-y-3 max-h-96 overflow-y-auto'>
				{loading ? (
					<div className='text-center py-8 text-gray-500'>
						Loading classes...
					</div>
				) : filteredClasses.length === 0 ? (
					<div className='text-center py-8 text-gray-500'>No classes found</div>
				) : (
					filteredClasses.map((classItem) => (
						<div
							key={classItem.id}
							className='border border-gray-200 rounded-lg p-4 hover:bg-gray-50'
						>
							<div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
								<div className='flex-1 min-w-0'>
									<div className='flex flex-wrap items-center gap-2 sm:gap-3 mb-2'>
										<h4 className='font-medium text-gray-900'>
											{classItem.class_name}
										</h4>
										<span
											className={`px-2 py-1 text-xs rounded-full ${getClassTypeColor(
												classItem.class_type
											)}`}
										>
											{classItem.class_type.replace('_', ' ')}
										</span>
										<span
											className={`px-2 py-1 text-xs rounded-full ${
												classItem.is_published
													? 'bg-green-100 text-green-800'
													: 'bg-gray-100 text-gray-800'
											}`}
										>
											{classItem.is_published ? 'Published' : 'Draft'}
										</span>
									</div>

									<div className='grid grid-cols-2 gap-4 text-sm text-gray-600'>
										<div className='flex items-center gap-1'>
											<Calendar className='w-4 h-4' />
											{classItem.sessions && classItem.sessions.length > 0 ? (
												<div className='space-y-1'>
													{classItem.sessions.map((session, idx) => (
														<div key={idx}>
															{session.day_of_week.charAt(0).toUpperCase() +
																session.day_of_week.slice(1)}
															s
														</div>
													))}
												</div>
											) : (
												classItem.day_of_week && (
													<span>
														{classItem.day_of_week.charAt(0).toUpperCase() +
															classItem.day_of_week.slice(1)}
														s
													</span>
												)
											)}
										</div>
										<div className='flex items-center gap-1'>
											<Clock className='w-4 h-4' />
											{classItem.sessions && classItem.sessions.length > 0 ? (
												<div className='space-y-1'>
													{classItem.sessions.map((session, idx) => (
														<div key={idx}>
															{session.start_time} - {session.end_time}
														</div>
													))}
												</div>
											) : (
												classItem.start_time &&
												classItem.end_time && (
													<span>
														{classItem.start_time} - {classItem.end_time}
													</span>
												)
											)}
										</div>
										<div className='flex items-center gap-1'>
											<MapPin className='w-4 h-4' />
											{classItem.location}
										</div>
										<div className='flex items-center gap-1'>
											<Users className='w-4 h-4' />
											{classItem.current_enrollment || 0}/
											{classItem.max_capacity}
										</div>
										<div className='flex items-center gap-1'>
											<DollarSign className='w-4 h-4' />${classItem.price}
										</div>
										<div className='flex items-center gap-1'>
											<Star className='w-4 h-4' />
											{classItem.instructor_name}
										</div>
									</div>

									<div className='mt-2 text-sm text-gray-500'>
										{classItem.skill_focus}
									</div>

									{/* Syllabus and grading rubric: each on its own public page */}
									<div className='mt-3 flex flex-wrap gap-x-6 gap-y-2'>
										{CLASS_DOCUMENTS.map((doc) => {
											const html = classItem[doc.column];
											const updatedAt = classItem[`${doc.column}_updated_at`];
											// The syllabus is its own document, linked in admin > Syllabus
											if (doc.kind === 'syllabus') {
												return (
													<div key={doc.kind} className='flex flex-wrap items-center gap-2 text-sm'>
														<FileText className='w-4 h-4 text-gray-500' />
														{classItem.syllabus_id ? (
															<>
																<span className='text-gray-700 font-medium'>Syllabus: {classItem.syllabus_title}</span>
																<Link
																	to={adminSyllabusPath(classItem.syllabus_id)}
																	className='px-2 py-0.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs'
																>
																	Edit in Syllabus
																</Link>
																{classItem.is_published && (
																	<a
																		href={classDocumentPath(classItem.id, doc.kind)}
																		target='_blank'
																		rel='noopener noreferrer'
																		className='px-2 py-0.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs inline-flex items-center gap-1'
																	>
																		View <ExternalLink className='w-3 h-3' />
																	</a>
																)}
															</>
														) : (
															<Link
																to={ADMIN_SYLLABI_PATH}
																className='px-2 py-0.5 rounded border border-dashed border-gray-400 text-gray-700 hover:bg-gray-50 text-xs inline-flex items-center gap-1'
															>
																<Plus className='w-3 h-3' /> Link a syllabus
															</Link>
														)}
													</div>
												);
											}
											return (
												<div key={doc.kind} className='flex flex-wrap items-center gap-2 text-sm'>
													<FileText className='w-4 h-4 text-gray-500' />
													{html ? (
														<>
															<span className='text-gray-700 font-medium'>{doc.label}</span>
															{updatedAt && (
																<span className='text-xs text-gray-500'>
																	updated {new Date(updatedAt).toLocaleDateString()}
																</span>
															)}
															<button
																type='button'
																onClick={() => setDocEditing({ classItem, doc })}
																className='px-2 py-0.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs'
															>
																Edit
															</button>
															{classItem.is_published && (
																<a
																	href={classDocumentPath(classItem.id, doc.kind)}
																	target='_blank'
																	rel='noopener noreferrer'
																	className='px-2 py-0.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs inline-flex items-center gap-1'
																>
																	View <ExternalLink className='w-3 h-3' />
																</a>
															)}
															<button
																type='button'
																onClick={() => setDocToDelete({ classItem, doc })}
																className='px-2 py-0.5 rounded border border-red-200 text-red-700 hover:bg-red-50 text-xs'
															>
																Delete
															</button>
														</>
													) : (
														<button
															type='button'
															onClick={() => setDocEditing({ classItem, doc })}
															className='px-2 py-0.5 rounded border border-dashed border-gray-400 text-gray-700 hover:bg-gray-50 text-xs inline-flex items-center gap-1'
														>
															<Plus className='w-3 h-3' /> Add {doc.name}
														</button>
													)}
												</div>
											);
										})}
									</div>
								</div>

								<div className='flex items-center gap-2'>
									<button
										onClick={() => handleView(classItem)}
										className='p-2 text-gray-500 hover:text-blue-600 rounded-lg transition-colors'
										title='View details'
									>
										<Eye className='w-4 h-4' />
									</button>
									<button
										onClick={() => handleEdit(classItem)}
										className='p-2 text-gray-500 hover:text-secondary-500 rounded-lg transition-colors'
										title='Edit class'
									>
										<Pencil className='w-4 h-4' />
									</button>
									<button
										onClick={() => handleTogglePublish(classItem)}
										className={`p-2 rounded-lg transition-colors ${
											classItem.is_published
												? 'text-gray-500 hover:text-orange-600 hover:bg-orange-50'
												: 'text-gray-500 hover:text-green-600'
										}`}
										title={
											classItem.is_published
												? 'Unpublish class'
												: 'Publish class'
										}
									>
										{classItem.is_published ? '📤' : '📥'}
									</button>
									<button
										onClick={() => handleDelete(classItem)}
										className='p-2 text-gray-500 hover:text-red-600 rounded-lg transition-colors'
										title='Delete class'
									>
										<Trash2 className='w-4 h-4' />
									</button>
								</div>
							</div>
						</div>
					))
				)}
			</div>

			{/* Modal */}
			<AnimatePresence>
				{showModal && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
						onClick={(e) => {
							if (e.target === e.currentTarget) setShowModal(false);
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto'
						>
							<div className='p-6'>
								<h3 className='text-xl font-bold text-gray-900 mb-4'>
									{modalMode === 'create'
										? 'Create New Class'
										: modalMode === 'edit'
										? 'Edit Class'
										: 'Class Details'}
								</h3>

								{/* Tabs for Edit Mode */}
								{modalMode === 'edit' && (
									<div className='flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6'>
										<button
											type='button'
											onClick={() => setActiveTab('details')}
											className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
												activeTab === 'details'
													? 'bg-white text-primary-600 shadow-sm'
													: 'text-gray-500 hover:text-gray-700'
											}`}
										>
											Class Details
										</button>
										<button
											type='button'
											onClick={() => setActiveTab('enrollments')}
											className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
												activeTab === 'enrollments'
													? 'bg-white text-primary-600 shadow-sm'
													: 'text-gray-500 hover:text-gray-700'
											}`}
										>
											Enrollments ({selectedClass?.current_enrollment || 0})
										</button>
									</div>
								)}

								{modalMode === 'view' && selectedClass ? (
									<div className='space-y-4'>
										<div className='grid grid-cols-2 gap-4 text-sm'>
											<div>
												<label className='block text-gray-500'>
													Class Name
												</label>
												<div className='font-medium'>
													{selectedClass.class_name}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>
													Instructor
												</label>
												<div className='font-medium'>
													{selectedClass.instructor_name}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Location</label>
												<div className='font-medium'>
													{selectedClass.location}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>
													Class Type
												</label>
												<div className='font-medium capitalize'>
													{selectedClass.class_type.replace('_', ' ')}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Day</label>
												<div className='font-medium capitalize'>
													{selectedClass.day_of_week}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Time</label>
												<div className='font-medium'>
													{selectedClass.start_time} - {selectedClass.end_time}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Duration</label>
												<div className='font-medium'>
													{selectedClass.class_duration} minutes
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Capacity</label>
												<div className='font-medium'>
													{selectedClass.max_capacity} students
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Price</label>
												<div className='font-medium'>
													${selectedClass.price}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>
													Age Restrictions
												</label>
												<div className='font-medium'>
													{selectedClass.age_restrictions}
												</div>
											</div>
										</div>
										<div>
											<label className='block text-gray-500'>Description</label>
											{selectedClass.description ? (
												<RichContent html={selectedClass.description} className='text-sm' />
											) : (
												<div className='font-medium'>No description</div>
											)}
										</div>
										<div>
											<label className='block text-gray-500'>Skill Focus</label>
											<div className='font-medium'>
												{selectedClass.skill_focus}
											</div>
										</div>
										<div className='flex gap-4 text-sm'>
											<div className='flex items-center gap-2'>
												<span>Membership Required:</span>
												<span
													className={
														selectedClass.requires_membership
															? 'text-green-600'
															: 'text-gray-600'
													}
												>
													{selectedClass.requires_membership ? 'Yes' : 'No'}
												</span>
											</div>
											<div className='flex items-center gap-2'>
												<span>Waitlist & Interest List Enabled:</span>
												<span
													className={
														selectedClass.waitlist_enabled
															? 'text-green-600'
															: 'text-gray-600'
													}
												>
													{selectedClass.waitlist_enabled ? 'Yes' : 'No'}
												</span>
											</div>
											<div className='flex items-center gap-2'>
												<span>Published:</span>
												<span
													className={
														selectedClass.is_published
															? 'text-green-600'
															: 'text-gray-600'
													}
												>
													{selectedClass.is_published ? 'Yes' : 'No'}
												</span>
											</div>
										</div>
										<button
											onClick={() => setShowModal(false)}
											className='w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors'
										>
											Close
										</button>
									</div>
								) : (
									<div>
										{/* Details Tab Content */}
										{(modalMode === 'create' || activeTab === 'details') && (
											<form
												onSubmit={handleSubmit}
												className='space-y-4'
											>
												<div className='grid grid-cols-2 gap-4'>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Class Name
														</label>
														<input
															type='text'
															value={formData.class_name}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	class_name: e.target.value,
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
															required
														/>
													</div>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Instructor
														</label>
														<input
															type='text'
															value={formData.instructor_name}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	instructor_name: e.target.value,
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
															required
														/>
													</div>
												</div>

												<div>
													<span className='block text-sm font-medium text-gray-700 mb-1'>Description</span>
													<RichTextEditor
														value={formData.description || ''}
														onChange={(html) => setFormData((prev) => ({ ...prev, description: html }))}
														label='Class description'
														placeholder='What the class covers, who it suits…'
													/>
													<p
														className={`mt-1 text-xs text-right ${
															descriptionLength > CLASS_DESCRIPTION_MAX
																? 'text-red-700 font-medium'
																: descriptionLength > CLASS_DESCRIPTION_MAX * 0.9
																? 'text-amber-700'
																: 'text-gray-500'
														}`}
													>
														{descriptionLength.toLocaleString()} / {CLASS_DESCRIPTION_MAX.toLocaleString()} characters.
														Longer write-ups fit in the syllabus.
													</p>
												</div>

												<div>
													<label className='block text-sm font-medium text-gray-700 mb-1'>
														Video Embed URL (Optional)
													</label>
													<input
														type='url'
														value={formData.video_embed_url}
														onChange={(e) =>
															setFormData((prev) => ({
																...prev,
																video_embed_url: e.target.value,
															}))
														}
														placeholder='https://www.youtube.com/embed/...'
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
													/>
													<p className='text-xs text-gray-500 mt-1'>
														Enter a YouTube or Vimeo embed URL to display a video for this class
													</p>
												</div>

												<div className='grid grid-cols-2 gap-4'>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Location
														</label>
														<input
															type='text'
															value={formData.location}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	location: e.target.value,
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
															required
														/>
													</div>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Class Type
														</label>
														<select
															value={formData.class_type}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	class_type: e.target.value as any,
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
															required
														>
															{classTypeOptions.map((option) => (
																<option
																	key={option.value}
																	value={option.value}
																>
																	{option.label}
																</option>
															))}
														</select>
													</div>
												</div>

												<div>
													<label className='block text-sm font-medium text-gray-700 mb-1'>
														Skill Focus
													</label>
													<input
														type='text'
														value={formData.skill_focus}
														onChange={(e) =>
															setFormData((prev) => ({
																...prev,
																skill_focus: e.target.value,
															}))
														}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
														placeholder='e.g., Wing Chun Forms, Combat Applications, Conditioning'
														required
													/>
												</div>

												{/* Sessions Management */}
												<div className='space-y-4'>
													<div className='flex items-center justify-between'>
														<label className='block text-sm font-medium text-gray-700'>
															Class Sessions
														</label>
														<button
															type='button'
															onClick={() => {
																setFormData((prev) => ({
																	...prev,
																	sessions: [
																		...(prev.sessions || []),
																		{
																			day_of_week: 'monday',
																			start_time: '',
																			end_time: '',
																		},
																	],
																}));
															}}
															className='px-3 py-1 text-sm btn-primary rounded-lg flex items-center gap-1'
														>
															<Plus className='w-4 h-4' />
															Add Session
														</button>
													</div>

													{formData.sessions?.map((session, index) => (
														<div
															key={index}
															className='grid grid-cols-4 gap-3 p-3 border border-gray-200 rounded-lg bg-gray-50'
														>
															<div>
																<label className='block text-xs font-medium text-gray-600 mb-1'>
																	Day
																</label>
																<select
																	value={session.day_of_week}
																	onChange={(e) => {
																		const newSessions = [
																			...(formData.sessions || []),
																		];
																		newSessions[index] = {
																			...newSessions[index],
																			day_of_week: e.target
																				.value as ClassSession['day_of_week'],
																		};
																		setFormData((prev) => ({
																			...prev,
																			sessions: newSessions,
																		}));
																	}}
																	className='w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500'
																	required
																>
																	{dayOptions.map((option) => (
																		<option
																			key={option.value}
																			value={option.value}
																		>
																			{option.label}
																		</option>
																	))}
																</select>
															</div>
															<div>
																<label className='block text-xs font-medium text-gray-600 mb-1'>
																	Start Time
																</label>
																<input
																	type='time'
																	value={session.start_time}
																	onChange={(e) => {
																		const newSessions = [
																			...(formData.sessions || []),
																		];
																		newSessions[index] = {
																			...newSessions[index],
																			start_time: e.target.value,
																		};
																		setFormData((prev) => ({
																			...prev,
																			sessions: newSessions,
																		}));
																	}}
																	className='w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500'
																	required
																/>
															</div>
															<div>
																<label className='block text-xs font-medium text-gray-600 mb-1'>
																	End Time
																</label>
																<input
																	type='time'
																	value={session.end_time}
																	onChange={(e) => {
																		const newSessions = [
																			...(formData.sessions || []),
																		];
																		newSessions[index] = {
																			...newSessions[index],
																			end_time: e.target.value,
																		};
																		setFormData((prev) => ({
																			...prev,
																			sessions: newSessions,
																		}));
																	}}
																	className='w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500'
																	required
																/>
															</div>
															<div className='flex items-end'>
																{formData.sessions &&
																	formData.sessions.length > 1 && (
																		<button
																			type='button'
																			onClick={() => {
																				const newSessions =
																					formData.sessions?.filter(
																						(_, i) => i !== index
																					);
																				setFormData((prev) => ({
																					...prev,
																					sessions: newSessions,
																				}));
																			}}
																			className='px-2 py-1 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded'
																		>
																			<Trash2 className='w-4 h-4' />
																		</button>
																	)}
															</div>
														</div>
													))}
												</div>

												<div className='grid grid-cols-3 gap-4'>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Duration (min)
														</label>
														<input
															type='number'
															min='15'
															max='300'
															value={formData.class_duration}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	class_duration: parseInt(e.target.value),
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
															required
														/>
													</div>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Max Capacity
														</label>
														<input
															type='number'
															min='1'
															max='100'
															value={formData.max_capacity}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	max_capacity: parseInt(e.target.value),
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
															required
														/>
													</div>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Price ($)
														</label>
														<input
															type='number'
															min='0'
															step='0.01'
															value={formData.price}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	price: parseFloat(e.target.value),
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
															required
														/>
													</div>
													<div>
														<label className='block text-sm font-medium text-gray-700 mb-1'>
															Billed
														</label>
														<select
															value={formData.billing_period || 'month'}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	billing_period: e.target.value as BillingPeriod,
																}))
															}
															className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
														>
															{(Object.keys(BILLING_PERIOD_LABELS) as BillingPeriod[]).map((period) => (
																<option key={period} value={period}>
																	{BILLING_PERIOD_LABELS[period]}
																</option>
															))}
														</select>
													</div>
												</div>

												<div>
													<label className='block text-sm font-medium text-gray-700 mb-1'>
														Age Restrictions
													</label>
													<input
														type='text'
														value={formData.age_restrictions}
														onChange={(e) =>
															setFormData((prev) => ({
																...prev,
																age_restrictions: e.target.value,
															}))
														}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
														placeholder='e.g., All ages, 18+, 16+'
													/>
												</div>

												<div className='flex gap-6'>
													<label className='flex items-center gap-2'>
														<input
															type='checkbox'
															checked={formData.requires_membership}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	requires_membership: e.target.checked,
																}))
															}
															className='w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500'
														/>
														<span className='text-sm text-gray-700'>
															Requires Membership
														</span>
													</label>
													<label className='flex items-center gap-2'>
														<input
															type='checkbox'
															checked={formData.waitlist_enabled}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	waitlist_enabled: e.target.checked,
																}))
															}
															className='w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500'
														/>
														<span className='text-sm text-gray-700'>
															Enable Waitlist & Interest List
														</span>
													</label>
													<label className='flex items-center gap-2'>
														<input
															type='checkbox'
															checked={formData.is_published}
															onChange={(e) =>
																setFormData((prev) => ({
																	...prev,
																	is_published: e.target.checked,
																}))
															}
															className='w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500'
														/>
														<span className='text-sm text-gray-700'>
															Publish Immediately
														</span>
													</label>
												</div>

												<div className='flex gap-3 pt-4'>
													<button
														type='button'
														onClick={() => setShowModal(false)}
														className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
													>
														Cancel
													</button>
													<button
														type='submit'
														disabled={loading}
														className='flex-1 px-4 py-2 btn-primary rounded-lg disabled:opacity-50 transition-colors'
													>
														{loading
															? 'Saving...'
															: modalMode === 'create'
															? 'Create Class'
															: 'Update Class'}
													</button>
												</div>
											</form>
										)}

										{/* Enrollments Tab Content */}
										{modalMode === 'edit' && activeTab === 'enrollments' && (
											<div className='space-y-4'>
												<div className='flex items-center justify-between'>
													<h4 className='text-lg font-semibold text-gray-900'>
														Class Enrollments
													</h4>
													<div className='flex items-center gap-3'>
														<div className='text-sm text-gray-500'>
															{enrollments.length} of{' '}
															{selectedClass?.max_capacity} enrolled
														</div>
														<div className='flex items-center gap-2'>
															{selectedClass?.waitlist_enabled && (
																<>
																	<button
																		type='button'
																		onClick={() => {/* TODO: Show waitlist modal */}}
																		className='flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 text-sm rounded-lg hover:bg-green-200 transition-colors'
																	>
																		<List className='w-4 h-4' />
																		View Waitlist
																	</button>
																	<button
																		type='button'
																		onClick={() => {/* TODO: Show interest list modal */}}
																		className='flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-700 text-sm rounded-lg hover:bg-purple-200 transition-colors'
																	>
																		<Heart className='w-4 h-4' />
																		View Interest List
																	</button>
																</>
															)}
															<button
																type='button'
																onClick={() => setShowAddStudentModal(true)}
																className='flex items-center gap-2 px-3 py-1 btn-primary text-sm rounded-lg transition-colors'
															>
																<Plus className='w-4 h-4' />
																Add Student
															</button>
														</div>
													</div>
												</div>

												{loadingEnrollments ? (
													<div className='text-center py-8'>
														<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto'></div>
														<p className='text-gray-500 mt-2'>
															Loading enrollments...
														</p>
													</div>
												) : enrollments.length === 0 ? (
													<div className='text-center py-8'>
														<Users className='h-12 w-12 text-gray-300 mx-auto mb-4' />
														<h3 className='text-lg font-medium text-gray-900 mb-2'>
															No Enrollments Yet
														</h3>
														<p className='text-gray-500'>
															Students will appear here when they enroll in this
															class.
														</p>
													</div>
												) : (
													<div className='space-y-3 max-h-96 overflow-y-auto'>
														{enrollments.map((enrollment) => (
															<div
																key={enrollment.id}
																className='flex items-center justify-between p-4 bg-gray-50 rounded-lg'
															>
																<div className='flex-1'>
																	<div className='flex items-center gap-3'>
																		<div className='w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center'>
																			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-primary-600">
																				<path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
																			</svg>
																		</div>
																		<div>
																			<p className='font-medium text-gray-900'>
																				{enrollment.user_name || 'Unknown User'}
																			</p>
																			<p className='text-sm text-gray-500'>
																				{enrollment.user_email}
																			</p>
																		</div>
																	</div>
																</div>
																<div className='text-right'>
																	<div className='flex items-center gap-2'>
																		<span
																			className={`px-2 py-1 text-xs rounded-full ${
																				enrollment.status === 'enrolled'
																					? 'bg-green-100 text-green-800'
																					: enrollment.status === 'dropped'
																					? 'bg-red-100 text-red-800'
																					: 'bg-gray-100 text-gray-800'
																			}`}
																		>
																			{enrollment.status}
																		</span>
																		{enrollment.status === 'enrolled' && (
																			<button
																				type='button'
																				onClick={() =>
																					handleRemoveUser(enrollment.user_id)
																				}
																				className='p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors'
																				title='Remove from class'
																			>
																				<Trash2 className='w-4 h-4' />
																			</button>
																		)}
																	</div>
																	<p className='text-xs text-gray-500 mt-1'>
																		Enrolled:{' '}
																		{new Date(
																			enrollment.enrolled_at
																		).toLocaleDateString()}
																	</p>
																</div>
															</div>
														))}
													</div>
												)}

												<div className='pt-4 border-t border-gray-200'>
													<button
														type='button'
														onClick={() => setShowModal(false)}
														className='w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors'
													>
														Close
													</button>
												</div>
											</div>
										)}
									</div>
								)}
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Add Student Modal */}
			<AnimatePresence>
				{showAddStudentModal && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
						onClick={(e) => {
							if (e.target === e.currentTarget) setShowAddStudentModal(false);
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-xl shadow-2xl w-full max-w-md'
						>
							<div className='p-6'>
								<h3 className='text-xl font-bold text-gray-900 mb-4'>
									Add Student to Class
								</h3>

								<form
									className='space-y-4'
									onSubmit={(e) => {
										e.preventDefault();
										handleAddStudent();
									}}
								>
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-1'>
											Student Name *
										</label>
										<input
											type='text'
											value={studentFormData.name}
											onChange={(e) =>
												setStudentFormData((prev) => ({
													...prev,
													name: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
											placeholder='Enter student full name'
											required
										/>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-1'>
											Email Address *
										</label>
										<input
											type='email'
											value={studentFormData.email}
											onChange={(e) =>
												setStudentFormData((prev) => ({
													...prev,
													email: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
											placeholder='student@example.com'
											required
										/>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-1'>
											Phone Number
										</label>
										<input
											type='tel'
											value={studentFormData.phone}
											onChange={(e) =>
												setStudentFormData((prev) => ({
													...prev,
													phone: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
											placeholder='(555) 123-4567'
										/>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-1'>
											Notes
										</label>
										<textarea
											value={studentFormData.notes}
											onChange={(e) =>
												setStudentFormData((prev) => ({
													...prev,
													notes: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
											placeholder='Any additional notes about the student...'
											rows={3}
										/>
									</div>

									<div className='flex gap-3 pt-4'>
										<button
											type='button'
											onClick={() => {
												setShowAddStudentModal(false);
												setStudentFormData({
													name: '',
													email: '',
													phone: '',
													notes: '',
												});
											}}
											className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
										>
											Cancel
										</button>
										<button
											type='submit'
											disabled={
												!studentFormData.name ||
												!studentFormData.email ||
												enrollingStudent
											}
											className='flex-1 px-4 py-2 btn-primary rounded-lg disabled:opacity-50 transition-colors'
										>
											{enrollingStudent ? 'Adding...' : 'Add Student'}
										</button>
									</div>
								</form>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			<AnimatePresence>
				{docEditing && (
					<ClassDocumentModal
						classItem={docEditing.classItem}
						doc={docEditing.doc}
						onClose={() => setDocEditing(null)}
						onSaved={(html, updatedAt) => updateDocLocally(docEditing.classItem.id, docEditing.doc, html, updatedAt)}
					/>
				)}
			</AnimatePresence>

			<ConfirmDialog
				isOpen={Boolean(docToDelete)}
				title={`Delete ${docToDelete?.doc.name ?? ''}`}
				message={`Delete the ${docToDelete?.doc.name} for "${docToDelete?.classItem.class_name}"? Its link comes off the class card (with neither document, the card shows its description again). This can't be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteDoc}
				onCancel={() => setDocToDelete(null)}
			/>

			{/* Delete Confirmation Dialog */}
			<ConfirmDialog
				isOpen={showDeleteDialog}
				title='Delete Class'
				message={`Are you sure you want to delete the class "${classToDelete?.class_name}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteClass}
				onCancel={() => {
					setShowDeleteDialog(false);
					setClassToDelete(null);
				}}
			/>
		</div>
	);
};

export default ClassManagement;
