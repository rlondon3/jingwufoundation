/**
 * Site-wide identity used by the server-rendered <head>, React Helmet and
 * the build-time index.html. Keep facts here verifiable from the site itself.
 */

export const SITE_URL = 'https://www.jingwupai.org';
export const SITE_NAME = 'Jing Wu Foundation';
export const DEFAULT_IMAGE = `${SITE_URL}/images/bannerImg.jpeg`;
export const LOGO_URL = `${SITE_URL}/images/logo.png`;

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const FOUNDER_ID = `${SITE_URL}/lineage/raphael-smith#person`;

/** Every name the organisation is known by: one entity, several names. */
export const ORG_ALTERNATE_NAMES = [
	'Jing Wu Pai',
	'京武派',
	'JingWu Foundation',
	'Jingwupai',
];

export const ORG_DESCRIPTION =
	'Jing Wu Pai (京武派) is a nonprofit dedicated to the preservation, research and transmission of traditional Chinese internal martial arts, including Song-style Xingyiquan, Taijiquan and Neigong.';

export const SOCIAL_PROFILES = [
	'https://www.facebook.com/jingwupai/',
	'https://www.instagram.com/jingwupai/',
	'https://www.youtube.com/@jingwupai',
];

export type JsonLd = Record<string, unknown>;

/** Organization + WebSite, emitted on every page. */
export const siteJsonLd = (): JsonLd => ({
	'@context': 'https://schema.org',
	'@graph': [
		{
			'@type': ['EducationalOrganization', 'NGO'],
			'@id': ORG_ID,
			name: SITE_NAME,
			alternateName: ORG_ALTERNATE_NAMES,
			url: `${SITE_URL}/`,
			logo: { '@type': 'ImageObject', url: LOGO_URL },
			image: DEFAULT_IMAGE,
			description: ORG_DESCRIPTION,
			foundingDate: '2023',
			nonprofitStatus: 'Nonprofit501c3',
			founder: { '@id': FOUNDER_ID },
			email: 'admin@jingwupai.org',
			telephone: '+1-916-707-4373',
			address: {
				'@type': 'PostalAddress',
				addressLocality: 'Shasta Lake',
				addressRegion: 'CA',
				addressCountry: 'US',
			},
			areaServed: [
				{ '@type': 'City', name: 'Shasta Lake, California' },
				{ '@type': 'AdministrativeArea', name: 'Shasta County, California' },
			],
			knowsAbout: [
				'Chinese internal martial arts',
				'Song-style Xingyiquan',
				'Xingyiquan',
				'Taijiquan',
				'Chen-style Taijiquan Practical Method',
				'Neigong',
				'Qigong',
				'Chinese wrestling',
				'Martial arts lineage and transmission',
				'Classical Chinese martial arts literature',
			],
			sameAs: SOCIAL_PROFILES,
		},
		{
			'@type': 'WebSite',
			'@id': WEBSITE_ID,
			name: SITE_NAME,
			alternateName: ORG_ALTERNATE_NAMES,
			url: `${SITE_URL}/`,
			inLanguage: 'en',
			publisher: { '@id': ORG_ID },
		},
	],
});
