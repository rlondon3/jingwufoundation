/**
 * Course addresses come from the title: /courses/energetic-seated-meditation.
 * The numbered address (/courses/5) redirects there. Renaming a course
 * changes its address; the numbered one keeps working.
 */
export const courseSlug = (title: string): string =>
	title
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');

export const coursePath = (course: { id: number | string; title: string }) =>
	`/courses/${courseSlug(course.title) || course.id}`;

/** The course in `courses` that a /courses/:param segment names, if any. */
export const findCourseByParam = <
	T extends { id: number | string; title: string },
>(
	courses: T[],
	param: string,
): T | undefined =>
	/^\d+$/.test(param)
		? courses.find((c) => String(c.id) === param)
		: courses.find((c) => courseSlug(c.title) === param);
