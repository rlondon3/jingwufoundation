import { Helmet } from 'react-helmet-async';
import { jsonLdText, metaTags } from '../../seo/head';
import { STATIC_ROUTES, type SeoData } from '../../seo/routes';

type SeoProps = { data: SeoData } | { route: keyof typeof STATIC_ROUTES };

/**
 * Client-side counterpart of the server-rendered <head> (server/index.ts).
 * Both render from the same SeoData, so navigation inside the SPA ends up with
 * exactly the tags a fresh page load would have.
 */
const Seo = (props: SeoProps) => {
	const seo = 'data' in props ? props.data : STATIC_ROUTES[props.route];

	return (
		<Helmet>
			<title>{seo.title}</title>
			{metaTags(seo).map((t) =>
				t.key === 'name' ? (
					<meta key={`n:${t.name}:${t.content}`} name={t.name} content={t.content} />
				) : (
					<meta key={`p:${t.name}:${t.content}`} property={t.name} content={t.content} />
				)
			)}
			{seo.canonical && <link rel='canonical' href={seo.canonical} />}
			{seo.jsonLd.map((data, i) => (
				<script key={i} type='application/ld+json'>
					{jsonLdText(data)}
				</script>
			))}
		</Helmet>
	);
};

export default Seo;
