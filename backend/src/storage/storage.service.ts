import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StorageService {
  private s3: S3Client;
  private bucket: string;

  constructor(private config: ConfigService) {
    this.bucket = config.get('AWS_S3_BUCKET', 'lms-bucket');
    this.s3 = new S3Client({
      region: config.get('AWS_REGION', 'us-east-1'),
      credentials: {
        accessKeyId: config.get('AWS_ACCESS_KEY_ID', ''),
        secretAccessKey: config.get('AWS_SECRET_ACCESS_KEY', ''),
      },
      ...(config.get('AWS_S3_ENDPOINT') && { endpoint: config.get('AWS_S3_ENDPOINT') }),
    });
  }

  async getPresignedUploadUrl(folder: string, mimetype: string, ext: string) {
    const key = `${folder}/${uuidv4()}.${ext}`;
    const cmd = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: mimetype });
    const url = await getSignedUrl(this.s3, cmd, { expiresIn: 3600 });
    return { url, key };
  }

  async upload(buffer: Buffer, folder: string, filename: string, mimetype: string) {
    const key = `${folder}/${uuidv4()}-${filename}`;
    await this.s3.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: buffer, ContentType: mimetype }));
    return `https://${this.bucket}.s3.amazonaws.com/${key}`;
  }

  async delete(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
