import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { cloudinary } from '../config/cloudinary';
import { env, isServerless } from '../config/env';
import { IAttachment } from '../models/Complaint';

const UPLOADS_DIR = isServerless
  ? path.join('/tmp', 'uploads')
  : path.resolve(__dirname, '../../uploads');

export async function saveAttachment(file: Express.Multer.File): Promise<IAttachment> {
  if (env.isCloudinaryConfigured) {
    const result = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'campusfix/complaints',
            resource_type: 'image',
          },
          (error, uploadResult) => {
            if (error || !uploadResult) {
              reject(error || new Error('Cloudinary upload failed'));
              return;
            }
            resolve({
              secure_url: uploadResult.secure_url,
              public_id: uploadResult.public_id,
            });
          }
        );
        stream.end(file.buffer);
      }
    );

    return {
      url: result.secure_url,
      publicId: result.public_id,
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  // Local filesystem fallback
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const ext = path.extname(file.originalname) || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, safeName);
  await fs.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/${safeName}`,
    filename: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  };
}
