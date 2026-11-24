import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
	Plus,
	Edit,
	Trash2,
	Save,
	X,
	AlertTriangle,
	BarChart3,
	Settings,
	MessageSquare,
	Clock,
	Lock,
	Unlock,
	Quote
} from 'lucide-react';
import guidedFeedbackService, {
	GuidedFeedbackQuestion,
	GuidedFeedbackTrigger,
	FeedbackAnalytics
} from '../../services/guidedFeedbackService';
import { useToast } from '../../contexts/ToastContext';
import FeaturedFeedbackPicker from './FeaturedFeedbackPicker';

interface GuidedFeedbackManagerProps {
	courseId: number;
	courseName: string;
	onClose: () => void;
}

type TabType = 'questions' | 'triggers' | 'analytics' | 'quotes';

const GuidedFeedbackManager: React.FC<GuidedFeedbackManagerProps> = ({
	courseId,
	courseName,
	onClose
}) => {
	const { showToast } = useToast();
	const [activeTab, setActiveTab] = useState<TabType>('questions');
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);

	// Questions state
	const [questions, setQuestions] = useState<GuidedFeedbackQuestion[]>([]);
	const [editingQuestion, setEditingQuestion] = useState<GuidedFeedbackQuestion | null>(null);
	const [showQuestionForm, setShowQuestionForm] = useState(false);
	const [questionForm, setQuestionForm] = useState({
		question_text: '',
		question_type: 'text' as 'text' | 'yes_no',
		is_required: false,
		display_order: 1
	});

	// Triggers state  
	const [triggers, setTriggers] = useState<GuidedFeedbackTrigger[]>([]);
	const [editingTrigger, setEditingTrigger] = useState<GuidedFeedbackTrigger | null>(null);
	const [showTriggerForm, setShowTriggerForm] = useState(false);
	const [triggerForm, setTriggerForm] = useState({
		trigger_percentage: 50,
		is_blocking: false
	});

	// Analytics state
	const [analytics, setAnalytics] = useState<FeedbackAnalytics[]>([]);

	// Load data on mount and tab change
	useEffect(() => {
		loadData();
	}, [activeTab, courseId]);

	const loadData = async () => {
		setLoading(true);
		try {
			if (activeTab === 'questions') {
				const questionsData = await guidedFeedbackService.getCourseQuestions(courseId);
				setQuestions(questionsData);
			} else if (activeTab === 'triggers') {
				const triggersData = await guidedFeedbackService.getCourseTriggers(courseId);
				setTriggers(triggersData);
			} else if (activeTab === 'analytics') {
				const analyticsData = await guidedFeedbackService.getCourseResponseAnalytics(courseId);
				setAnalytics(analyticsData);
			}
		} catch (error) {
			console.error('Error loading data:', error);
			showToast('Failed to load data', 'error');
		} finally {
			setLoading(false);
		}
	};

	// Question handlers
	const handleCreateQuestion = async () => {
		setSaving(true);
		try {
			await guidedFeedbackService.createQuestion(courseId, questionForm);
			showToast('Question created successfully', 'success');
			setShowQuestionForm(false);
			resetQuestionForm();
			loadData();
		} catch (error) {
			console.error('Error creating question:', error);
			showToast('Failed to create question', 'error');
		} finally {
			setSaving(false);
		}
	};

	const handleUpdateQuestion = async () => {
		if (!editingQuestion) return;
		setSaving(true);
		try {
			await guidedFeedbackService.updateQuestion(editingQuestion.id, questionForm);
			showToast('Question updated successfully', 'success');
			setEditingQuestion(null);
			resetQuestionForm();
			loadData();
		} catch (error) {
			console.error('Error updating question:', error);
			showToast('Failed to update question', 'error');
		} finally {
			setSaving(false);
		}
	};

	const handleDeleteQuestion = async (questionId: number) => {
		if (!confirm('Are you sure you want to delete this question?')) return;
		try {
			await guidedFeedbackService.deleteQuestion(questionId);
			showToast('Question deleted successfully', 'success');
			loadData();
		} catch (error) {
			console.error('Error deleting question:', error);
			showToast('Failed to delete question', 'error');
		}
	};

	const resetQuestionForm = () => {
		setQuestionForm({
			question_text: '',
			question_type: 'text',
			is_required: false,
			display_order: questions.length + 1
		});
	};

	const startEditQuestion = (question: GuidedFeedbackQuestion) => {
		setEditingQuestion(question);
		setQuestionForm({
			question_text: question.question_text,
			question_type: question.question_type,
			is_required: question.is_required,
			display_order: question.display_order
		});
		setShowQuestionForm(true);
	};

	// Trigger handlers
	const handleCreateTrigger = async () => {
		setSaving(true);
		try {
			await guidedFeedbackService.createTrigger(courseId, triggerForm);
			showToast('Trigger created successfully', 'success');
			setShowTriggerForm(false);
			resetTriggerForm();
			loadData();
		} catch (error) {
			console.error('Error creating trigger:', error);
			showToast('Failed to create trigger', 'error');
		} finally {
			setSaving(false);
		}
	};

	const handleUpdateTrigger = async () => {
		if (!editingTrigger) return;
		setSaving(true);
		try {
			await guidedFeedbackService.updateTrigger(editingTrigger.id, triggerForm);
			showToast('Trigger updated successfully', 'success');
			setEditingTrigger(null);
			resetTriggerForm();
			loadData();
		} catch (error) {
			console.error('Error updating trigger:', error);
			showToast('Failed to update trigger', 'error');
		} finally {
			setSaving(false);
		}
	};

	const handleDeleteTrigger = async (triggerId: number) => {
		if (!confirm('Are you sure you want to delete this trigger?')) return;
		try {
			await guidedFeedbackService.deleteTrigger(triggerId);
			showToast('Trigger deleted successfully', 'success');
			loadData();
		} catch (error) {
			console.error('Error deleting trigger:', error);
			showToast('Failed to delete trigger', 'error');
		}
	};

	const resetTriggerForm = () => {
		setTriggerForm({
			trigger_percentage: 50,
			is_blocking: false
		});
	};

	const startEditTrigger = (trigger: GuidedFeedbackTrigger) => {
		setEditingTrigger(trigger);
		setTriggerForm({
			trigger_percentage: trigger.trigger_percentage,
			is_blocking: trigger.is_blocking
		});
		setShowTriggerForm(true);
	};

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
			onClick={(e) => e.target === e.currentTarget && onClose()}
		>
			<motion.div
				initial={{ scale: 0.95, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				exit={{ scale: 0.95, opacity: 0 }}
				className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden"
			>
				{/* Header */}
				<div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
					<div>
						<h2 className="text-2xl font-bold text-gray-900">Guided Feedback</h2>
						<p className="text-gray-600">{courseName}</p>
					</div>
					<button
						onClick={onClose}
						className="text-gray-400 hover:text-gray-600 transition-colors"
					>
						<X className="w-6 h-6" />
					</button>
				</div>

				{/* Tabs */}
				<div className="px-6 border-b border-gray-200">
					<nav className="flex space-x-8 overflow-x-auto">
						{([
							{ key: 'questions', label: 'Questions', icon: MessageSquare },
							{ key: 'triggers', label: 'Triggers', icon: Clock },
							{ key: 'analytics', label: 'Analytics', icon: BarChart3 },
							{ key: 'quotes', label: 'Course Page Quotes', icon: Quote }
						] as const).map(({ key, label, icon: Icon }) => (
							<button
								key={key}
								onClick={() => setActiveTab(key)}
								className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors flex items-center gap-2 ${
									activeTab === key
										? 'border-primary-500 text-primary-600'
										: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
								}`}
							>
								<Icon className="w-4 h-4" />
								{label}
							</button>
						))}
					</nav>
				</div>

				{/* Content */}
				<div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
					{/* Questions Tab */}
					{activeTab === 'questions' && (
						<div>
							<div className="flex justify-between items-center mb-6">
								<h3 className="text-lg font-semibold">Feedback Questions</h3>
								<button
									onClick={() => {
										setShowQuestionForm(true);
										resetQuestionForm();
									}}
									className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
								>
									<Plus className="w-4 h-4" />
									Add Question
								</button>
							</div>

							{loading ? (
								<div className="flex justify-center items-center h-32">
									<div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
								</div>
							) : (
								<div className="space-y-4">
									{questions.map((question) => (
										<div
											key={question.id}
											className="border border-gray-200 rounded-lg p-4"
										>
											<div className="flex justify-between items-start">
												<div className="flex-1">
													<div className="flex items-center gap-2 mb-2">
														<span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
															{question.question_type}
														</span>
														{question.is_required && (
															<span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded">
																Required
															</span>
														)}
														<span className="text-sm text-gray-500">
															Order: {question.display_order}
														</span>
													</div>
													<p className="text-gray-900 mb-2">{question.question_text}</p>
													<p className="text-sm text-gray-500">
														Version {question.version} • Created {new Date(question.created_at).toLocaleDateString()}
													</p>
												</div>
												<div className="flex items-center gap-2">
													<button
														onClick={() => startEditQuestion(question)}
														className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
													>
														<Edit className="w-4 h-4" />
													</button>
													<button
														onClick={() => handleDeleteQuestion(question.id)}
														className="p-2 text-gray-400 hover:text-red-600 transition-colors"
													>
														<Trash2 className="w-4 h-4" />
													</button>
												</div>
											</div>
										</div>
									))}
									{questions.length === 0 && (
										<div className="text-center py-8 text-gray-500">
											No questions created yet. Add your first feedback question to get started.
										</div>
									)}
								</div>
							)}

							{/* Question Form Modal */}
							<AnimatePresence>
								{showQuestionForm && (
									<motion.div
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										exit={{ opacity: 0 }}
										className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]"
										onClick={(e) => e.target === e.currentTarget && setShowQuestionForm(false)}
									>
										<motion.div
											initial={{ scale: 0.95 }}
											animate={{ scale: 1 }}
											exit={{ scale: 0.95 }}
											className="bg-white rounded-lg p-6 w-full max-w-md"
										>
											<h3 className="text-lg font-semibold mb-4">
												{editingQuestion ? 'Edit Question' : 'Add Question'}
											</h3>
											<div className="space-y-4">
												<div>
													<label className="block text-sm font-medium text-gray-700 mb-2">
														Question Text
													</label>
													<textarea
														value={questionForm.question_text}
														onChange={(e) => setQuestionForm(prev => ({
															...prev,
															question_text: e.target.value
														}))}
														className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
														rows={3}
														placeholder="Enter your feedback question..."
													/>
												</div>
												<div>
													<label className="block text-sm font-medium text-gray-700 mb-2">
														Question Type
													</label>
													<select
														value={questionForm.question_type}
														onChange={(e) => setQuestionForm(prev => ({
															...prev,
															question_type: e.target.value as 'text' | 'yes_no'
														}))}
														className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
													>
														<option value="text">Text Response</option>
														<option value="yes_no">Yes/No</option>
													</select>
												</div>
												<div>
													<label className="block text-sm font-medium text-gray-700 mb-2">
														Display Order
													</label>
													<input
														type="number"
														min="1"
														value={questionForm.display_order}
														onChange={(e) => setQuestionForm(prev => ({
															...prev,
															display_order: parseInt(e.target.value)
														}))}
														className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
													/>
												</div>
												<div className="flex items-center">
													<input
														type="checkbox"
														id="is_required"
														checked={questionForm.is_required}
														onChange={(e) => setQuestionForm(prev => ({
															...prev,
															is_required: e.target.checked
														}))}
														className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
													/>
													<label htmlFor="is_required" className="ml-2 block text-sm text-gray-900">
														Required question
													</label>
												</div>
											</div>
											<div className="flex gap-3 mt-6">
												<button
													onClick={() => setShowQuestionForm(false)}
													className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
												>
													Cancel
												</button>
												<button
													onClick={editingQuestion ? handleUpdateQuestion : handleCreateQuestion}
													disabled={saving || !questionForm.question_text.trim()}
													className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
												>
													{saving ? (
														<div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
													) : (
														<Save className="w-4 h-4" />
													)}
													{editingQuestion ? 'Update' : 'Create'}
												</button>
											</div>
										</motion.div>
									</motion.div>
								)}
							</AnimatePresence>
						</div>
					)}

					{/* Triggers Tab */}
					{activeTab === 'triggers' && (
						<div>
							<div className="flex justify-between items-center mb-6">
								<div>
									<h3 className="text-lg font-semibold">Feedback Triggers</h3>
									<p className="text-sm text-gray-600">
										Define when students will be prompted for feedback based on course progress
									</p>
								</div>
								<button
									onClick={() => {
										setShowTriggerForm(true);
										resetTriggerForm();
									}}
									className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
								>
									<Plus className="w-4 h-4" />
									Add Trigger
								</button>
							</div>

							{loading ? (
								<div className="flex justify-center items-center h-32">
									<div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
								</div>
							) : (
								<div className="space-y-4">
									{triggers.map((trigger) => (
										<div
											key={trigger.id}
											className="border border-gray-200 rounded-lg p-4"
										>
											<div className="flex justify-between items-center">
												<div className="flex items-center gap-4">
													<div className="flex items-center gap-2">
														<div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
															<span className="text-primary-600 font-semibold">
																{trigger.trigger_percentage}%
															</span>
														</div>
														<div>
															<p className="font-medium text-gray-900">
																Trigger at {trigger.trigger_percentage}% progress
															</p>
															<div className="flex items-center gap-2 mt-1">
																{trigger.is_blocking ? (
																	<>
																		<Lock className="w-4 h-4 text-red-500" />
																		<span className="text-sm text-red-600">
																			Blocks progress until completed
																		</span>
																	</>
																) : (
																	<>
																		<Unlock className="w-4 h-4 text-green-500" />
																		<span className="text-sm text-green-600">
																			Optional feedback
																		</span>
																	</>
																)}
															</div>
														</div>
													</div>
												</div>
												<div className="flex items-center gap-2">
													<button
														onClick={() => startEditTrigger(trigger)}
														className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
													>
														<Edit className="w-4 h-4" />
													</button>
													<button
														onClick={() => handleDeleteTrigger(trigger.id)}
														className="p-2 text-gray-400 hover:text-red-600 transition-colors"
													>
														<Trash2 className="w-4 h-4" />
													</button>
												</div>
											</div>
										</div>
									))}
									{triggers.length === 0 && (
										<div className="text-center py-8 text-gray-500">
											No triggers configured yet. Add trigger points to prompt for feedback at specific progress milestones.
										</div>
									)}
								</div>
							)}

							{/* Trigger Form Modal */}
							<AnimatePresence>
								{showTriggerForm && (
									<motion.div
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										exit={{ opacity: 0 }}
										className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]"
										onClick={(e) => e.target === e.currentTarget && setShowTriggerForm(false)}
									>
										<motion.div
											initial={{ scale: 0.95 }}
											animate={{ scale: 1 }}
											exit={{ scale: 0.95 }}
											className="bg-white rounded-lg p-6 w-full max-w-md"
										>
											<h3 className="text-lg font-semibold mb-4">
												{editingTrigger ? 'Edit Trigger' : 'Add Trigger'}
											</h3>
											<div className="space-y-4">
												<div>
													<label className="block text-sm font-medium text-gray-700 mb-2">
														Trigger at Progress Percentage
													</label>
													<input
														type="number"
														min="0"
														max="100"
														value={triggerForm.trigger_percentage}
														onChange={(e) => setTriggerForm(prev => ({
															...prev,
															trigger_percentage: parseInt(e.target.value)
														}))}
														className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
													/>
													<p className="text-sm text-gray-500 mt-1">
														Students will be prompted for feedback when they reach this progress percentage
													</p>
												</div>
												<div className="flex items-start">
													<input
														type="checkbox"
														id="is_blocking"
														checked={triggerForm.is_blocking}
														onChange={(e) => setTriggerForm(prev => ({
															...prev,
															is_blocking: e.target.checked
														}))}
														className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded mt-1"
													/>
													<div className="ml-2">
														<label htmlFor="is_blocking" className="block text-sm text-gray-900">
															Block course progression
														</label>
														<p className="text-sm text-gray-500">
															If checked, students must complete the feedback before continuing
														</p>
													</div>
												</div>
											</div>
											<div className="flex gap-3 mt-6">
												<button
													onClick={() => setShowTriggerForm(false)}
													className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
												>
													Cancel
												</button>
												<button
													onClick={editingTrigger ? handleUpdateTrigger : handleCreateTrigger}
													disabled={saving}
													className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
												>
													{saving ? (
														<div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
													) : (
														<Save className="w-4 h-4" />
													)}
													{editingTrigger ? 'Update' : 'Create'}
												</button>
											</div>
										</motion.div>
									</motion.div>
								)}
							</AnimatePresence>
						</div>
					)}

					{/* Course Page Quotes Tab (loads its own data) */}
					{activeTab === 'quotes' && <FeaturedFeedbackPicker courseId={courseId} />}

					{/* Analytics Tab */}
					{activeTab === 'analytics' && (
						<div>
							<h3 className="text-lg font-semibold mb-6">Feedback Analytics</h3>
							{loading ? (
								<div className="flex justify-center items-center h-32">
									<div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
								</div>
							) : (
								<div className="space-y-6">
									{analytics.map((item) => (
										<div key={item.question_id} className="border border-gray-200 rounded-lg p-6">
											<div className="mb-4">
												<h4 className="font-medium text-gray-900 mb-2">{item.question_text}</h4>
												<div className="flex items-center gap-4 text-sm text-gray-600">
													<span className="px-2 py-1 bg-gray-100 rounded">
														{item.question_type}
													</span>
													<span>{item.total_responses} responses</span>
												</div>
											</div>
											
											{item.question_type === 'yes_no' && item.boolean_stats && (
												<div className="space-y-2">
													<div className="flex justify-between text-sm">
														<span>Yes: {item.boolean_stats.yes}</span>
														<span>No: {item.boolean_stats.no}</span>
													</div>
													<div className="w-full bg-gray-200 rounded-full h-3">
														<div
															className="bg-green-500 h-3 rounded-full transition-all duration-300"
															style={{ width: `${item.boolean_stats.yes_percentage}%` }}
														></div>
													</div>
													<div className="text-center text-sm text-gray-600">
														{item.boolean_stats.yes_percentage}% Yes
													</div>
												</div>
											)}
											
											{item.question_type === 'text' && item.text_responses && (
												<div className="space-y-2">
													<h5 className="font-medium text-gray-700">Recent Responses:</h5>
													<div className="max-h-40 overflow-y-auto space-y-2">
														{item.text_responses.slice(0, 5).map((response, index) => (
															<div key={index} className="p-2 bg-gray-50 rounded text-sm">
																{response}
															</div>
														))}
													</div>
													{item.text_responses.length > 5 && (
														<p className="text-sm text-gray-500">
															... and {item.text_responses.length - 5} more responses
														</p>
													)}
												</div>
											)}
										</div>
									))}
									{analytics.length === 0 && (
										<div className="text-center py-8 text-gray-500">
											No feedback responses yet. Analytics will appear here once students start providing feedback.
										</div>
									)}
								</div>
							)}
						</div>
					)}
				</div>
			</motion.div>
		</motion.div>
	);
};

export default GuidedFeedbackManager;