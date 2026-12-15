import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import RichTextEditor from '../common/LazyRichTextEditor';
import classService, { Class } from '../../services/classService';
import type { ClassDocumentDef } from '../../utils/classDocuments';
import { useToast } from '../../contexts/ToastContext';

interface ClassDocumentModalProps {
	classItem: Class;
	/** Syllabus or grading rubric */
	doc: ClassDocumentDef;
	onClose: () => void;
	/** After saving, with the cleaned HTML the server stored */
	onSaved: (html: string, updatedAt: string) => void;
}

/** Create or edit a class's syllabus or grading rubric in the text editor */
const ClassDocumentModal: React.FC<ClassDocumentModalProps> = ({ classItem, doc, onClose, onSaved }) => {
	const { showToast } = useToast();
	const original = classItem[doc.column] || '';
	const [html, setHtml] = useState(original);
	const [saving, setSaving] = useState(false);
	const creating = !original;
	const changed = html !== original;

	const save = async () => {
		setSaving(true);
		try {
			const saved = await classService.saveDocument(classItem.id, doc.kind, html);
			onSaved(saved.content, saved.updated_at);
			showToast(creating ? `${doc.label} added` : `${doc.label} saved`, 'success');
			onClose();
		} catch (error: any) {
			showToast(error?.response?.data?.error || `Failed to save the ${doc.name}`, 'error');
		} finally {
			setSaving(false);
		}
	};

	const close = () => {
		if (changed && !window.confirm(`Close without saving your changes to the ${doc.name}?`)) return;
		onClose();
	};

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
			onClick={(e) => {
				if (e.target === e.currentTarget) close();
			}}
		>
			<motion.div
				initial={{ scale: 0.95, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				exit={{ scale: 0.95, opacity: 0 }}
				role='dialog'
				aria-modal='true'
				aria-labelledby='class-document-title'
				className='bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col'
			>
				<div className='flex items-start justify-between gap-4 p-6 pb-3'>
					<div>
						<h3 id='class-document-title' className='text-xl font-bold text-gray-900'>
							{creating ? `Add ${doc.name}` : `Edit ${doc.name}`}
						</h3>
						<p className='text-sm text-gray-600'>
							{classItem.class_name}. Shown on its own page, linked from the class card on the Classes page.
						</p>
					</div>
					<button type='button' onClick={close} className='p-1 text-gray-500 hover:text-gray-800' aria-label='Close'>
						<X className='w-5 h-5' />
					</button>
				</div>
				<div className='px-6 overflow-y-auto flex-1'>
					<RichTextEditor value={html} onChange={setHtml} label={doc.label} placeholder={doc.placeholder} />
				</div>
				<div className='flex justify-end gap-2 p-6 pt-4'>
					<button type='button' onClick={close} className='px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50'>
						Cancel
					</button>
					<button
						type='button'
						onClick={save}
						disabled={saving || !html.trim() || !changed}
						className='px-4 py-2 btn-primary rounded-lg disabled:opacity-50'
					>
						{saving ? 'Saving…' : creating ? `Add ${doc.name}` : `Save ${doc.name}`}
					</button>
				</div>
			</motion.div>
		</motion.div>
	);
};

export default ClassDocumentModal;
