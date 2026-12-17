/**
 * Build-time HTML for the public pages whose text lives in the code (home,
 * about, lineage, Song Shirong, Li Yujie, Raphael Smith, workshops). scripts/prerender.mjs renders each route here
 * and the server puts the result inside <div id="root"> so crawlers that
 * don't run JavaScript still read the page. The browser app replaces it on
 * load. Pages built from API data are written by server/body.ts and placed
 * inside the shell route's header and footer.
 */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import PublicLayout from './components/layout/PublicLayout';
import LandingPage from './pages/LandingPage';
import AboutPage from './pages/AboutPage';
import LineagePage from './pages/LineagePage';
import LiYujiePage from './pages/LiYujiePage';
import SongShirongPage from './pages/SongShirongPage';
import RaphaelSmithPage from './pages/RaphaelSmithPage';
import ChenLineagePage from './pages/ChenLineagePage';
import WorkshopsPage from './pages/WorkshopsPage';

export const PRERENDERED_ROUTES = [
	'/',
	'/about',
	'/lineage',
	'/lineage/li-yujie',
	'/lineage/song-shirong',
	'/lineage/raphael-smith',
	'/lineage/chen-taijiquan-practical-method',
	'/workshops',
];

/** Marks where server/body.ts puts a page's content inside the shell */
export const SHELL_SLOT = '<div id="ssr-slot"></div>';

const Slot = () => <div id='ssr-slot' />;

export const render = (path: string): string =>
	renderToString(
		<HelmetProvider>
			<StaticRouter location={path}>
				<AuthProvider>
					<ToastProvider>
						<Routes>
							<Route path='/' element={<LandingPage />} />
							<Route path='/' element={<PublicLayout />}>
								<Route path='about' element={<AboutPage />} />
								<Route path='lineage' element={<LineagePage />} />
								<Route path='lineage/li-yujie' element={<LiYujiePage />} />
								<Route path='lineage/song-shirong' element={<SongShirongPage />} />
								<Route path='lineage/raphael-smith' element={<RaphaelSmithPage />} />
								<Route path='lineage/chen-taijiquan-practical-method' element={<ChenLineagePage />} />
								<Route path='workshops' element={<WorkshopsPage />} />
								{/* Header and footer around pages rendered from API data */}
								<Route path='__shell' element={<Slot />} />
							</Route>
						</Routes>
					</ToastProvider>
				</AuthProvider>
			</StaticRouter>
		</HelmetProvider>,
	);
