import { BlogPost } from '../../services/blogService';
import { safeHref } from '../../utils/safeHtml';

/** An article's images and videos (media_urls), below its text */
const ArticleMedia = ({ post }: { post: Pick<BlogPost, 'media_urls' | 'media_types'> }) => {
	if (!post?.media_urls || post.media_urls.length === 0) return null;

	return (
		<div className='my-8'>
			<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
				{post.media_urls.map((url, index) => {
					const mediaType = post.media_types?.[index] || 'image';

					if (mediaType === 'video') {
						// Check if it's a YouTube or Vimeo embed
						if (url.includes('youtube.com') || url.includes('youtu.be') || url.includes('vimeo.com')) {
							return (
								<div key={index} className='aspect-video'>
									<iframe src={safeHref(url)} className='w-full h-full rounded-lg' allowFullScreen title={`Video ${index + 1}`} />
								</div>
							);
						} else {
							return (
								<div key={index} className='aspect-video'>
									<video src={url} controls className='w-full h-full rounded-lg object-cover' />
								</div>
							);
						}
					} else {
						return (
							<div key={index} className='aspect-video'>
								<img src={url} alt={`Media ${index + 1}`} className='w-full h-full rounded-lg object-cover' />
							</div>
						);
					}
				})}
			</div>
		</div>
	);
};

export default ArticleMedia;
