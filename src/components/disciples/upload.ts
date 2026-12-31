import { signUploadForm } from '../../utils/cloudinaryUpload';

/**
 * Upload a file for the disciples' page straight to Cloudinary (signed by our
 * server). PDFs and other documents go up as raw files, like Resources' PDFs.
 * Returns the file's address. An upload that's never saved is removed by the
 * daily cleanup.
 */
export const uploadDiscipleFile = async (file: File): Promise<string> => {
	const type = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'raw';
	const form = new FormData();
	form.append('file', file);
	form.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
	form.append('folder', 'disciples');
	await signUploadForm(form);
	const res = await fetch(
		`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/${type}/upload`,
		{ method: 'POST', body: form }
	);
	const data = await res.json().catch(() => ({}));
	if (!res.ok || !data.secure_url) throw new Error(data?.error?.message || 'The upload did not work');
	return data.secure_url as string;
};
