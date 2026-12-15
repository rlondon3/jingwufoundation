import React, { Suspense, lazy } from 'react';

// The editor is only used in admin forms: load it when one opens, so it
// isn't in the script every visitor downloads
const RichTextEditor = lazy(() => import('./RichTextEditor'));

type Props = React.ComponentProps<typeof RichTextEditor>;

const LazyRichTextEditor: React.FC<Props> = (props) => (
	<Suspense
		fallback={<div className='border border-gray-300 rounded-lg min-h-[280px] bg-gray-50 animate-pulse' aria-label='Loading the editor' />}
	>
		<RichTextEditor {...props} />
	</Suspense>
);

export default LazyRichTextEditor;
