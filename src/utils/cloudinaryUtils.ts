/**
 * Utility functions for Cloudinary image management
 */

/**
 * Extract public ID from Cloudinary URL
 * URL format: https://res.cloudinary.com/cloud-name/image/upload/v1234567890/folder/public-id.jpg
 */
export const extractPublicIdFromUrl = (url: string): string | null => {
  try {
    const urlParts = url.split('/');
    const uploadIndex = urlParts.indexOf('upload');
    
    if (uploadIndex === -1 || uploadIndex >= urlParts.length - 1) {
      return null;
    }
    
    // Get everything after 'upload/v1234567890/' or 'upload/'
    const pathAfterUpload = urlParts.slice(uploadIndex + 1);
    
    // Remove version number if present (starts with 'v' followed by digits)
    const startIndex = pathAfterUpload[0].match(/^v\d+$/) ? 1 : 0;
    
    // Join the remaining parts and remove file extension
    const publicIdWithExtension = pathAfterUpload.slice(startIndex).join('/');
    const publicId = publicIdWithExtension.replace(/\.[^/.]+$/, '');
    
    return publicId;
  } catch (error) {
    console.error('Error extracting public ID from URL:', error);
    return null;
  }
};

/**
 * Delete image from Cloudinary
 * Note: This requires a backend endpoint as deletion needs admin credentials
 */
export const deleteCloudinaryImage = async (imageUrl: string): Promise<boolean> => {
  try {
    if (!imageUrl) return true;
    
    const publicId = extractPublicIdFromUrl(imageUrl);
    if (!publicId) {
      console.warn('Could not extract public ID from URL:', imageUrl);
      return false;
    }
    
    // Call backend endpoint to delete image
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/admin/cloudinary/delete`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ publicId }),
    });
    
    if (!response.ok) {
      console.error('Failed to delete Cloudinary image:', response.statusText);
      return false;
    }
    
    console.log('Successfully deleted Cloudinary image:', publicId);
    return true;
  } catch (error) {
    console.error('Error deleting Cloudinary image:', error);
    return false;
  }
};

/**
 * Delete multiple images from Cloudinary
 */
export const deleteMultipleCloudinaryImages = async (imageUrls: string[]): Promise<boolean[]> => {
  const results = await Promise.allSettled(
    imageUrls.map(url => deleteCloudinaryImage(url))
  );
  
  return results.map(result => 
    result.status === 'fulfilled' ? result.value : false
  );
};