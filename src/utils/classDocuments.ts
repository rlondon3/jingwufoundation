/**
 * Formatted documents a class can have (the backend's CLASS_DOCUMENTS),
 * each edited in Class Management and shown on its own public page,
 * /classes/:id/<kind>, linked from the class card.
 */
export type ClassDocumentKind = 'syllabus' | 'grading-rubric';

export interface ClassDocumentDef {
	kind: ClassDocumentKind;
	/** Column on the class: the HTML, `${column}_updated_at`, and `has_${column}` in the public list */
	column: 'syllabus' | 'grading_rubric';
	/** "Syllabus" / "Grading rubric" */
	label: string;
	/** Lower case, for sentences */
	name: string;
	/** Link on the public class card */
	linkText: string;
	placeholder: string;
}

export const CLASS_DOCUMENTS: ClassDocumentDef[] = [
	{
		kind: 'syllabus',
		column: 'syllabus',
		label: 'Syllabus',
		name: 'syllabus',
		linkText: 'View syllabus',
		placeholder: 'Week by week, what students will learn, what to bring…',
	},
	{
		kind: 'grading-rubric',
		column: 'grading_rubric',
		label: 'Grading rubric',
		name: 'grading rubric',
		linkText: 'Grading rubric',
		placeholder: 'How students are assessed: criteria, levels, what each grade means…',
	},
];

export const classDocument = (kind: string) => CLASS_DOCUMENTS.find((d) => d.kind === kind);

export const classDocumentPath = (classId: number, kind: ClassDocumentKind) => `/classes/${classId}/${kind}`;
