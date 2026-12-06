import { FLAG_HASH_MAP, sha256 } from '../shared/catalog.js';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const challengeId = String(body?.challengeId || '').trim();
    const flag = String(body?.flag || '').trim();

    if (!challengeId || !FLAG_HASH_MAP[challengeId]) {
      return Response.json(
        { error: 'Bài này là tài liệu crawl/cục bộ chưa có mã kiểm tra tự động.' },
        { status: 400 }
      );
    }
    if (!flag) {
      return Response.json({ error: 'Vui lòng nhập Flag' }, { status: 400 });
    }

    const correct = sha256(flag) === FLAG_HASH_MAP[challengeId];
    return Response.json({
      correct,
      message: correct
        ? 'Chính xác! Flag hợp lệ, đã ghi nhận tiến độ.'
        : 'Chưa đúng. Kiểm tra lại định dạng hoặc thử đọc gợi ý.',
    });
  } catch (err) {
    console.error('[verify-flag] error:', err);
    return Response.json({ error: 'Lỗi xử lý kiểm tra Flag' }, { status: 500 });
  }
}
