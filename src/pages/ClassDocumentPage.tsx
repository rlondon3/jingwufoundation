import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, FileText, MapPin, Star } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { classDocumentSeo, notFoundSeo } from '../seo/routes';
import { CLASS_DOCUMENTS, ClassDocumentKind, classDocument, classDocumentPath } from '../utils/classDocuments';
import classService, { Class } from '../services/classService';
import { sortedSessions } from '../utils/classes';

const time = (t?: string | null) => {
	const m = /^(\d{1,2}):(\d{2})/.exec(t ?? '');
	if (!m) return '';
	const h = Number(m[1]);
	return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
};

const dayName = (d?: string | null) => (d ? d[0].toUpperCase() + d.slice(1).toLowerCase() + 's' : '');

/**
 * Public page for an in-person class's syllabus or grading rubric, linked
 * from its card on the Classes page. The HTML is cleaned by the server when
 * it's saved.
 */
const ClassDocumentPage: React.FC<{ kind: ClassDocumentKind }> = ({ kind }) => {
	const doc = classDocument(kind)!;
	const { id } = useParams();
	const [classItem, setClassItem] = useState<Class | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;
		const classId = Number(id);
		if (!classId) {
			setLoading(false);
			return;
		}
		classService
			.getClass(classId)
			.then((k) => {
				if (!cancelled) setClassItem(k?.[doc.column] ? k : null);
			})
			.catch(() => {
				if (!cancelled) setClassItem(null);
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [id, doc.column]);

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-secondary-500'></div>
			</div>
		);
	}

	const html = classItem?.[doc.column];
	const updatedAt = classItem?.[`${doc.column}_updated_at`];
	if (!classItem || !html) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center px-4'>
				<Seo data={notFoundSeo()} />
				<div className='text-center'>
					<p className='text-gray-700 mb-4'>This {doc.name} isn't available.</p>
					<Link to='/classes' className='btn-primary inline-flex items-center px-5 py-2.5 rounded-lg font-medium'>
						See all classes & courses
					</Link>
				</div>
			</div>
		);
	}

	// Older classes have one day on the class itself instead of sessions
	const sessions = sortedSessions(
		classItem.sessions?.length
			? classItem.sessions
			: classItem.day_of_week
			? [{ day_of_week: classItem.day_of_week, start_time: classItem.start_time || '', end_time: classItem.end_time || '' }]
			: []
	);

	return (
		<div className='min-h-screen bg-gray-50 pt-16'>
			<Seo data={classDocumentSeo(classItem, doc)} />

			<div className='bg-white border-b border-gray-200'>
				<div className='max-w-4xl mx-auto px-4 py-4'>
					<Link to='/classes' className='inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors'>
						<ArrowLeft className='w-5 h-5 mr-2' />
						All classes & courses
					</Link>
				</div>
			</div>

			<motion.main
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
				className='max-w-4xl mx-auto px-4 py-10'
			>
				<p className='text-sm font-medium text-secondary-600 uppercase tracking-wide'>Class {doc.name}</p>
				<h1 className='text-3xl font-bold text-gray-900 mt-1 mb-4'>{classItem.class_name}</h1>

				<div className='flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-700 mb-8'>
					{classItem.location && (
						<span className='inline-flex items-center gap-1.5'>
							<MapPin className='w-4 h-4 text-gray-500' />
							{classItem.location}
						</span>
					)}
					{classItem.instructor_name && (
						<span className='inline-flex items-center gap-1.5'>
							<Star className='w-4 h-4 text-gray-500' />
							{classItem.instructor_name}
						</span>
					)}
					{sessions.length > 0 && (
						<span className='inline-flex items-center gap-1.5'>
							<Calendar className='w-4 h-4 text-gray-500' />
							{sessions.map((s) => `${dayName(s.day_of_week)} ${time(s.start_time)}–${time(s.end_time)}`).join('; ')}
							<span className='text-gray-500'>(Pacific Time)</span>
						</span>
					)}
				</div>

				<article
					className='article-content overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8'
					// Cleaned by the server when saved (only formatting, links and videos)
					dangerouslySetInnerHTML={{ __html: html }}
				/>

				{updatedAt && (
					<p className='text-xs text-gray-500 mt-3'>Last updated {new Date(updatedAt).toLocaleDateString()}</p>
				)}

				{/* The class's other document(s) */}
				{CLASS_DOCUMENTS.filter((d) => d.kind !== kind && classItem[d.column]).map((d) => (
					<Link
						key={d.kind}
						to={classDocumentPath(classItem.id, d.kind)}
						className='mt-6 inline-flex items-center gap-2 font-medium text-sm text-secondary-600 hover:text-secondary-700 underline underline-offset-2'
					>
						<FileText className='w-4 h-4' />
						{d.linkText} for this class
					</Link>
				))}

				<div className='mt-8'>
					<Link to='/classes' className='btn-primary inline-flex items-center px-5 py-2.5 rounded-lg font-medium'>
						See class times and sign up
					</Link>
				</div>
			</motion.main>
		</div>
	);
};

export default ClassDocumentPage;
