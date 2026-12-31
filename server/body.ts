/**
 * Page content for the initial HTML of routes built from API data (articles,
 * publications, courses, classes). Crawlers that don't run JavaScript read
 * this; browsers that do never see it, because the app replaces it (see
 * SSR_STYLE). It mirrors the text of the React pages, not their look.
 */
import { htmlToText, stripDocumentHead } from '../src/seo/content';
import { toRichHtml } from '../src/utils/richText';
import { SIGNUPS_CLOSED_NOTE } from '../src/content/seriesPass';
import {
	PUBLICATION_FORMAT,
	publicationCompanion,
	publicationPath,
	publicationSearchTitle,
} from '../src/seo/publications';

const companionLink = (id: number) => {
	const c = publicationCompanion(id);
	return c ? `<p>Companion to the <a href="${esc(c.path)}">${esc(c.label)}</a>.</p>` : '';
};
import { coursePath } from '../src/seo/courses';
import { comingSoonLabel } from '../src/utils/releaseDate';
import { clip } from '../src/seo/routes';
import { IN_PERSON_AREAS, classPriceLabel, sortedSessions } from '../src/utils/classes';
import { CLASS_DOCUMENTS, classDocumentPath, type ClassDocumentDef } from '../src/utils/classDocuments';
import { MEDIA_CATEGORIES, mediaCategoryLabel, mediaVideoPath, videoWatchUrl } from '../src/content/media';
import { CHEN_LINEAGE_PATH, isSongStylePost } from '../src/content/songLineage';
import sanitizeHtml from 'sanitize-html';

const esc = (s: unknown) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');

/** Stored HTML without document chrome, styles, scripts or embeds. */
const contentHtml = (html: string) =>
	sanitizeHtml(stripDocumentHead(html), {
		// Every ordinary tag and attribute (formatting stays as written) except
		// what can run code: scripts, event handlers, javascript: links, embeds
		allowedTags: false,
		allowedAttributes: false,
		allowVulnerableTags: true,
		exclusiveFilter: (frame) =>
			/^(head|style|script|iframe|noscript|object|embed|form|base|meta|link|title)$/i.test(frame.tag),
		transformTags: {
			'*': (tagName, attribs) => ({
				tagName,
				attribs: Object.fromEntries(
					Object.entries(attribs).filter(
						([k, v]) =>
							!/^on/i.test(k) &&
							!(/^(href|src|xlink:href|action|formaction|srcset)$/i.test(k) && !/^\s*(https?:|mailto:|tel:|\/(?![/\\])|#)/i.test(v)),
					),
				),
			}),
		},
	}).replace(/<\/?(html|body)\b[^>]*>/gi, '');

/** Plain text with blank lines between paragraphs, as written in the admin. */
/** Web addresses in already-escaped text as links (same rule as LinkedText) */
const linkAddresses = (escaped: string) =>
	escaped.replace(/((?:https?:\/\/|www\.)[^\s<]+[^\s<.,;:!?)\]'"])/gi, (a) => {
		const href = /^www\./i.test(a) ? `https://${a}` : a;
		return `<a href="${href}">${a}</a>`;
	});

/** Paragraphs of plain text with its web addresses linked */
const linkedParagraphs = (text?: string | null) => linkAddresses(paragraphs(text));

const paragraphs = (text?: string | null) =>
	String(text ?? '')
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean)
		.map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
		.join('');

const date = (iso?: string | null) =>
	iso
		? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
		: '';

const money = (price: unknown) => (Number(price) > 0 ? `$${Number(price).toFixed(2)}` : 'Free');

const page = (inner: string) => `<main class="max-w-4xl mx-auto px-4 py-12">${inner}</main>`;

/**
 * Hides the server-rendered copy in browsers that run JavaScript (the app
 * draws the page itself a moment later); shown where scripts are off.
 */
export const SSR_STYLE =
	'<style>[data-ssr]{visibility:hidden}</style><noscript><style>[data-ssr]{visibility:visible}</style></noscript>';

/** Put `body` inside <div id="root"> of the built index.html. */
export const injectBody = (template: string, body: string): string =>
	template
		.replace('</head>', () => `${SSR_STYLE}</head>`)
		.replace('<div id="root"></div>', () => `<div id="root"><div data-ssr>${body}</div></div>`);

// ---------------------------------------------------------------------------
// E-Learning
// ---------------------------------------------------------------------------

export interface ElearningOffer {
	available: boolean;
	price_cents: number;
	yearly_available: boolean;
	yearly_price_cents: number;
}
export interface PlatformReviewBody {
	name: string;
	location: string | null;
	rating: number | null;
	text: string;
	created_at: string;
}

const cents = (c: number) => `$${(c / 100).toFixed(c % 100 === 0 ? 0 : 2)}`;

export const elearningBody = (offer: ElearningOffer | null, reviews: PlatformReviewBody[]) =>
	page(`<h1 class="text-3xl font-bold text-gray-900">Jing Wu Pai E-Learning</h1>
<p>Train with us online. Start free, and open everything with the Series Pass.</p>
<h2>Traditional internal martial arts, taught online</h2>
<p>Learn Xingyiquan, Taijiquan and Neigong with Raphael Smith and the Jing Wu Foundation, wherever you are. Study at your own pace, and get real feedback from your instructor along the way.</p>
<ul><li>Structured courses, organized into modules and lessons</li><li>Video Series and playlists</li><li>The Jing Wu Pai ebooks, read online</li><li>Feedback from your instructor: questions and practice video reviews</li></ul>
<p><a href="/app/login">Sign in</a> · <a href="/app/login?signup">Sign up</a></p>
<section><h2>Free account</h2><p>No card needed.</p><ul><li>Free video playlists</li><li>The community</li><li>Our newsletter, with discounts and occasional giveaways*</li></ul></section>
${
	offer && offer.price_cents > 0
		? `<section><h2>Monthly Series Pass · ${cents(offer.price_cents)}/month</h2><ul><li>One Series of your choice, in full (switch once a month)</li><li>Series Pass articles, including up to two from each course</li><li>One Q&amp;A session a month</li><li>The first chapters of every ebook</li><li>One course of your choice, a module a month</li></ul></section>`
		: ''
}${
	offer && offer.yearly_price_cents > 0
		? `<section><h2>Yearly Series Pass · ${cents(offer.yearly_price_cents)}/year</h2><ul><li>Everything in Monthly</li><li>Every Series, in full</li><li>Every course, whole</li><li>Every ebook, in full</li><li>One video review a month</li></ul></section>`
		: ''
}
${offer && !offer.available && !offer.yearly_available ? `<p>${SIGNUPS_CLOSED_NOTE}</p>` : ''}
<p>*Giveaways are offered from time to time while available, one per person.</p>
${
	reviews.length
		? `<section><h2>What members say</h2>${reviews
				.map(
					(r) =>
						`<figure>${r.rating ? `<p>${r.rating} out of 5 stars</p>` : ''}<blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}${
							r.location ? ` · ${esc(r.location)}` : ''
						} · ${date(r.created_at)}</figcaption></figure>`
				)
				.join('')}</section>`
		: ''
}`);

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

export interface PostBody {
	title: string;
	slug: string;
	content?: string | null;
	excerpt?: string | null;
	author?: string | null;
	banner_image?: string | null;
	published_at?: string | null;
	created_at: string;
	tags?: string[] | null;
}

export const articleBody = (post: PostBody) =>
	page(`<article>
<nav><a href="/">Home</a> › <a href="/articles">Research &amp; Articles</a></nav>
<h1 class="text-3xl font-bold text-gray-900">${esc(post.title)}</h1>
<p class="text-gray-600">${post.author ? `By ${esc(post.author)} · ` : ''}${date(post.published_at || post.created_at)}</p>
${post.banner_image ? `<img src="${esc(post.banner_image)}" alt="${esc(post.title)}">` : ''}
${post.excerpt ? `<p><strong>${esc(post.excerpt)}</strong></p>` : ''}
<div class="prose prose-lg">${contentHtml(post.content || '')}</div>
${
	isSongStylePost(post)
		? `<p>See the <a href="/lineage">Song style Xingyiquan lineage</a> and the biography of <a href="/lineage/raphael-smith">Raphael &quot;Ralph&quot; Smith</a>.</p>`
		: ''
}
</article>
<p><a href="/articles">More research and articles</a></p>`);

export const articlesBody = (posts: PostBody[]) =>
	page(`<h1 class="text-3xl font-bold text-gray-900">Research &amp; Articles</h1>
<p>Technical articles and research from the Jing Wu Foundation on Xingyiquan, Taijiquan, Neigong, classical texts, internal force and martial arts pedagogy.</p>
<ul>${posts
		.map(
			(p) => `<li><article>
<h2><a href="/articles/${encodeURIComponent(p.slug)}">${esc(p.title)}</a></h2>
<p>${p.author ? `${esc(p.author)} · ` : ''}${date(p.published_at || p.created_at)}</p>
${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}
</article></li>`
		)
		.join('')}</ul>`);

// ---------------------------------------------------------------------------
// Publications
// ---------------------------------------------------------------------------

export interface PublicationBody {
	id: number;
	title: string;
	type: string;
	description?: string | null;
	author?: string | null;
	thumbnail?: string | null;
	price?: string | number | null;
}

export const publicationBody = (r: PublicationBody) =>
	page(`<article>
<nav><a href="/">Home</a> › <a href="/publications">Publications</a></nav>
<h1 class="text-3xl font-bold text-gray-900">${esc(r.title)}</h1>
${publicationSearchTitle(r.id) ? `<p>${esc(publicationSearchTitle(r.id))}</p>` : ''}
${r.author ? `<p>by ${esc(r.author)}</p>` : ''}
${r.thumbnail ? `<img src="${esc(r.thumbnail)}" alt="${esc(r.title)}">` : ''}
${paragraphs(r.description)}
${companionLink(r.id)}
<p><strong>${money(r.price)}</strong>, ${PUBLICATION_FORMAT} download, emailed after purchase.</p>
</article>
<p><a href="/publications">All publications</a></p>`);

export const publicationsBody = (resources: PublicationBody[]) =>
	page(`<h1 class="text-3xl font-bold text-gray-900">Publications</h1>
<h2>Books &amp; Manuals</h2>
<p>Researched and published by the Jing Wu Foundation, drawn from the lineages we preserve and teach.</p>
<ul>${resources
		.map(
			(r) => `<li><article>
<h3><a href="${publicationPath(r.id)}">${esc(r.title)}</a></h3>
${r.author ? `<p>by ${esc(r.author)}</p>` : ''}
${paragraphs(r.description)}
${companionLink(r.id)}
<p>${money(r.price)} · ${PUBLICATION_FORMAT} · <a href="${publicationPath(r.id)}">Buy</a> · <a href="${publicationPath(r.id)}">Read more</a></p>
</article></li>`
		)
		.join('')}</ul>`);

// ---------------------------------------------------------------------------
// Courses and classes
// ---------------------------------------------------------------------------

export interface CourseBody {
	id: number;
	title: string;
	is_published?: boolean | null;
	release_date?: string | null;
	description?: string | null;
	category?: string | null;
	instructor_name?: string | null;
	skill_level?: string | null;
	estimated_hours?: string | number | null;
	regular_price?: string | number | null;
	learning_objectives?: string | null;
	prerequisites?: string | null;
	modules?: { title: string; lessons?: ({ id: number | null; title: string | null } | null)[] }[];
}

const lines = (text?: string | null) =>
	String(text ?? '')
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean);

export interface FeedbackBody {
	heading?: string | null;
	questions: { question_text: string; responses: { text: string; name: string }[] }[];
}

export const courseBody = (c: CourseBody, feedback?: FeedbackBody | null) => {
	const objectives = lines(c.learning_objectives);
	const needs = lines(c.prerequisites);
	const modules = c.modules ?? [];
	return page(`<article>
<nav><a href="/">Home</a> › <a href="/classes">Classes &amp; Courses</a></nav>
<p>Online course${c.category ? ` · ${esc(c.category)}` : ''}</p>
<h1 class="text-3xl font-bold text-gray-900">${esc(c.title)}</h1>
${c.instructor_name ? `<p>Taught by ${esc(c.instructor_name)}</p>` : ''}
<p><strong>${money(c.regular_price)}</strong>${c.skill_level ? ` · ${esc(c.skill_level)} level` : ''}${Number(c.estimated_hours) ? ` · ${Number(c.estimated_hours)} hours` : ''} · ${
	c.is_published ? `<a href="/app/courses?enroll=${c.id}">Enroll</a>` : comingSoonLabel(c.release_date)
}</p>
<section>${
	htmlToText(c.description || '') ? contentHtml(c.description || '') : '<p>This course page is under construction.</p>'
}</section>
${objectives.length ? `<section><h2>What you'll learn</h2><ul>${objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></section>` : ''}
${
	modules.length
		? `<section><h2>Course outline</h2><ol>${modules
				.map((m) => {
					const ls = (m.lessons ?? []).filter((l) => l && l.id != null && l.title);
					return `<li><h3>${esc(m.title)}</h3>${ls.length ? `<ul>${ls.map((l) => `<li>${esc(l!.title)}</li>`).join('')}</ul>` : ''}</li>`;
				})
				.join('')}</ol></section>`
		: ''
}
${
	feedback?.questions.length
		? `<section><h2>${esc(feedback.heading || 'What students have said about this course')}</h2>${feedback.questions
				.map(
					(q) =>
						`<h3>${esc(q.question_text)}</h3>${q.responses
							.map((r) => `<figure><blockquote>${/<[a-z][\s\S]*>/i.test(r.text) ? contentHtml(r.text) : esc(r.text)}</blockquote><figcaption>${esc(r.name)}</figcaption></figure>`)
							.join('')}`
				)
				.join('')}</section>`
		: '<section><h2>Student feedback</h2><p>No reviews yet.</p></section>'
}
${needs.length ? `<section><h2>What you'll need</h2><ul>${needs.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>` : ''}
</article>
<p><a href="/classes">All classes and courses</a></p>`);
};

export interface ClassBody {
	id: number;
	class_name: string;
	description?: string | null;
	instructor_name?: string | null;
	location?: string | null;
	skill_focus?: string | null;
	class_type?: string | null;
	day_of_week?: string | null;
	start_time?: string | null;
	end_time?: string | null;
	sessions?: { day_of_week?: string | null; start_time?: string | null; end_time?: string | null }[] | null;
	price?: string | number | null;
	billing_period?: string | null;
	/** Public list: whether it has a syllabus / grading rubric page */
	has_syllabus?: boolean | null;
	has_grading_rubric?: boolean | null;
	/** Single class: the documents themselves (HTML cleaned on save) */
	syllabus?: string | null;
	grading_rubric?: string | null;
}

/** The class's syllabus / rubric links, for listings */
const documentLinks = (k: ClassBody) =>
	CLASS_DOCUMENTS.filter((d) => k[`has_${d.column}`])
		.map((d) => `<a href="${classDocumentPath(k.id, d.kind)}">${esc(d.linkText)}</a>`)
		.join(' · ');

const dayName = (d: string) => d[0].toUpperCase() + d.slice(1).toLowerCase() + 's';

/** "Tuesdays 7:00 PM–8:30 PM", one per session (or the legacy single day) */
const schedule = (k: ClassBody): string[] => {
	const sessions = sortedSessions(k.sessions?.length ? k.sessions : [k]);
	return sessions.map(
		(s) => `${dayName(String(s.day_of_week))} ${time(s.start_time)}–${time(s.end_time)}`
	);
};

const time = (t?: string | null) => {
	const m = /^(\d{1,2}):(\d{2})/.exec(t ?? '');
	if (!m) return '';
	const h = Number(m[1]);
	return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
};

interface ListedCourse {
	id: number;
	title: string;
	description?: string | null;
	learning_objectives?: string | null;
	regular_price?: string | number | null;
	release_date?: string | null;
}

/** A course's opening lines for listings: its description, else its first objective */
const courseSummary = (c: ListedCourse) =>
	clip(htmlToText(c.description ?? ''), 220) || lines(c.learning_objectives)[0] || '';

export const classesBody = (classes: ClassBody[], courses: ListedCourse[], comingSoon: ListedCourse[] = []) =>
	page(`<h1 class="text-3xl font-bold text-gray-900">Classes &amp; Courses</h1>
<p>Train with us in person in ${esc(IN_PERSON_AREAS)}, or online from anywhere.</p>
<section id="internal-arts"><h2>The Internal Arts We Study</h2>
<p>Each art offers a unique pathway to understanding internal power and human potential. See our <a href="/curriculum">curriculum</a>.</p>
<h3>Song Style Xingyiquan: The Art of Form and Intent</h3>
<p><a href="/lineage">Song style Xingyiquan lineage</a></p>
<h3>Chen Style Taijiquan: Practical Method</h3>
<p><a href="${CHEN_LINEAGE_PATH}">Chen style Taijiquan Practical Method lineage</a></p>
</section>
<section><h2>In Person Classes</h2>
${
	classes.length
		? `<ul>${classes
				.map(
					(k) => `<li><article>
<h3>${esc(k.class_name)}</h3>
${k.skill_focus ? `<p>${esc(k.skill_focus)}</p>` : ''}
${documentLinks(k) ? `<p>${documentLinks(k)}</p>` : ''}${contentHtml(toRichHtml(k.description))}
${schedule(k).length ? `<p>Schedule (Pacific Time): ${schedule(k).map(esc).join('; ')}</p>` : ''}
<p>${[
						esc(k.location),
						k.instructor_name ? `with ${esc(k.instructor_name)}` : '',
						k.price != null ? esc(classPriceLabel(k.price, k.billing_period)) : '',
					]
						.filter(Boolean)
						.join(' · ')}</p>
</article></li>`
				)
				.join('')}</ul>`
		: '<p>No classes are scheduled right now. Check back soon.</p>'
}
<p>Call first: (916) 707-4373 · admin@jingwupai.org</p>
</section>
<section id="online-courses"><h2>Online Courses</h2>
<ul>${courses
		.map(
			(c) => `<li><article>
<h3><a href="${coursePath(c)}">${esc(c.title)}</a></h3>
${courseSummary(c) ? `<p>${esc(courseSummary(c))}</p>` : ''}
<p>${money(c.regular_price)} · <a href="${coursePath(c)}">Course details</a></p>
</article></li>`
		)
		.join('')}${comingSoon
		.map(
			(c) => `<li><article>
<h3><a href="${coursePath(c)}">${esc(c.title)}</a> (coming soon)</h3>
${courseSummary(c) ? `<p>${esc(courseSummary(c))}</p>` : ''}
<p>${comingSoonLabel(c.release_date)} · <a href="${coursePath(c)}">Course details</a></p>
</article></li>`
		)
		.join('')}</ul>
</section>
<section id="learning-journey"><h2>Your Learning Journey</h2>
<p>A structured approach to mastering internal arts, from foundational principles to advanced applications.</p>
<ol>
<li><strong>Foundation</strong>: internal power training, movement patterns, stances, and conditioning</li>
<li><strong>Traditional Drills</strong>: technical drills and their applications</li>
<li><strong>Internal Development</strong>: cultivating internal energy and understanding</li>
<li><strong>Advanced Study</strong>: self-defense, weapons, and supplementary arts</li>
</ol>
</section>`);

export interface VideoBody {
	id?: number;
	source?: 'youtube' | 'cloudinary';
	youtube_id?: string | null;
	video_url?: string | null;
	title: string;
	description?: string | null;
	category: string;
}

/** /media: each category's videos as titles linking to YouTube */
export const mediaBody = (videos: VideoBody[]) =>
	page(`<h1>Media: talks, demonstrations and teaching videos from the Jing Wu Foundation</h1>
<p>Talks, demonstrations and teaching moments from the Jing Wu Foundation.</p>
${MEDIA_CATEGORIES.map((c) => {
	const list = videos.filter((v) => v.category === c.slug);
	if (!list.length) return '';
	return `<section><h2>${esc(c.label)}</h2><p>${esc(c.blurb)}</p>
${list
	.map(
		(v) =>
			`<article><h3><a href="${esc(v.id ? mediaVideoPath({ id: v.id, title: v.title }) : videoWatchUrl(v))}">${esc(v.title)}</a></h3>${linkedParagraphs(v.description)}</article>`
	)
	.join('\n')}</section>`;
}).join('\n') || '<p>Videos are coming soon.</p>'}`);

/** One video's own page */
export const mediaVideoBody = (v: VideoBody & { id: number }) =>
	page(`<article>
<nav><a href="/">Home</a> › <a href="/media">Media</a></nav>
<p>${esc(mediaCategoryLabel(v.category))}</p>
<h1>${esc(v.title)}</h1>
${linkedParagraphs(v.description)}
<p><a href="${esc(videoWatchUrl(v))}">Watch the video</a> · <a href="/media">More videos</a></p>
</article>`);

/** An in-person class's syllabus or grading rubric page */
export const classDocumentBody = (k: ClassBody, doc: ClassDocumentDef) => {
	const others = CLASS_DOCUMENTS.filter((d) => d.kind !== doc.kind && k[d.column]);
	return page(`<article>
<nav><a href="/">Home</a> › <a href="/classes">Classes &amp; Courses</a></nav>
<p>In-person class ${esc(doc.name)}</p>
<h1 class="text-3xl font-bold text-gray-900">${esc(k.class_name)}</h1>
<p>${[esc(k.location), k.instructor_name ? `with ${esc(k.instructor_name)}` : ''].filter(Boolean).join(' · ')}</p>
${schedule(k).length ? `<p>Schedule (Pacific Time): ${schedule(k).map(esc).join('; ')}</p>` : ''}
<section>${contentHtml(k[doc.column] || '')}</section>
${others.map((d) => `<p><a href="${classDocumentPath(k.id, d.kind)}">${esc(d.linkText)} for this class</a></p>`).join('')}
</article>
<p><a href="/classes">All classes and courses</a></p>`);
};

export interface DiscipleBody {
	name: string;
	chinese_name: string | null;
	pinyin: string | null;
	focus: string;
	bio: string | null;
	rank?: 'rumen' | 'jiming';
}

/** A list of disciples with their biographies */
const discipleList = (disciples: DiscipleBody[]) =>
	disciples.length
		? `<ul>${disciples
				.map(
					(d) =>
						`<li><h4>${esc(d.name)}${d.pinyin && d.chinese_name ? ` (${esc(d.pinyin)}, <span lang="zh">${esc(d.chinese_name)}</span>)` : ''}</h4>${
							d.focus ? `<p>${esc(d.focus)}</p>` : ''
						}${
							// Written in the text editor (HTML), or older plain text
							/<[a-z][\s\S]*>/i.test(d.bio || '')
								? contentHtml(d.bio || '')
								: (d.bio || '')
										.split('\n')
										.filter((p) => p.trim())
										.map((p) => `<p>${esc(p)}</p>`)
										.join('')
						}</li>`
				)
				.join('')}</ul>`
		: '';

/** Rùmén dìzǐ (the cards), then the jìmíng dìzǐ (记名弟子) listed under them */
export const disciplesBody = (disciples: DiscipleBody[]) => {
	const jiming = disciples.filter((d) => d.rank === 'jiming');
	return (
		discipleList(disciples.filter((d) => d.rank !== 'jiming')) +
		(jiming.length ? `<h4><span lang="zh">记名弟子</span> Registered Disciples</h4>${discipleList(jiming)}` : '')
	);
};
