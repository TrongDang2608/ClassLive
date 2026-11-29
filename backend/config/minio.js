const Minio = require('minio');

let minioClient = null;
let isMinioConnected = false;

const defaultBucket = process.env.MINIO_BUCKET;

const BUCKETS = {
  LESSONS: defaultBucket || 'classlive-lessons',
  AVATARS: defaultBucket || 'classlive-avatars',
  CHAT: defaultBucket || 'classlive-chat'
};

/**
 * Khởi tạo kết nối MinIO Client và tự động khởi tạo các Buckets
 */
async function initMinio() {
  if (minioClient) return minioClient;

  const endPoint = process.env.MINIO_ENDPOINT || '127.0.0.1';
  const port = parseInt(process.env.MINIO_PORT, 10) || 9000;
  const useSSL = process.env.MINIO_USE_SSL === 'true';
  const accessKey = process.env.MINIO_ACCESS_KEY || 'minioadmin';
  const secretKey = process.env.MINIO_SECRET_KEY || 'minioadmin';
  const region = process.env.MINIO_REGION || 'us-east-1';

  try {
    minioClient = new Minio.Client({
      endPoint,
      port,
      useSSL,
      accessKey,
      secretKey,
      ...(process.env.MINIO_REGION ? { region } : {})
    });

    // Tự động kiểm tra & tạo các Buckets nếu chưa có
    const uniqueBuckets = [...new Set(Object.values(BUCKETS))];
    for (const bucketName of uniqueBuckets) {
      const exists = await minioClient.bucketExists(bucketName).catch(() => false);
      if (!exists) {
        await minioClient.makeBucket(bucketName, region);
        console.log(`📦 [MinIO] Đã tự động tạo Bucket mới: '${bucketName}'`);
      }
    }

    isMinioConnected = true;
    console.log(`⚡ [MinIO] Kết nối thành công tới MinIO S3 Server tại ${endPoint}:${port}`);
    return minioClient;
  } catch (error) {
    isMinioConnected = false;
    console.warn(`⚠️ [MinIO Warning]: Không thể kết nối MinIO Server (${error.message}). Kích hoạt Fallback Mode.`);
    return null;
  }
}

function getMinioClient() {
  if (!minioClient) {
    initMinio();
  }
  return minioClient;
}

function isMinioReady() {
  return isMinioConnected && minioClient !== null;
}

module.exports = {
  initMinio,
  getMinioClient,
  isMinioReady,
  BUCKETS
};
