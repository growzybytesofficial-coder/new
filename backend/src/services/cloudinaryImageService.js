import { v2 as cloudinary } from 'cloudinary';

export const uploadCloudinaryImage = (file, { folder, publicId }) => {
  const config = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  };
  if (Object.values(config).some((value) => !value || /^your_/i.test(value))) {
    const error = new Error('Cloudinary image uploads are not configured.');
    error.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw error;
  }

  cloudinary.config(config);
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder, public_id: publicId, overwrite: true, resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url) return reject(new Error('Cloudinary did not return an image URL.'));
        resolve(result.secure_url);
      }
    ).end(file.buffer);
  });
};
