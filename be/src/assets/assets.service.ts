import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { StorageService } from '../core/storage/storage.service.js';

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_EDGE = 3200;
const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif']);
/** Per-user quota so free accounts cannot be used as a file host. */
const USER_QUOTA_BYTES = 500 * 1024 * 1024;

@Injectable()
export class AssetsService {
  constructor(
    private readonly db: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /**
   * Normalises a customer photo: honours EXIF orientation, strips metadata
   * (location!), caps the size and stores a high-quality JPEG suitable for
   * 300-DPI printing of a card-sized photo.
   */
  async uploadImage(userId: string, file: { buffer: Buffer; mimetype: string; size: number; originalname: string }) {
    if (!file?.buffer?.length) throw new BadRequestException('Chưa chọn ảnh');
    if (file.size > MAX_BYTES) throw new BadRequestException('Ảnh tối đa 15 MB');
    if (!ACCEPTED.has(file.mimetype)) throw new BadRequestException('Chỉ nhận ảnh JPG, PNG, WEBP hoặc HEIC');

    const used = await this.db.asset.aggregate({ where: { ownerId: userId, deletedAt: null }, _sum: { bytes: true } });
    if ((used._sum.bytes ?? 0) + file.size > USER_QUOTA_BYTES) throw new BadRequestException('Bạn đã dùng hết dung lượng ảnh (500 MB). Hãy xoá bớt ảnh cũ.');

    let out: { data: Buffer; info: { width: number; height: number } };
    try {
      out = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 80_000_000 })
        .rotate()
        .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new BadRequestException('Không đọc được ảnh này. Hãy thử một ảnh khác.');
    }

    const checksum = createHash('sha256').update(out.data).digest('hex');
    const existing = await this.db.asset.findFirst({ where: { ownerId: userId, checksum, deletedAt: null }, select: assetSelect });
    if (existing) return existing;

    const key = `users/${userId}/images/${randomUUID()}.jpg`;
    const stored = await this.storage.put(key, out.data, 'image/jpeg');
    return this.db.asset.create({
      data: {
        kind: 'IMAGE',
        scope: 'USER',
        ownerId: userId,
        provider: stored.provider,
        storageKey: stored.key,
        url: stored.url,
        mimeType: 'image/jpeg',
        bytes: out.data.length,
        width: out.info.width,
        height: out.info.height,
        checksum,
        altText: file.originalname.replace(/\.[a-z0-9]+$/i, '').slice(0, 120),
        meta: { exifStripped: true },
      },
      select: assetSelect,
    });
  }

  list(userId: string) {
    return this.db.asset.findMany({ where: { ownerId: userId, kind: 'IMAGE', deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 200, select: assetSelect });
  }

  async remove(userId: string, id: string) {
    const { count } = await this.db.asset.updateMany({ where: { id, ownerId: userId, deletedAt: null }, data: { deletedAt: new Date() } });
    if (!count) throw new NotFoundException('Không tìm thấy ảnh');
  }
}

const assetSelect = { id: true, url: true, width: true, height: true, bytes: true, altText: true, createdAt: true } as const;
