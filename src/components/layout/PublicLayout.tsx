import React from 'react';
import { Outlet } from 'react-router-dom';
import PublicNavigation from './PublicNavigation';
import PublicFooter from './PublicFooter';

const PublicLayout = () => {
	return (
		<>
			<PublicNavigation />
			<Outlet />
			<PublicFooter />
		</>
	);
};

export default PublicLayout;