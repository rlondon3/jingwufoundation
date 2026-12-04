import React, { useState, useRef, useEffect } from 'react';
import {
	SortableContext,
	useSortable,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
	GripVertical,
	ChevronDown,
	ChevronRight,
	Plus,
	Trash2,
	Video,
	FileText,
	HelpCircle,
} from 'lucide-react';
import type { Module, Lesson } from '../../types';
import LessonEditor from './LessonEditor';
import courseService from '../../services/courseService';

interface SortableModuleProps {
	module: Module;
	courseId: string;
	onUpdate: (moduleId: string, updates: Partial<Module>) => void;
	onDelete: (moduleId: string) => void;
	onAddLesson: (moduleId: string, type: Lesson['type']) => void;
	onUpdateLesson: (
		moduleId: string,
		lessonId: string,
		updates: Partial<Lesson>
	) => void;
	onDeleteLesson: (moduleId: string, lessonId: string) => void;
	/**
	 * While a lesson from another module is dragged over this one: the index
	 * it would land at (shown as a line). null otherwise.
	 */
	dropIndex?: number | null;
}

/** Drag ids are prefixed: modules and lessons share one drag area on the page */
export const moduleDragId = (id: string) => `module:${id}`;
export const lessonDragId = (id: string) => `lesson:${id}`;
export type DragData =
	| { type: 'module'; moduleId: string }
	| { type: 'lesson'; moduleId: string; lessonId: string };

const DropLine = () => (
	<div className='h-1 rounded-full bg-secondary-500' aria-hidden='true' />
);

interface SortableLessonProps {
	lesson: Lesson;
	moduleId: string;
	onClick: () => void;
	onDelete: () => void;
}

const SortableLesson = ({ lesson, moduleId, onClick, onDelete }: SortableLessonProps) => {
	const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
		useSortable({
			id: lessonDragId(lesson.id),
			data: { type: 'lesson', moduleId, lessonId: lesson.id } satisfies DragData,
		});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={`flex items-center gap-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors ${
				isDragging ? 'opacity-40' : ''
			}`}
		>
			<button
				type='button'
				{...attributes}
				{...listeners}
				className='pl-3 py-3 cursor-grab active:cursor-grabbing touch-none'
				aria-label={`Drag to reorder or move ${lesson.title}`}
				title='Drag to reorder, or into another module'
			>
				<GripVertical className='w-4 h-4 text-gray-400' />
			</button>
			<button
				type='button'
				onClick={onClick}
				className='flex-1 flex items-center gap-4 py-3 min-w-0'
			>
				{lesson.type === 'video' && <Video className='w-5 h-5 text-blue-500' />}
				{lesson.type === 'article' && (
					<FileText className='w-5 h-5 text-green-500' />
				)}
				{lesson.type === 'quiz' && (
					<HelpCircle className='w-5 h-5 text-purple-500' />
				)}

				<span className='flex-1 text-left'>{lesson.title}</span>
				{lesson.type === 'video' && lesson.duration && (
					<span className='text-sm text-gray-500'>{lesson.duration}</span>
				)}
			</button>
			<button
				type='button'
				onClick={onDelete}
				className='pr-3 py-3 text-gray-400 hover:text-red-500 transition-colors'
				aria-label={`Delete ${lesson.title}`}
			>
				<Trash2 className='w-4 h-4' />
			</button>
		</div>
	);
};

const SortableModule = ({
	module,
	courseId,
	onUpdate,
	onDelete,
	onAddLesson,
	onUpdateLesson,
	onDeleteLesson,
	dropIndex = null,
}: SortableModuleProps) => {
	const [isExpanded, setIsExpanded] = useState(true);
	const [isEditing, setIsEditing] = useState(false);
	const [showAddMenu, setShowAddMenu] = useState(false);
	const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
	const [title, setTitle] = useState(module.title);
	const dropdownRef = useRef<HTMLDivElement>(null);

	const { attributes, listeners, setNodeRef, transform, transition } =
		useSortable({
			id: moduleDragId(module.id),
			data: { type: 'module', moduleId: module.id } satisfies DragData,
		});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(event.target as Node)
			) {
				setShowAddMenu(false);
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	const handleTitleClick = () => {
		if (!isEditing) setIsExpanded(!isExpanded);
	};

	const handleTitleDoubleClick = (e: React.MouseEvent) => {
		e.stopPropagation();
		setIsEditing(true);
	};

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setTitle(e.target.value);
	};

	const handleSave = async () => {
		try {
			// Prepare module updates for API call with all required fields
			const updates = {
				course_id: parseInt(courseId), // Required by backend validation
				title,
				description: module.description || '', // Keep existing description
				order_sequence: 1, // TODO: This should be managed properly
			};

			// Call the API to update the module
			await courseService.updateModule(module.id, updates);

			// Call parent onUpdate to update local state
			onUpdate(module.id, { title });

			setIsEditing(false);
		} catch (error) {
			console.error('Error saving module:', error);
			alert('Failed to save module. Please try again.');
			// Reset title to original value on error
			setTitle(module.title);
			setIsEditing(false);
		}
	};

	const handleLessonClick = (lesson: Lesson) => {
		setEditingLesson(lesson);
	};

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={`bg-white rounded-lg border overflow-visible transition-shadow ${
				dropIndex !== null
					? 'border-secondary-500 ring-2 ring-secondary-500'
					: 'border-gray-200'
			}`}
		>
			<div className='flex items-center p-4 gap-4'>
				<button
					{...attributes}
					{...listeners}
				>
					<GripVertical className='w-5 h-5 text-gray-400' />
				</button>

				<div
					onClick={handleTitleClick}
					className='flex-1 cursor-pointer'
				>
					{isEditing ? (
						<div
							className='flex items-center gap-2'
							onClick={(e) => e.stopPropagation()}
						>
							{isExpanded ? (
								<ChevronDown className='w-5 h-5' />
							) : (
								<ChevronRight className='w-5 h-5' />
							)}
							<input
								type='text'
								value={title}
								onChange={handleChange}
								onBlur={handleSave}
								onKeyDown={(e) => {
									if (e.key === 'Enter') {
										e.preventDefault();
										handleSave();
									}
									if (e.key === 'Escape') {
										e.preventDefault();
										setTitle(module.title);
										setIsEditing(false);
									}
								}}
								className='flex-1 px-2 py-1 border border-gray-300 rounded font-medium'
								autoFocus
								onClick={(e) => e.stopPropagation()}
							/>
						</div>
					) : (
						<div
							className='flex items-center gap-2'
							onDoubleClick={handleTitleDoubleClick}
						>
							{isExpanded ? (
								<ChevronDown className='w-5 h-5' />
							) : (
								<ChevronRight className='w-5 h-5' />
							)}
							<h3 className='font-medium'>{title}</h3>
							{!isExpanded && dropIndex !== null && (
								<span className='text-sm text-secondary-600'>
									Drop to add at the end
								</span>
							)}
						</div>
					)}
				</div>

				<div className='flex items-center gap-2'>
					<div
						className='relative inline-block'
						ref={dropdownRef}
					>
						<button
							onClick={() => setShowAddMenu(!showAddMenu)}
							className='flex items-center gap-2 bg-gray-100 text-gray-700 px-3 py-1.5 rounded hover:bg-gray-200 transition-colors'
						>
							<Plus className='w-4 h-4' />
							Add Lesson
						</button>

						{showAddMenu && (
							<div className='absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-[100]'>
								<button
									onClick={() => {
										onAddLesson(module.id, 'video');
										setShowAddMenu(false);
									}}
									className='w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-left'
								>
									<Video className='w-4 h-4' />
									Video Lesson
								</button>
								<button
									onClick={() => {
										onAddLesson(module.id, 'article');
										setShowAddMenu(false);
									}}
									className='w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-left'
								>
									<FileText className='w-4 h-4' />
									Article
								</button>
								<button
									onClick={() => {
										onAddLesson(module.id, 'quiz');
										setShowAddMenu(false);
									}}
									className='w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-left'
								>
									<HelpCircle className='w-4 h-4' />
									Quiz
								</button>
							</div>
						)}
					</div>

					<button
						onClick={() => onDelete(module.id)}
						className='text-gray-400 hover:text-red-500 transition-colors'
					>
						<Trash2 className='w-5 h-5' />
					</button>
				</div>
			</div>

			{isExpanded && (
				<div className='border-t border-gray-200 p-4 space-y-3'>
					{/* Lessons (the drag area is the course editor's, so they can change module) */}
					<SortableContext
						items={module.lessons.map((l) => lessonDragId(l.id))}
						strategy={verticalListSortingStrategy}
					>
						{module.lessons.map((lesson, index) => (
							<React.Fragment key={lesson.id}>
								{dropIndex === index && <DropLine />}
								<SortableLesson
									lesson={lesson}
									moduleId={module.id}
									onClick={() => handleLessonClick(lesson)}
									onDelete={() => onDeleteLesson(module.id, lesson.id)}
								/>
							</React.Fragment>
						))}
						{dropIndex !== null && dropIndex >= module.lessons.length && <DropLine />}
					</SortableContext>
					{module.lessons.length === 0 && dropIndex === null && (
						<p className='text-sm text-gray-400'>
							No lessons yet. Add one, or drag a lesson here from another module.
						</p>
					)}
				</div>
			)}

			{editingLesson && (
				<LessonEditor
					lesson={editingLesson}
					moduleId={module.id}
					onUpdate={(updates) => {
						onUpdateLesson(module.id, editingLesson.id, updates);
					}}
					onClose={() => setEditingLesson(null)}
				/>
			)}
		</div>
	);
};

export default SortableModule;
