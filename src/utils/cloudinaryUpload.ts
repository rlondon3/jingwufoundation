import api from '../services/api';

/**
 * Cloudinary uploads are signed by our server (POST /uploads/sign), so only
 * signed-in people using the site's own upload buttons can upload: the admin
 * anything, members their profile photo.
 */
export const SITE_UPLOAD_TAG = 'site-upload';
const NOT_SIGNED = new Set(['file', 'resource_type', 'api_key', 'signature', 'cloud_name']);

const signParams = async (params: Record<string, unknown>) => {
	const { data } = await api.post('/uploads/sign', { params });
	return data as { signature: string; api_key: string; cloud_name: string };
};

/** Sign a direct upload's form (call just before posting it to Cloudinary) */
export const signUploadForm = async (form: FormData): Promise<FormData> => {
	// Marks it as a site upload, so it's removed if never used (server: utilis/uploadCleanup.js)
	form.set('tags', SITE_UPLOAD_TAG);
	const params: Record<string, string> = {};
	form.forEach((value, key) => {
		if (!NOT_SIGNED.has(key) && typeof value === 'string') params[key] = value;
	});
	const timestamp = String(Math.floor(Date.now() / 1000));
	params.timestamp = timestamp;
	const { signature, api_key } = await signParams(params);
	form.set('timestamp', timestamp);
	form.set('api_key', api_key);
	form.set('signature', signature);
	return form;
};

/**
 * Options to spread into cloudinary.createUploadWidget({...}): the API key and
 * a signer the widget calls for each upload.
 */
export const widgetSigning = async () => {
	const { data } = await api.get('/uploads/key');
	return {
		apiKey: data.api_key as string,
		tags: [SITE_UPLOAD_TAG],
		uploadSignature: (callback: (signature: string) => void, paramsToSign: Record<string, unknown>) => {
			signParams(paramsToSign)
				.then((r) => callback(r.signature))
				.catch((err) => {
					console.error('Could not sign the upload:', err);
					callback('');
				});
		},
	};
};
