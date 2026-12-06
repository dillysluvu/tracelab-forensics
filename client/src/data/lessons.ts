import type { TrackId } from '../types';

export interface LessonQuizQuestion {
  id: string;
  question_vi: string;
  question_en: string;
  options_vi: string[];
  options_en: string[];
  correctIndex: number;
  explanation_vi: string;
  explanation_en: string;
}

export interface LessonCommand {
  label: string;
  cmd: string;
  note_vi: string;
  note_en: string;
}

export interface Lesson {
  id: string;
  track: TrackId;
  stageNumber: number; // 1..5
  orderInStage: number; // 1..3
  durationMin: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  title_vi: string;
  title_en: string;
  summary_vi: string;
  summary_en: string;
  objectives_vi: string[];
  objectives_en: string[];
  content_vi: string;
  content_en: string;
  commands: LessonCommand[];
  quiz: LessonQuizQuestion[];
  relatedLabIds: string[];
}

export const LESSON_STORAGE_KEY = 'tracelab-completed-lessons';

export const LESSONS: Lesson[] = [
  // =========================================================================
  // STAGE 1: TRIAGE
  // =========================================================================
  {
    id: 'lesson-01-triage-workflow',
    track: 'triage',
    stageNumber: 1,
    orderInStage: 1,
    durationMin: 12,
    level: 'beginner',
    title_vi: 'Tư duy điều tra số & Triage 60 giây',
    title_en: 'Digital Forensics Mindset & 60-Second Triage',
    summary_vi:
      'Xây dựng quy trình phân loại chứng cứ nhanh bằng file, sha256sum, strings và xxd, đồng thời nhận diện ngay các định dạng mã hóa phổ biến như Base64 và Hex.',
    summary_en:
      'Build a repeatable 60-second evidence triage flow with file, sha256sum, strings, and xxd while spotting common encodings such as Base64 and Hex.',
    objectives_vi: [
      'Bảo toàn tính toàn vẹn chứng cứ bằng mã băm SHA-256 trước khi thao tác.',
      'Xác định định dạng thực của tệp mà không phụ thuộc vào phần mở rộng.',
      'Trích xuất chuỗi ASCII và UTF-16LE bằng strings kết hợp lọc regex.',
      'Phân biệt nhanh chuỗi Hex, Base64 và Base32 khi đọc kết quả triage.',
    ],
    objectives_en: [
      'Preserve evidence integrity with SHA-256 hashing before analysis.',
      'Identify true file formats independently of file extensions.',
      'Extract ASCII and UTF-16LE strings with targeted regex filtering.',
      'Recognize Hex, Base64, and Base32 encodings during triage.',
    ],
    content_vi: `## Nguyên tắc bất biến của Điều tra số

Không bao giờ tin vào phần mở rộng tệp (\`.jpg\`, \`.txt\`, \`.bin\`) và không bao giờ sửa trực tiếp trên bản gốc. Trước khi phân tích, luôn tính mã băm \`sha256sum\` và sao chép tệp sang thư mục làm việc để đối chiếu toàn vẹn về sau.

## Quy trình Triage 60 giây

Khi nhận một tệp lạ, chạy tuần tự 4 bước nhẹ để khoanh vùng bản chất tệp trước khi dùng công cụ chuyên sâu:

1. **Nhận diện loại tệp**: \`file\` đọc các byte mở đầu (magic bytes) để báo định dạng thực.
2. **Đo kích thước & băm**: \`ls -lh\` và \`sha256sum\` giúp phát hiện tệp lớn bất thường so với nội dung hiển thị.
3. **Soi byte đầu/cuối**: \`xxd\` hiển thị đồng thời giá trị thập lục phân và ký tự ASCII.
4. **Trích chuỗi ký tự**: \`strings\` tìm văn bản in được ẩn trong dữ liệu nhị phân.

\`\`\`bash
sha256sum suspect.bin
file suspect.bin
xxd -l 64 suspect.bin
strings -n 6 suspect.bin | grep -iE "flag|token|key|==$"
\`\`\`

## Nhận diện nhanh mã hóa phổ biến

- **Hex**: Chỉ gồm \`0-9\` và \`a-f\` (hoặc \`A-F\`), độ dài luôn chẵn (2 ký tự = 1 byte).
- **Base64**: Gồm \`A-Z\`, \`a-z\`, \`0-9\`, \`+\`, \`/\` và thường kết thúc bằng \`=\` hoặc \`==\`; độ dài chia hết cho 4.
- **Base32**: Chỉ dùng chữ hoa \`A-Z\` và số \`2-7\`, thường đệm nhiều dấu \`=\` ở cuối.

\`\`\`bash
echo "VFJBQ0V7ZGVtb30=" | base64 -d
echo "5452414345" | xxd -r -p
\`\`\`

## Lỗi hay gặp

- Chỉ chạy \`strings\` mặc định (ASCII) mà quên cờ \`-e l\` cho chuỗi **UTF-16LE** trong tệp Windows hoặc dump bộ nhớ.
- Dừng lại ở chuỗi đánh lạc hướng (\`FAKE_FLAG\`) mà không kiểm tra các dòng xung quanh hoặc chuỗi đã mã hóa Base64/Hex.
- Sửa trực tiếp trên tệp chứng cứ gốc khiến hash thay đổi và không thể khôi phục trạng thái ban đầu.`,
    content_en: `## Core Forensics Discipline

Never trust a filename extension (\`.jpg\`, \`.txt\`, \`.bin\`) and never modify the original artifact in place. Always hash the file with \`sha256sum\` and work on a copy so integrity can be verified later.

## The 60-Second Triage Sequence

Before launching heavy tools, run four fast checks to classify any unknown artifact:

1. **Identify format**: \`file\` inspects leading magic bytes rather than the filename.
2. **Check size and hash**: \`ls -lh\` and \`sha256sum\` establish baseline identity and flag suspicious bloat.
3. **Inspect raw bytes**: \`xxd\` reveals headers, footers, and embedded ASCII side by side.
4. **Extract readable strings**: \`strings\` pulls printable sequences from binary blobs.

\`\`\`bash
sha256sum suspect.bin
file suspect.bin
xxd -l 64 suspect.bin
strings -n 6 suspect.bin | grep -iE "flag|token|key|==$"
\`\`\`

## Spotting Common Encodings

- **Hex**: Only \`0-9\` and \`a-f\`/\`A-F\`, always even length (2 hex chars per byte).
- **Base64**: \`A-Z\`, \`a-z\`, \`0-9\`, \`+\`, \`/\`, often padded with \`=\` or \`==\`, length divisible by 4.
- **Base32**: Uppercase \`A-Z\` and digits \`2-7\`, frequently padded with trailing \`=\`.

\`\`\`bash
echo "VFJBQ0V7ZGVtb30=" | base64 -d
echo "5452414345" | xxd -r -p
\`\`\`

## Common Pitfalls

- Running default ASCII \`strings\` only and missing **UTF-16LE** text (\`strings -e l\`) common in Windows binaries and memory dumps.
- Stopping at the first decoy string instead of scanning neighboring tokens or encoded lines.
- Editing the original artifact directly, destroying reproducibility and evidence integrity.`,
    commands: [
      {
        label: 'Tính SHA-256 & định dạng tệp',
        cmd: 'sha256sum target.bin && file target.bin',
        note_vi: 'Ghi nhận mã băm gốc và kiểm tra magic bytes thực tế.',
        note_en: 'Record the baseline hash and identify true magic bytes.',
      },
      {
        label: 'Xem 128 byte đầu bằng xxd',
        cmd: 'xxd -l 128 target.bin',
        note_vi: 'Kiểm tra thủ công header và các chuỗi ngắn ở đầu tệp.',
        note_en: 'Manually inspect header bytes and leading printable text.',
      },
      {
        label: 'Lọc chuỗi ASCII & UTF-16LE',
        cmd: 'strings -n 6 target.bin && strings -e l -n 6 target.bin',
        note_vi: 'Trích cả chuỗi chuẩn ASCII lẫn chuỗi Unicode 16-bit trên Windows.',
        note_en: 'Extract both standard ASCII and Windows UTF-16LE strings.',
      },
      {
        label: 'Giải mã nhanh Base64 / Hex',
        cmd: 'echo "VFJBQ0V7ZGVtb30=" | base64 -d',
        note_vi: 'Giải mã chuỗi nghi vấn ngay trên dòng lệnh.',
        note_en: 'Decode suspicious Base64 payloads directly in the shell.',
      },
    ],
    quiz: [
      {
        id: 'q-01-1',
        question_vi: 'Vì sao lệnh `file` đáng tin cậy hơn phần mở rộng (đuôi file) khi phân loại tệp lạ?',
        question_en: 'Why is the `file` command more reliable than a filename extension during triage?',
        options_vi: [
          'Vì `file` tự động giải nén toàn bộ nội dung tệp',
          'Vì `file` đối chiếu các byte chữ ký (magic bytes) ở đầu tệp với cơ sở dữ liệu định dạng',
          'Vì `file` kiểm tra tên tác giả trong hệ thống tệp',
          'Vì phần mở rộng không tồn tại trên Linux',
        ],
        options_en: [
          'Because `file` decompresses the entire file automatically',
          'Because `file` matches leading signature bytes (magic bytes) against a format database',
          'Because `file` reads the file owner metadata from the OS',
          'Because filename extensions do not exist on Linux',
        ],
        correctIndex: 1,
        explanation_vi:
          'Tên tệp có thể bị đổi tùy ý, còn `file` đọc trực tiếp cấu trúc magic bytes bên trong tệp để xác định định dạng thật.',
        explanation_en:
          'Extensions can be arbitrarily renamed, whereas `file` inspects internal signature bytes to determine the real format.',
      },
      {
        id: 'q-01-2',
        question_vi: 'Chuỗi nào sau đây có đặc trưng rõ nhất của mã hóa Base32?',
        question_en: 'Which string characteristics best identify Base32 encoding?',
        options_vi: [
          'Chỉ gồm `0-9` và `a-f` với độ dài chẵn',
          'Gồm chữ hoa, chữ thường, dấu `+`, `/` và kết thúc bằng `==`',
          'Chỉ gồm chữ hoa `A-Z`, chữ số `2-7` và có thể có dấu `=` đệm ở cuối',
          'Luôn bắt đầu bằng tiền tố `0x`',
        ],
        options_en: [
          'Only `0-9` and `a-f` with an even length',
          'Mixed upper/lowercase letters, `+`, `/`, and optional `==` padding',
          'Only uppercase `A-Z`, digits `2-7`, and optional trailing `=` padding',
          'Always prefixed with `0x`',
        ],
        correctIndex: 2,
        explanation_vi:
          'Bảng chữ cái Base32 chuẩn RFC 4648 gồm `A-Z` và `2-7` (tránh nhầm lẫn 0/O, 1/I) cùng ký tự đệm `=`.',
        explanation_en:
          'RFC 4648 Base32 uses only `A-Z` and `2-7` (avoiding ambiguous 0/O and 1/I) plus optional `=` padding.',
      },
    ],
    relatedLabIds: ['lab-01-strings'],
  },

  {
    id: 'lesson-02-magic-bytes',
    track: 'triage',
    stageNumber: 1,
    orderInStage: 2,
    durationMin: 15,
    level: 'beginner',
    title_vi: 'Magic Bytes, File Header & Sửa file hỏng',
    title_en: 'Magic Bytes, File Headers & Corrupt File Repair',
    summary_vi:
      'Hiểu cấu trúc chữ ký đầu/cuối của PNG, JPEG, ZIP, PDF và cách sửa header, kích thước IHDR hoặc kiểm tra CRC32 bằng Python và Hex.',
    summary_en:
      'Understand leading/trailing signatures for PNG, JPEG, ZIP, and PDF, and repair damaged headers or IHDR dimensions using Python and hex inspection.',
    objectives_vi: [
      'Ghi nhớ chữ ký Magic Bytes và EOF của 4 định dạng phổ biến: PNG, JPEG, ZIP, PDF.',
      'Hiểu cấu trúc chunk PNG (`Length | Type | Data | CRC32`) và vai trò của `IHDR`/`IEND`.',
      'Khôi phục tệp bị xóa hoặc sửa sai byte mở đầu bằng Python.',
      'Dùng `pngcheck` để phát hiện lỗi CRC32 do chỉnh sửa kích thước ảnh.',
    ],
    objectives_en: [
      'Recognize header and trailer signatures for PNG, JPEG, ZIP, and PDF.',
      'Understand PNG chunk layout (`Length | Type | Data | CRC32`) including `IHDR` and `IEND`.',
      'Repair zeroed or corrupted header bytes with Python.',
      'Detect dimension tampering via CRC32 mismatches using `pngcheck`.',
    ],
    content_vi: `## Magic Bytes là gì?

Magic Bytes (file signature) là chuỗi byte cố định ở đầu tệp giúp trình phân tích nhận biết cấu trúc dữ liệu bên trong. Một số chữ ký cốt lõi:

- **PNG**: Đầu \`89 50 4E 47 0D 0A 1A 0A\`, kết thúc bằng chunk \`IEND\` (\`49 45 4E 44 AE 42 60 82\`).
- **JPEG**: Đầu \`FF D8 FF\`, kết thúc bằng \`FF D9\`.
- **ZIP / DOCX / APK**: Đầu \`50 4B 03 04\` (\`PK..\`), cuối có End of Central Directory \`50 4B 05 06\`.
- **PDF**: Đầu \`25 50 44 46\` (\`%PDF\`), cuối thường có \`%%EOF\`.

## Giải phẫu cấu trúc PNG (IHDR & CRC32)

Ngay sau 8 byte chữ ký, tệp PNG là chuỗi các **chunk** liên tiếp:

- **4 byte Length**: Độ dài phần Data (big-endian).
- **4 byte Type**: Tên chunk (\`IHDR\`, \`IDAT\`, \`tEXt\`, \`IEND\`).
- **N byte Data**: Nội dung chunk. Với \`IHDR\` (13 byte): 4 byte Width + 4 byte Height + 5 byte cấu hình màu.
- **4 byte CRC32**: Mã kiểm tra tính trên \`Type + Data\`.

## Sửa tệp hỏng bằng Python

Khi 4 byte đầu bị ghi đè thành \`00 00 00 00\`, trình xem ảnh báo lỗi nhưng phần \`IHDR\` phía sau vẫn nguyên vẹn. Ta khôi phục trực tiếp bằng Python trên bản sao:

\`\`\`python
data = bytearray(open("broken.png", "rb").read())
data[0:8] = b"\\x89PNG\\r\\n\\x1a\\n"
open("repaired.png", "wb").write(data)
\`\`\`

Nếu ảnh bị cố tình thu nhỏ chiều cao trong \`IHDR\` để giấu phần dưới, \`pngcheck -v\` sẽ báo sai CRC ở \`IHDR\`. Ta có thể đối chiếu lại chiều cao đúng sao cho \`zlib.crc32(b"IHDR" + ihdr_data)\` khớp CRC lưu sẵn.

## Lỗi hay gặp

- Chỉ sửa 4 byte đầu \`89 50 4E 47\` mà bỏ quên 4 byte tiếp theo \`0D 0A 1A 0A\` của chữ ký PNG 8-byte.
- Dùng trình soạn thảo văn bản mở tệp nhị phân khiến ký tự xuống dòng hoặc bảng mã UTF-8 làm hỏng toàn bộ dữ liệu.
- Thay đổi Width/Height trong \`IHDR\` mà quên cập nhật lại 4 byte CRC32 tương ứng.`,
    content_en: `## What Are Magic Bytes?

Magic bytes are fixed leading byte sequences that tell parsers how to interpret a binary file. Core signatures to memorize:

- **PNG**: Header \`89 50 4E 47 0D 0A 1A 0A\`, ends with \`IEND\` (\`49 45 4E 44 AE 42 60 82\`).
- **JPEG**: Header \`FF D8 FF\`, trailer \`FF D9\`.
- **ZIP / DOCX / APK**: Header \`50 4B 03 04\` (\`PK..\`), trailer EOCD \`50 4B 05 06\`.
- **PDF**: Header \`25 50 44 46\` (\`%PDF\`), typically ends with \`%%EOF\`.

## PNG Chunk Anatomy (IHDR & CRC32)

After the 8-byte signature, a PNG consists of sequential **chunks**:

- **4-byte Length**: Big-endian size of the Data field.
- **4-byte Type**: ASCII identifier (\`IHDR\`, \`IDAT\`, \`tEXt\`, \`IEND\`).
- **N-byte Data**: Payload. \`IHDR\` (13 bytes) begins with 4-byte Width and 4-byte Height.
- **4-byte CRC32**: Checksum computed over \`Type + Data\`.

## Repairing Damaged Headers with Python

If the opening bytes were zeroed (\`00 00 00 00\`) while \`IHDR\` remains intact at offset 12, restore the signature on a working copy:

\`\`\`python
data = bytearray(open("broken.png", "rb").read())
data[0:8] = b"\\x89PNG\\r\\n\\x1a\\n"
open("repaired.png", "wb").write(data)
\`\`\`

When image height in \`IHDR\` is artificially reduced to crop out hidden text, \`pngcheck -v\` flags an \`IHDR\` CRC error. Testing candidate heights against \`zlib.crc32(b"IHDR" + ihdr_data)\` recovers the original dimension.

## Common Pitfalls

- Patching only \`89 50 4E 47\` while leaving bytes 4..7 (\`0D 0A 1A 0A\`) corrupted.
- Opening binary artifacts in a text editor, which corrupts raw bytes via encoding/newline normalization.
- Editing \`IHDR\` width/height without recalculating the chunk CRC32.`,
    commands: [
      {
        label: 'Soi 32 byte đầu kiểm tra signature & IHDR',
        cmd: 'xxd -l 32 broken.png',
        note_vi: 'Offset 0..7 là PNG signature, offset 12..15 phải là chuỗi IHDR.',
        note_en: 'Offsets 0..7 hold the PNG signature; offsets 12..15 should read IHDR.',
      },
      {
        label: 'Kiểm tra toàn bộ chunk & CRC của PNG',
        cmd: 'pngcheck -v repaired.png',
        note_vi: 'Phát hiện nhanh lỗi CRC32, kích thước bị sửa hoặc chunk lạ.',
        note_en: 'Detects CRC32 mismatches, tampered dimensions, and unusual chunks.',
      },
      {
        label: 'Khôi phục 8 byte header PNG bằng Python',
        cmd: 'python3 -c \'d=bytearray(open("broken.png","rb").read()); d[:8]=b"\\x89PNG\\r\\n\\x1a\\n"; open("repaired.png","wb").write(d)\'',
        note_vi: 'Ghi ra bản mới `repaired.png` để giữ nguyên tệp gốc.',
        note_en: 'Writes a repaired copy without overwriting the original artifact.',
      },
    ],
    quiz: [
      {
        id: 'q-02-1',
        question_vi: 'Trong tệp PNG chuẩn, 4 byte CRC32 ở cuối mỗi chunk được tính trên phần dữ liệu nào?',
        question_en: 'In a standard PNG file, which bytes are covered by a chunk CRC32 checksum?',
        options_vi: [
          'Toàn bộ tệp tính từ byte 0 đến hết chunk đó',
          'Chỉ trường Length và trường Data',
          'Trường Type (4 byte) ghép với trường Data của chunk đó',
          'Chỉ riêng trường Data, không gồm Type',
        ],
        options_en: [
          'The entire file from offset 0 through that chunk',
          'Only the Length and Data fields',
          'The 4-byte Type field concatenated with the chunk Data field',
          'Only the Data field, excluding Type',
        ],
        correctIndex: 2,
        explanation_vi:
          'Theo đặc tả PNG, CRC32 được tính trên `Type + Data` (không tính 4 byte Length). Điều này cho phép kiểm tra tính đúng của IHDR.',
        explanation_en:
          'Per the PNG specification, CRC32 covers `Type + Data` (excluding the 4-byte Length), which enables verifying IHDR integrity.',
      },
      {
        id: 'q-02-2',
        question_vi: 'Cặp byte `FF D8 FF` ở đầu tệp và `FF D9` ở cuối tệp đặc trưng cho định dạng nào?',
        question_en: 'Which file format starts with `FF D8 FF` and ends with `FF D9`?',
        options_vi: ['PNG', 'JPEG', 'ZIP', 'PDF'],
        options_en: ['PNG', 'JPEG', 'ZIP', 'PDF'],
        correctIndex: 1,
        explanation_vi:
          'JPEG luôn bắt đầu bằng SOI (`FF D8`) kèm marker phân đoạn (`FF E0`/`FF E1`...) và kết thúc bằng EOI (`FF D9`).',
        explanation_en:
          'JPEG files begin with the SOI marker (`FF D8`) plus a segment marker (`FF ..`) and terminate with EOI (`FF D9`).',
      },
    ],
    relatedLabIds: ['lab-02-magic-png'],
  },

  {
    id: 'lesson-03-metadata-exif',
    track: 'triage',
    stageNumber: 1,
    orderInStage: 3,
    durationMin: 12,
    level: 'beginner',
    title_vi: 'Metadata, EXIF, XMP & Dấu vết ẩn trong tài liệu',
    title_en: 'Metadata, EXIF, XMP & Hidden Document Traces',
    summary_vi:
      'Khai thác siêu dữ liệu EXIF, Comment, PNG tEXt/zTXt, XMP và thuộc tính XML trong PDF/DOCX bằng exiftool để tìm tọa độ GPS, thiết bị và ghi chú ẩn.',
    summary_en:
      'Extract EXIF, JPEG comments, PNG tEXt/zTXt chunks, XMP, and PDF/DOCX XML metadata with exiftool to uncover timestamps, GPS, and hidden notes.',
    objectives_vi: [
      'Hiểu sự khác nhau giữa EXIF, XMP, JPEG COM và PNG `tEXt`/`iTXt`.',
      'Sử dụng `exiftool -a -u -g1` để không bỏ sót thẻ trùng lặp hoặc thẻ không chuẩn.',
      'Kiểm tra metadata tác giả, phần mềm và lịch sử chỉnh sửa trong PDF và DOCX.',
      'Nhận diện chuỗi mã hóa ẩn giấu trong các trường Comment, Artist, License hoặc Description.',
    ],
    objectives_en: [
      'Distinguish EXIF, XMP, JPEG COM segments, and PNG `tEXt`/`iTXt` chunks.',
      'Use `exiftool -a -u -g1` to reveal duplicate and unknown metadata tags.',
      'Inspect author, software, and revision metadata inside PDF and DOCX files.',
      'Spot encoded values hidden inside Comment, Artist, License, or Description fields.',
    ],
    content_vi: `## Siêu dữ liệu (Metadata) là gì?

Metadata là dữ liệu mô tả về tệp: thời điểm chụp, mẫu máy ảnh, tọa độ GPS, phần mềm chỉnh sửa, tác giả hoặc ghi chú tùy ý. Trong ảnh và tài liệu, metadata nằm ở các phân vùng riêng không hiển thị trực tiếp trên màn hình xem ảnh:

- **JPEG**: Segment \`APP1\` (EXIF/XMP) và \`COM\` (Comment).
- **PNG**: Các chunk văn bản \`tEXt\`, \`zTXt\` (nén zlib) và \`iTXt\` (UTF-8).
- **PDF & Office (DOCX/XLSX)**: Thông tin \`/Info\`, luồng XMP, hoặc tệp \`docProps/core.xml\` bên trong gói ZIP.

## Khai thác toàn diện với ExifTool

Chạy \`exiftool\` mặc định đôi khi ẩn các thẻ trùng tên hoặc thẻ lạ. Thêm bộ cờ \`-a -u -g1\` để hiển thị tất cả theo nhóm:

\`\`\`bash
exiftool -a -u -g1 evidence.jpg
exiftool -Comment -GPSPosition -Software evidence.jpg
\`\`\`

Nếu thấy trường \`Comment\`, \`License\` hoặc \`Artist\` chứa chuỗi hex/Base64 dài bất thường, hãy trích nguyên giá trị bằng cờ \`-s3\` (chỉ in giá trị) rồi đưa thẳng qua bước giải mã:

\`\`\`bash
exiftool -s3 -Comment evidence.jpg
\`\`\`

## Kiểm tra PDF và tài liệu Office

Với PDF, \`pdfinfo\` và \`exiftool\` cho thấy \`Author\`, \`Creator\`, \`Producer\` và mốc thời gian tạo/sửa. Với DOCX/PPTX, ta có thể giải nén như tệp ZIP để xem trực tiếp \`docProps/core.xml\` và \`docProps/app.xml\`.

## Lỗi hay gặp

- Chỉ dùng trình xem thuộc tính mặc định của hệ điều hành (Windows Properties), bỏ sót nhiều thẻ XMP, PNG \`tEXt\` và JPEG \`COM\`.
- Quên kiểm tra thumbnail nhúng trong EXIF (\`exiftool -b -ThumbnailImage\`), đôi khi giữ nguyên ảnh gốc trước khi bị cắt (crop).
- Đọc thấy giá trị trong \`Comment\` nhưng quên giải mã lớp Hex/Base64/ROT13 đi kèm.`,
    content_en: `## What Is File Metadata?

Metadata describes a file context—capture time, camera model, GPS coordinates, editing software, author, or arbitrary comments. Viewers usually hide these structured blocks:

- **JPEG**: \`APP1\` segments (EXIF/XMP) and \`COM\` (Comment) segments.
- **PNG**: Textual chunks \`tEXt\`, \`zTXt\` (zlib-compressed), and \`iTXt\` (UTF-8).
- **PDF & Office (DOCX/XLSX)**: \`/Info\` dictionaries, XMP packets, or \`docProps/core.xml\` inside the ZIP container.

## Thorough Extraction with ExifTool

Default \`exiftool\` output can suppress duplicate or non-standard tags. Use \`-a -u -g1\` to inspect everything grouped by source:

\`\`\`bash
exiftool -a -u -g1 evidence.jpg
exiftool -Comment -GPSPosition -Software evidence.jpg
\`\`\`

When fields like \`Comment\`, \`License\`, or \`Artist\` hold suspicious Hex or Base64 strings, extract the raw value cleanly with \`-s3\` for downstream decoding:

\`\`\`bash
exiftool -s3 -Comment evidence.jpg
\`\`\`

## Document Metadata (PDF & OOXML)

For PDFs, \`pdfinfo\` and \`exiftool\` surface \`Author\`, \`Creator\`, \`Producer\`, and modification timestamps. For DOCX/PPTX files, unzipping lets you read \`docProps/core.xml\` and \`docProps/app.xml\` directly.

## Common Pitfalls

- Relying on basic OS file properties, which hide custom XMP tags, PNG \`tEXt\` chunks, and JPEG comments.
- Overlooking embedded EXIF thumbnails (\`exiftool -b -ThumbnailImage\`), which may preserve uncropped original imagery.
- Finding a comment field but forgetting to decode an inner Hex, Base64, or ROT13 layer.`,
    commands: [
      {
        label: 'Đọc toàn bộ metadata kể cả thẻ ẩn',
        cmd: 'exiftool -a -u -g1 photo.jpg',
        note_vi: '`-a` hiện thẻ trùng, `-u` hiện thẻ lạ, `-g1` gom nhóm theo định dạng.',
        note_en: '`-a` allows duplicates, `-u` shows unknown tags, `-g1` groups by tag family.',
      },
      {
        label: 'Trích riêng giá trị trường Comment',
        cmd: 'exiftool -s3 -Comment photo.jpg',
        note_vi: 'In duy nhất giá trị để dễ pipe sang công cụ giải mã.',
        note_en: 'Prints only the raw field value for clean piping into decoders.',
      },
      {
        label: 'Trích ảnh thumbnail nhúng trong EXIF',
        cmd: 'exiftool -b -ThumbnailImage photo.jpg > thumb.jpg',
        note_vi: 'Kiểm tra xem ảnh gốc trước khi chỉnh sửa có còn lưu trong thumbnail không.',
        note_en: 'Checks whether an unedited original image survives in the EXIF thumbnail.',
      },
      {
        label: 'Xem nhanh metadata tệp PDF',
        cmd: 'pdfinfo report.pdf && exiftool report.pdf',
        note_vi: 'Đối chiếu thông tin tác giả, công cụ xuất bản và lịch sử sửa đổi.',
        note_en: 'Inspects author, creator software, and document revision metadata.',
      },
    ],
    quiz: [
      {
        id: 'q-03-1',
        question_vi: 'Tác dụng của bộ cờ `-a -u -g1` khi chạy `exiftool` là gì?',
        question_en: 'What do the flags `-a -u -g1` accomplish in `exiftool`?',
        options_vi: [
          'Xóa toàn bộ metadata khỏi tệp ảnh',
          'Hiển thị cả thẻ trùng lặp, thẻ không chuẩn và gom nhóm theo nguồn metadata',
          'Chỉ lọc duy nhất tọa độ GPS và thời gian chụp',
          'Giải mã tự động mọi chuỗi Base64 trong tệp',
        ],
        options_en: [
          'Strip all metadata from the image file',
          'Display duplicate tags, unknown tags, and group output by metadata family',
          'Filter exclusively for GPS coordinates and capture time',
          'Automatically decode all Base64 strings in the file',
        ],
        correctIndex: 1,
        explanation_vi:
          '`-a` (allow duplicates), `-u` (unknown tags) và `-g1` (group level 1) giúp đảm bảo không bỏ lỡ dữ liệu ẩn đặt trong thẻ trùng tên hoặc thẻ tùy biến.',
        explanation_en:
          '`-a` (duplicates), `-u` (unknown tags), and `-g1` (group level 1) ensure custom or repeated metadata fields are not hidden.',
      },
      {
        id: 'q-03-2',
        question_vi: 'Trong định dạng PNG, thông tin ghi chú văn bản thường được lưu trong loại chunk nào?',
        question_en: 'Which PNG chunk types typically store embedded text metadata?',
        options_vi: ['`IHDR` và `IEND`', '`IDAT` và `PLTE`', '`tEXt`, `zTXt` và `iTXt`', '`APP1` và `COM`'],
        options_en: ['`IHDR` and `IEND`', '`IDAT` and `PLTE`', '`tEXt`, `zTXt`, and `iTXt`', '`APP1` and `COM`'],
        correctIndex: 2,
        explanation_vi:
          'PNG dùng `tEXt` (Latin-1), `zTXt` (nén zlib) và `iTXt` (UTF-8) cho metadata văn bản; `APP1`/`COM` thuộc định dạng JPEG.',
        explanation_en:
          'PNG defines `tEXt`, `zTXt`, and `iTXt` for textual metadata, whereas `APP1` and `COM` belong to JPEG.',
      },
    ],
    relatedLabIds: ['lab-03-exif-jpg'],
  },

  // =========================================================================
  // STAGE 2: FILE & STEGO
  // =========================================================================
  {
    id: 'lesson-04-polyglot-carving',
    track: 'file-stego',
    stageNumber: 2,
    orderInStage: 1,
    durationMin: 15,
    level: 'beginner',
    title_vi: 'File Carving, Polyglot & Dữ liệu sau EOF',
    title_en: 'File Carving, Polyglots & Trailing EOF Data',
    summary_vi:
      'Phát hiện và tách các tệp ghép (polyglot) nối sau marker kết thúc PNG IEND hoặc JPEG FF D9 bằng binwalk, foremost, dd và kiểm tra ZIP Comment.',
    summary_en:
      'Detect and carve polyglot payloads appended after PNG IEND or JPEG FF D9 markers using binwalk, foremost, dd, and ZIP comment inspection.',
    objectives_vi: [
      'Hiểu cơ chế trình phân tích dừng tại EOF marker giúp tệp polyglot PNG+ZIP hoạt động hợp lệ.',
      'Quét và trích xuất tệp nhúng bằng `binwalk` và `foremost`.',
      'Tách chính xác phân đoạn nhị phân từ offset bằng `dd`.',
      'Kiểm tra dữ liệu ẩn trong ZIP Archive Comment bằng `unzip -z`.',
    ],
    objectives_en: [
      'Understand why parsers stop at EOF markers, enabling valid PNG+ZIP polyglots.',
      'Scan and extract embedded files with `binwalk` and `foremost`.',
      'Carve exact byte ranges from known offsets using `dd`.',
      'Inspect hidden ZIP archive comments using `unzip -z`.',
    ],
    content_vi: `## Cơ chế Polyglot & Dữ liệu sau EOF

Hầu hết trình xem ảnh đọc từ đầu tệp và dừng ngay khi gặp marker kết thúc (\`IEND\` của PNG hoặc \`FF D9\` của JPEG). Ngược lại, trình giải nén ZIP lại đọc **từ cuối tệp ngược lên** để tìm bảng *End of Central Directory* (\`50 4B 05 06\`).

Nhờ hai cơ chế đọc ngược chiều này, một tệp duy nhất ghép \`[PNG][ZIP]\` vừa mở được như ảnh bình thường vừa giải nén được bằng \`unzip\` — gọi là tệp **Polyglot**.

## Quét và tách tệp (File Carving)

Dùng \`binwalk\` để quét toàn bộ tệp tìm các chữ ký định dạng nằm ở những offset khác 0:

\`\`\`bash
binwalk suspect.png
# DECIMAL       HEXADECIMAL     DESCRIPTION
# 0             0x0             PNG image, 64 x 64
# 7887          0x1ECF          Zip archive data
\`\`\`

Sau khi biết offset chính xác (ví dụ \`7887\`), ta có thể giải nén tự động hoặc cắt thủ công bằng \`dd\`:

\`\`\`bash
binwalk -e suspect.png
dd if=suspect.png of=carved.zip bs=1 skip=7887
unzip carved.zip
\`\`\`

## Đừng quên ZIP Comment

Cấu trúc *End of Central Directory* ở cuối tệp ZIP có trường **Archive Comment** không hiển thị thành tệp con khi giải nén. Luôn chạy \`unzip -z archive.zip\` để đọc ghi chú ẩn này.

## Lỗi hay gặp

- Chỉ mở ảnh xem bằng mắt mà không kiểm tra dung lượng hoặc phần dữ liệu sau \`IEND\`/\`FF D9\`.
- Quên chạy \`binwalk -Me\` (đệ quy) khi bài toán lồng nhiều lớp tệp (dạng búp bê Matryoshka).
- Giải nén ZIP thấy tệp mồi rỗng rồi bỏ qua mà không kiểm tra \`unzip -z\` (ZIP comment).`,
    content_en: `## Polyglots & Data After EOF

Image viewers parse from offset 0 and stop once they encounter the trailer (\`IEND\` in PNG or \`FF D9\` in JPEG). ZIP tools, however, scan **backward from the end of the file** for the *End of Central Directory* (\`50 4B 05 06\`).

Because these parsers read from opposite ends, concatenating \`[PNG][ZIP]\` produces a valid **polyglot** that both displays as an image and extracts as an archive.

## Scanning and Carving Embedded Files

Run \`binwalk\` to locate embedded signatures at non-zero offsets:

\`\`\`bash
binwalk suspect.png
# DECIMAL       HEXADECIMAL     DESCRIPTION
# 0             0x0             PNG image, 64 x 64
# 7887          0x1ECF          Zip archive data
\`\`\`

Once you have the offset (e.g., \`7887\`), extract automatically or slice cleanly with \`dd\`:

\`\`\`bash
binwalk -e suspect.png
dd if=suspect.png of=carved.zip bs=1 skip=7887
unzip carved.zip
\`\`\`

## Checking ZIP Comments

The ZIP *End of Central Directory* supports an **Archive Comment** that does not appear as a file on disk after extraction. Always inspect it with \`unzip -z archive.zip\`.

## Common Pitfalls

- Judging an image visually without checking for trailing bytes past \`IEND\` or \`FF D9\`.
- Forgetting recursive extraction (\`binwalk -Me\`) on multi-layered nested archives.
- Ignoring \`unzip -z\` when an archive appears to hold only an empty decoy file.`,
    commands: [
      {
        label: 'Quét chữ ký tệp nhúng',
        cmd: 'binwalk suspect.png',
        note_vi: 'Liệt kê mọi chữ ký định dạng kèm offset thập phân và hex.',
        note_en: 'Lists embedded signatures with decimal and hexadecimal offsets.',
      },
      {
        label: 'Tách đệ quy bằng binwalk',
        cmd: 'binwalk -Me suspect.png',
        note_vi: 'Tự động tách nhiều lớp tệp lồng nhau vào thư mục `_suspect.png.extracted`.',
        note_en: 'Recursively extracts nested payloads into `_suspect.png.extracted`.',
      },
      {
        label: 'Cắt tệp thủ công tại offset bằng dd',
        cmd: 'dd if=suspect.png of=carved.zip bs=1 skip=7887',
        note_vi: 'Thay `7887` bằng offset thập phân tìm được từ binwalk.',
        note_en: 'Replace `7887` with the decimal offset reported by binwalk.',
      },
      {
        label: 'Đọc ZIP Archive Comment',
        cmd: 'unzip -z archive.zip',
        note_vi: 'Hiển thị ghi chú lưu trong End of Central Directory của tệp ZIP.',
        note_en: 'Displays the hidden archive comment stored in the ZIP EOCD header.',
      },
    ],
    quiz: [
      {
        id: 'q-04-1',
        question_vi: 'Vì sao tệp ZIP nối ngay sau chunk `IEND` của ảnh PNG vẫn có thể giải nén trực tiếp?',
        question_en: 'Why can a ZIP archive appended after a PNG `IEND` chunk still be extracted cleanly?',
        options_vi: [
          'Vì PNG hỗ trợ chuẩn nén ZIP bên trong mọi chunk',
          'Vì trình xem ảnh dừng ở `IEND`, còn trình đọc ZIP tìm bảng mục lục từ cuối tệp ngược lên',
          'Vì hệ điều hành tự tách làm hai tệp khi mở',
          'Vì chunk `IEND` tự động giải mã dữ liệu phía sau',
        ],
        options_en: [
          'Because PNG natively embeds ZIP archives in its specification',
          'Because image viewers stop at `IEND`, while ZIP readers locate the directory from the end of the file',
          'Because the operating system splits the file automatically on open',
          'Because `IEND` decompresses trailing streams',
        ],
        correctIndex: 1,
        explanation_vi:
          'PNG parser kết thúc tại `IEND` và bỏ qua byte thừa, trong khi ZIP parser định vị End of Central Directory từ cuối tệp.',
        explanation_en:
          'PNG parsers ignore trailing data after `IEND`, while ZIP parsers anchor on the End of Central Directory near EOF.',
      },
      {
        id: 'q-04-2',
        question_vi: 'Lệnh nào giúp xem ghi chú ẩn nằm trong phần header cuối của tệp ZIP mà không cần giải nén?',
        question_en: 'Which command displays the archive comment stored inside a ZIP file without extracting files?',
        options_vi: ['`unzip -t file.zip`', '`unzip -z file.zip`', '`zip -r file.zip`', '`tar -tzf file.zip`'],
        options_en: ['`unzip -t file.zip`', '`unzip -z file.zip`', '`zip -r file.zip`', '`tar -tzf file.zip`'],
        correctIndex: 1,
        explanation_vi: '`unzip -z` chuyên dùng để in phần Archive Comment lưu trong End of Central Directory.',
        explanation_en: '`unzip -z` specifically prints the ZIP Archive Comment from the End of Central Directory.',
      },
    ],
    relatedLabIds: ['lab-04-polyglot-zip', 'lab-14-zip-comment'],
  },

  {
    id: 'lesson-05-image-lsb',
    track: 'file-stego',
    stageNumber: 2,
    orderInStage: 2,
    durationMin: 18,
    level: 'intermediate',
    title_vi: 'Steganography Ảnh: LSB, Bit Planes & Chunks',
    title_en: 'Image Steganography: LSB, Bit Planes & Chunks',
    summary_vi:
      'Nắm nguyên lý giấu tin trong bit thấp nhất (LSB) của kênh màu RGB/RGBA, kiểm tra mặt phẳng bit bằng zsteg/StegSolve và viết script Python trích bit.',
    summary_en:
      'Master Least Significant Bit (LSB) embedding in RGB/RGBA channels, inspect bit planes with zsteg/StegSolve, and extract hidden bits with Python.',
    objectives_vi: [
      'Hiểu vì sao thay đổi bit LSB (`value & 1`) trên ảnh lossless (PNG/BMP) không làm thay đổi màu sắc bằng mắt thường.',
      'Phân biệt thứ tự trích bit theo kênh (R, G, B, RGB) và thứ tự bit trong byte (MSB-first vs LSB-first).',
      'Sử dụng `zsteg` để quét tự động các tổ hợp LSB phổ biến trên ảnh PNG/BMP.',
      'Viết script Python dùng Pillow hoặc `zlib` để đọc bit LSB và dừng tại byte null (`0x00`).',
    ],
    objectives_en: [
      'Understand why modifying the LSB (`value & 1`) in lossless PNG/BMP images is visually imperceptible.',
      'Distinguish channel ordering (R, G, B, RGB) and bit ordering (MSB-first vs LSB-first).',
      'Use `zsteg` to automatically sweep common LSB configurations on PNG/BMP images.',
      'Write a Python script with Pillow or `zlib` to reconstruct bytes from LSB streams.',
    ],
    content_vi: `## Nguyên lý LSB (Least Significant Bit)

Mỗi pixel trong ảnh PNG/BMP 24-bit gồm 3 kênh màu **R, G, B**, mỗi kênh chiếm 1 byte (giá trị \`0..255\`). Khi thay đổi bit cuối cùng (bit 0 — trọng số \`1\`), giá trị màu chỉ lệch tối đa \`1/256\`, mắt người hoàn toàn không nhận ra.

Kỹ thuật LSB chỉ bền vững trên định dạng **nén không mất dữ liệu (lossless)** như PNG hoặc BMP. Nén có mất dữ liệu như JPEG (DCT quantization) sẽ phá hỏng các bit LSB.

## Quét nhanh bằng zsteg & Bit Planes

Trước khi tự viết code, hãy chạy \`zsteg\` để quét hàng loạt tổ hợp phổ biến (\`b1,r,lsb,xy\`, \`b1,rgb,lsb,xy\`...) và dùng StegSolve/Aperisolve để soi từng mặt phẳng bit (bit plane 0 của kênh R, G, B, Alpha) nhằm phát hiện chữ hoặc mã QR vẽ trực tiếp trên bit plane.

\`\`\`bash
zsteg -a suspect.png
pngcheck -v suspect.png
\`\`\`

## Trích bit LSB bằng Python

Khi biết thông điệp giấu ở kênh Đỏ (Red), duyệt theo hàng từ trái sang phải, ghép 8 bit theo thứ tự MSB-first:

\`\`\`python
from PIL import Image

img = Image.open("stego.png").convert("RGB")
bits = [r & 1 for (r, g, b) in img.getdata()]
out = bytearray()
for i in range(0, len(bits) - 7, 8):
    byte = int("".join(str(b) for b in bits[i:i + 8]), 2)
    if byte == 0:
        break
    out.append(byte)
print(out.decode("ascii", errors="ignore"))
\`\`\`

## Lỗi hay gặp

- Nhầm thứ tự bit trong byte (**MSB-first** so với **LSB-first**) khiến kết quả ra toàn ký tự rác.
- Quên xử lý kênh **Alpha** trên ảnh RGBA hoặc đọc sai byte filter đầu mỗi hàng khi tự giải nén \`IDAT\` bằng \`zlib\`.
- Cố tìm LSB không gian pixel trên ảnh JPEG thay vì kiểm tra công cụ chuyên biệt cho JPEG (như \`steghide\` hoặc hệ số DCT).`,
    content_en: `## How LSB Steganography Works

Each pixel in a 24-bit PNG/BMP image stores three 8-bit channels (**R, G, B** from \`0..255\`). Flipping bit 0 (weight \`1\`) alters channel intensity by at most \`1/256\`, which is invisible to human eyes.

Spatial LSB requires **lossless** formats like PNG or BMP. Lossy compression such as JPEG (DCT quantization) destroys least-significant pixel bits.

## Automated Sweeps & Bit Planes

Before writing custom scripts, run \`zsteg\` to test standard channel/order permutations (\`b1,r,lsb,xy\`, \`b1,rgb,lsb,xy\`) and inspect individual bit planes (R0, G0, B0, Alpha0) in StegSolve/Aperisolve for visually drawn text or QR patterns.

\`\`\`bash
zsteg -a suspect.png
pngcheck -v suspect.png
\`\`\`

## Extracting LSB Bits with Python

When data is hidden in the Red channel across rows (MSB-first per byte, null-terminated):

\`\`\`python
from PIL import Image

img = Image.open("stego.png").convert("RGB")
bits = [r & 1 for (r, g, b) in img.getdata()]
out = bytearray()
for i in range(0, len(bits) - 7, 8):
    byte = int("".join(str(b) for b in bits[i:i + 8]), 2)
    if byte == 0:
        break
    out.append(byte)
print(out.decode("ascii", errors="ignore"))
\`\`\`

## Common Pitfalls

- Mixing up **MSB-first** and **LSB-first** bit packing, turning readable ASCII into garbage bytes.
- Forgetting the **Alpha** channel on RGBA images or omitting the leading scanline filter byte when manually decompressing PNG \`IDAT\`.
- Attempting raw pixel LSB extraction on lossy JPEG files instead of checking JPEG-specific stego methods.`,
    commands: [
      {
        label: 'Quét tất cả tổ hợp LSB trên PNG/BMP',
        cmd: 'zsteg -a stego.png',
        note_vi: 'Thử tự động các kênh R/G/B/RGBA, 1-2 bit và thứ tự XY/YX.',
        note_en: 'Automatically tests R/G/B/RGBA channels, bit depths, and scan orders.',
      },
      {
        label: 'Trích chuỗi theo kênh cụ thể bằng zsteg',
        cmd: 'zsteg -E "b1,r,msb,xy" stego.png',
        note_vi: 'Xuất trực tiếp luồng byte của một cấu hình kênh và thứ tự bit.',
        note_en: 'Extracts raw payload bytes for a specific channel and bit ordering.',
      },
      {
        label: 'Kiểm tra chunk PNG bất thường',
        cmd: 'pngcheck -v stego.png',
        note_vi: 'Phát hiện chunk thừa, lỗi CRC hoặc kích thước ảnh bị cắt.',
        note_en: 'Checks for extra chunks, CRC mismatches, or cropped dimensions.',
      },
    ],
    quiz: [
      {
        id: 'q-05-1',
        question_vi: 'Vì sao kỹ thuật giấu tin LSB trực tiếp trên pixel thường dùng ảnh PNG hoặc BMP thay vì JPEG?',
        question_en: 'Why is pixel-level LSB steganography typically used on PNG or BMP rather than JPEG?',
        options_vi: [
          'Vì JPEG không có kênh màu Đỏ',
          'Vì PNG/BMP nén không mất dữ liệu (lossless), còn nén mất dữ liệu của JPEG sẽ làm sai lệch bit LSB',
          'Vì ảnh JPEG không thể đọc bằng Python',
          'Vì PNG có kích thước tệp luôn nhỏ hơn JPEG',
        ],
        options_en: [
          'Because JPEG does not store a Red channel',
          'Because PNG/BMP preserve exact pixel values (lossless), whereas lossy JPEG compression alters LSBs',
          'Because Python cannot decode JPEG files',
          'Because PNG files are always smaller than JPEG files',
        ],
        correctIndex: 1,
        explanation_vi:
          'JPEG lượng tử hóa hệ số tần số (lossy) nên các bit thấp nhất của pixel bị thay đổi khi lưu lại, phá hủy dữ liệu LSB.',
        explanation_en:
          'JPEG quantization is lossy and modifies low-order pixel values upon re-encoding, corrupting spatial LSB payloads.',
      },
      {
        id: 'q-05-2',
        question_vi: 'Nếu 8 pixel liên tiếp trên kênh R có giá trị chẵn/lẻ tạo ra chuỗi bit `01000001` (MSB-first), ký tự ASCII giải mã được là gì?',
        question_en: 'If 8 consecutive Red channel LSBs yield `01000001` (MSB-first), what ASCII character does it decode to?',
        options_vi: ['`a` (0x61)', '`A` (0x41)', '`1` (0x31)', '`0` (0x30)'],
        options_en: ['`a` (0x61)', '`A` (0x41)', '`1` (0x31)', '`0` (0x30)'],
        correctIndex: 1,
        explanation_vi: 'Nhị phân `01000001` bằng 65 thập phân (`0x41`), tương ứng ký tự `A` trong bảng mã ASCII.',
        explanation_en: 'Binary `01000001` equals decimal 65 (`0x41`), which is uppercase `A` in ASCII.',
      },
    ],
    relatedLabIds: ['lab-05-lsb-png'],
  },

  {
    id: 'lesson-06-audio-text-stego',
    track: 'file-stego',
    stageNumber: 2,
    orderInStage: 3,
    durationMin: 16,
    level: 'intermediate',
    title_vi: 'Steganography Âm thanh & Văn bản',
    title_en: 'Audio & Text Steganography',
    summary_vi:
      'Trích xuất dữ liệu ẩn trong mẫu PCM 16-bit của tệp WAV, đọc phổ tần số Spectrogram/DTMF và giải mã ký tự Unicode không độ rộng (Zero-Width).',
    summary_en:
      'Extract hidden bits from 16-bit WAV PCM samples, inspect Spectrogram/DTMF audio frequencies, and decode Zero-Width Unicode text steganography.',
    objectives_vi: [
      'Đọc mẫu âm thanh PCM 16-bit little-endian từ tệp WAV bằng module chuẩn `wave` và `struct`.',
      'Nhận biết khi nào cần soi phổ tần số Spectrogram (Audacity, Sonic Visualiser, `sox`) hoặc giải mã DTMF/Morse.',
      'Phát hiện ký tự tàng hình Unicode (`U+200B`, `U+200C`, `U+200D`) qua chênh lệch dung lượng byte và `xxd`.',
      'Chuyển đổi chuỗi ký tự Zero-Width sang nhị phân và khôi phục văn bản gốc.',
    ],
    objectives_en: [
      'Unpack 16-bit little-endian PCM samples from WAV files using Python `wave` and `struct`.',
      'Recognize when to inspect audio Spectrograms (`sox`, Audacity, Sonic Visualiser) or DTMF/Morse tones.',
      'Detect invisible Zero-Width Unicode characters (`U+200B`, `U+200C`, `U+200D`) via file size anomalies and `xxd`.',
      'Map Zero-Width sequences back to binary bits and reconstruct hidden ASCII text.',
    ],
    content_vi: `## Steganography Âm thanh: WAV PCM LSB & Spectrogram

Tệp \`.wav\` lưu âm thanh không nén (PCM). Với định dạng phổ biến **16-bit signed little-endian**, mỗi mẫu âm thanh có giá trị từ \`-32768\` đến \`32767\`. Đổi bit thấp nhất (\`sample & 1\`) hoàn toàn không tạo tạp âm đáng kể cho tai người.

\`\`\`python
import struct, wave

with wave.open("audio.wav", "rb") as w:
    raw = w.readframes(w.getnframes())
samples = struct.unpack(f"<{len(raw)//2}h", raw)
bits = [s & 1 for s in samples]
out = bytes(int("".join(map(str, bits[i:i+8])), 2) for i in range(0, 256, 8))
print(out.split(b"\\x00")[0])
\`\`\`

Ngoài LSB, nếu âm thanh nghe như tiếng rít điện tử, tiếng bíp điện thoại (DTMF) hoặc nhịp tít-te (Morse), hãy vẽ **Spectrogram** bằng \`sox\` hoặc mở trong Sonic Visualiser / Audacity để xem chữ vẽ trên dải tần.

## Steganography Văn bản: Zero-Width Unicode

Một tệp văn bản ngắn chỉ có vài dòng chữ nhưng dung lượng lại lớn hơn hàng trăm byte thường chứa ký tự **Unicode không độ rộng**:

- \`U+200B\` (Zero Width Space): UTF-8 là \`e2 80 8b\` — thường mã hóa bit \`0\`.
- \`U+200C\` (Zero Width Non-Joiner): UTF-8 là \`e2 80 8c\` — thường mã hóa bit \`1\`.

\`\`\`python
text = open("note.txt", encoding="utf-8").read()
bits = "".join("0" if c == "\\u200b" else "1" for c in text if c in "\\u200b\\u200c")
print(bytes(int(bits[i:i+8], 2) for i in range(0, len(bits), 8)))
\`\`\`

## Lỗi hay gặp

- Đọc nguyên tệp \`.wav\` tính từ byte 0 (lẫn cả 44 byte RIFF header) thay vì dùng module \`wave\` đọc riêng phần \`data\`.
- Copy-paste văn bản chứa Zero-Width qua công cụ tự chuẩn hóa ký tự khiến các ký tự tàng hình bị xóa mất.
- Quên đổi thử chiều quy ước (\`U+200B\` = \`1\`, \`U+200C\` = \`0\`) nếu lần giải mã đầu tiên ra ký tự không in được.`,
    content_en: `## Audio Steganography: WAV PCM LSB & Spectrograms

Uncompressed \`.wav\` files store raw PCM samples. In **16-bit signed little-endian** audio, each sample spans \`-32768..32767\`, so altering the LSB (\`sample & 1\`) is inaudible.

\`\`\`python
import struct, wave

with wave.open("audio.wav", "rb") as w:
    raw = w.readframes(w.getnframes())
samples = struct.unpack(f"<{len(raw)//2}h", raw)
bits = [s & 1 for s in samples]
out = bytes(int("".join(map(str, bits[i:i+8])), 2) for i in range(0, 256, 8))
print(out.split(b"\\x00")[0])
\`\`\`

If the clip sounds like robotic static, telephone keypad beeps (DTMF), or rhythmic pulses (Morse), inspect its **Spectrogram** using \`sox\`, Audacity, or Sonic Visualiser to reveal shapes painted in frequency space.

## Text Steganography: Zero-Width Unicode

A short text file whose byte size greatly exceeds its visible character count often hides **Zero-Width Unicode** characters:

- \`U+200B\` (Zero Width Space): UTF-8 bytes \`e2 80 8b\` — commonly mapped to bit \`0\`.
- \`U+200C\` (Zero Width Non-Joiner): UTF-8 bytes \`e2 80 8c\` — commonly mapped to bit \`1\`.

\`\`\`python
text = open("note.txt", encoding="utf-8").read()
bits = "".join("0" if c == "\\u200b" else "1" for c in text if c in "\\u200b\\u200c")
print(bytes(int(bits[i:i+8], 2) for i in range(0, len(bits), 8)))
\`\`\`

## Common Pitfalls

- Reading a \`.wav\` file from byte 0 (including its 44-byte RIFF header) instead of using \`wave\` to access PCM frames.
- Pasting text through editors or web forms that strip invisible Unicode control characters.
- Forgetting to test inverted bit mappings (\`U+200B\` = \`1\`, \`U+200C\` = \`0\`) if the first decode produces non-ASCII bytes.`,
    commands: [
      {
        label: 'Kiểm tra thông số WAV bằng Python',
        cmd: 'python3 -c "import wave; w=wave.open(\'audio.wav\'); print(w.getparams())"',
        note_vi: 'Xem số kênh (mono/stereo), độ rộng mẫu (sampwidth=2 là 16-bit) và tần số lấy mẫu.',
        note_en: 'Displays channels, sample width (2 bytes = 16-bit), and frame rate.',
      },
      {
        label: 'Xuất ảnh Spectrogram bằng sox',
        cmd: 'sox audio.wav -n spectrogram -o spectrogram.png',
        note_vi: 'Tạo ảnh phổ tần số để phát hiện chữ hoặc hình ảnh ẩn trong âm thanh.',
        note_en: 'Generates a frequency spectrogram PNG to expose hidden visuals.',
      },
      {
        label: 'Phát hiện byte UTF-8 Zero-Width bằng xxd',
        cmd: 'xxd note.txt | grep -iE "e280|e2 80"',
        note_vi: 'Tìm nhanh chuỗi byte `e2 80 8b` (`U+200B`) và `e2 80 8c` (`U+200C`).',
        note_en: 'Quickly spots `e2 80 8b` (`U+200B`) and `e2 80 8c` (`U+200C`) sequences.',
      },
    ],
    quiz: [
      {
        id: 'q-06-1',
        question_vi: 'Chuỗi byte UTF-8 `e2 80 8b` và `e2 80 8c` lặp lại dày đặc trong tệp `.txt` thường là dấu hiệu của kỹ thuật nào?',
        question_en: 'Repeated UTF-8 byte sequences `e2 80 8b` and `e2 80 8c` inside a `.txt` file typically indicate what technique?',
        options_vi: [
          'Mã hóa AES-256',
          'Giấu tin văn bản bằng ký tự Unicode không độ rộng (Zero-Width)',
          'Tệp ZIP bị đổi tên thành `.txt`',
          'Lỗi định dạng dòng Windows CRLF',
        ],
        options_en: [
          'AES-256 encryption',
          'Zero-Width Unicode text steganography',
          'A ZIP archive renamed to `.txt`',
          'Windows CRLF line-ending corruption',
        ],
        correctIndex: 1,
        explanation_vi:
          '`e2 80 8b` là mã UTF-8 của `U+200B` (Zero Width Space) và `e2 80 8c` là `U+200C` (Zero Width Non-Joiner), dùng để mã hóa bit 0 và 1 vô hình.',
        explanation_en:
          '`e2 80 8b` encodes `U+200B` and `e2 80 8c` encodes `U+200C`, commonly paired to encode invisible 0/1 bitstreams.',
      },
      {
        id: 'q-06-2',
        question_vi: 'Khi dùng Python giải mã LSB từ tệp WAV 16-bit, vì sao nên dùng thư viện `wave` thay vì đọc raw từ byte 0?',
        question_en: 'Why should you use Python `wave` instead of reading raw bytes from offset 0 when decoding 16-bit WAV LSB?',
        options_vi: [
          'Vì `wave` tự động giải nén MP3',
          'Vì `wave` bỏ qua phần RIFF/fmt header và trả về đúng luồng mẫu âm thanh PCM',
          'Vì `wave` tự động vẽ Spectrogram',
          'Vì đọc từ byte 0 sẽ gây lỗi quyền truy cập',
        ],
        options_en: [
          'Because `wave` automatically converts MP3 to WAV',
          'Because `wave` parses past the RIFF/fmt header and yields only the PCM audio frames',
          'Because `wave` renders a spectrogram automatically',
          'Because reading from byte 0 raises a permission error',
        ],
        correctIndex: 1,
        explanation_vi:
          'Phần đầu tệp WAV chứa RIFF/fmt/LIST metadata; nếu trích LSB từ byte 0 sẽ bị lệch offset và hỏng toàn bộ chuỗi bit.',
        explanation_en:
          'WAV headers precede the `data` chunk; reading from offset 0 mixes header bytes into the bitstream and breaks alignment.',
      },
    ],
    relatedLabIds: ['lab-06-wav-lsb', 'lab-13-zerowidth'],
  },

  // =========================================================================
  // STAGE 3: NETWORK
  // =========================================================================
  {
    id: 'lesson-07-pcap-http',
    track: 'network',
    stageNumber: 3,
    orderInStage: 1,
    durationMin: 15,
    level: 'beginner',
    title_vi: 'Phân tích PCAP cơ bản & Bóc tách HTTP',
    title_en: 'PCAP Triage & HTTP Stream Extraction',
    summary_vi:
      'Làm chủ quy trình soi tệp bắt gói tin bằng tshark/Wireshark: thống kê giao thức, viết bộ lọc display filter, Follow TCP Stream và Export HTTP Objects.',
    summary_en:
      'Master packet capture triage with tshark and Wireshark: protocol hierarchy stats, display filters, Follow TCP Stream, and exporting HTTP objects.',
    objectives_vi: [
      'Khoanh vùng giao thức bất thường ngay lập tức bằng `tshark -q -z io,phs`.',
      'Viết bộ lọc display filter chuẩn cho HTTP request, POST body và mã phản hồi.',
      'Khôi phục toàn bộ phiên trao đổi bằng *Follow TCP/HTTP Stream*.',
      'Trích xuất nguyên bản tệp truyền qua HTTP/TFTP bằng `--export-objects`.',
    ],
    objectives_en: [
      'Spot anomalous protocols immediately using `tshark -q -z io,phs`.',
      'Write precise display filters for HTTP methods, POST bodies, and status codes.',
      'Reconstruct complete sessions using Follow TCP/HTTP Stream.',
      'Recover transferred files directly via `--export-objects`.',
    ],
    content_vi: `## Nguyên tắc soi PCAP: Tổng quan trước, chi tiết sau

Một tệp \`.pcap\` hoặc \`.pcapng\` có thể chứa hàng chục nghìn gói tin. Tuyệt đối không cuộn mắt từ gói #1 — luôn chạy thống kê phân cấp giao thức và hội thoại trước để biết lưu lượng tập trung ở đâu:

\`\`\`bash
tshark -r capture.pcapng -q -z io,phs
tshark -r capture.pcapng -q -z conv,tcp
\`\`\`

## Lọc & Bóc tách HTTP không mã hóa

Với lưu lượng HTTP rõ (cleartext), dữ liệu nhạy cảm thường nằm trong tham số URL, header tùy biến (\`Authorization\`, \`Cookie\`), thân gói \`POST\` hoặc tệp tải về trong phản hồi \`200 OK\`.

\`\`\`bash
# Liệt kê tất cả HTTP request
tshark -r capture.pcap -Y "http.request" -T fields -e frame.number -e http.request.method -e http.request.full_uri

# Xem chi tiết các gói HTTP POST
tshark -r capture.pcap -Y "http.request.method == POST" -V

# Trích xuất tự động toàn bộ tệp truyền qua HTTP
tshark -r capture.pcap --export-objects http,./http_out
\`\`\`

Trong Wireshark GUI, nhấn chuột phải vào gói HTTP đáng ngờ chọn **Follow -> TCP Stream** (hoặc lệnh \`tshark -q -z follow,tcp,ascii,0\`) để đọc mạch lạc toàn bộ yêu cầu và phản hồi.

## Lỗi hay gặp

- Nhầm giữa **Capture Filter** (cú pháp BPF như \`tcp port 80\`) và **Display Filter** (cú pháp Wireshark như \`http.request.method == "POST"\`).
- Quên giải mã URL-encoding (\`%7B\`, \`%7D\`, \`%3D\`) trong thân \`application/x-www-form-urlencoded\`.
- Chỉ nhìn cổng 80 mà bỏ qua HTTP chạy trên cổng lạ (8080, 8000) hoặc dữ liệu truyền qua luồng UDP.`,
    content_en: `## PCAP Triage: Overview Before Packets

A \`.pcap\` or \`.pcapng\` capture may contain tens of thousands of frames. Never scroll blindly from packet #1—start with protocol hierarchy and conversation summaries:

\`\`\`bash
tshark -r capture.pcapng -q -z io,phs
tshark -r capture.pcapng -q -z conv,tcp
\`\`\`

## Filtering & Extracting Cleartext HTTP

In unencrypted HTTP traffic, sensitive artifacts typically hide in query parameters, custom headers (\`Authorization\`, \`Cookie\`), \`POST\` bodies, or downloaded \`200 OK\` responses.

\`\`\`bash
# Summarize all HTTP requests
tshark -r capture.pcap -Y "http.request" -T fields -e frame.number -e http.request.method -e http.request.full_uri

# Inspect HTTP POST packets in detail
tshark -r capture.pcap -Y "http.request.method == POST" -V

# Export all HTTP transferred objects to disk
tshark -r capture.pcap --export-objects http,./http_out
\`\`\`

In Wireshark GUI, right-click an interesting packet and select **Follow -> TCP Stream** (or run \`tshark -q -z follow,tcp,ascii,0\`) to read the reassembled conversation cleanly.

## Common Pitfalls

- Confusing **Capture Filters** (BPF syntax like \`tcp port 80\`) with **Display Filters** (\`http.request.method == "POST"\`).
- Forgetting to URL-decode \`%7B\` / \`%7D\` characters inside form-urlencoded POST payloads.
- Filtering only port 80 and missing HTTP on alternate ports (8000, 8080) or cleartext UDP streams.`,
    commands: [
      {
        label: 'Thống kê phân cấp giao thức',
        cmd: 'tshark -r capture.pcap -q -z io,phs',
        note_vi: 'Bước đầu tiên giúp thấy tỷ trọng HTTP, DNS, ICMP, TLS hoặc USB.',
        note_en: 'First step to reveal the distribution of HTTP, DNS, ICMP, TLS, or USB.',
      },
      {
        label: 'Lọc và xem chi tiết HTTP POST',
        cmd: 'tshark -r capture.pcap -Y "http.request.method == POST" -V',
        note_vi: 'Hiển thị toàn bộ header và form/body của các request gửi dữ liệu lên.',
        note_en: 'Prints full headers and body fields for outbound HTTP POST requests.',
      },
      {
        label: 'Xuất tự động các tệp trong HTTP',
        cmd: 'tshark -r capture.pcap --export-objects http,./http_out',
        note_vi: 'Lưu mọi tệp tải lên/xuống qua HTTP thành tệp rời trong `./http_out`.',
        note_en: 'Saves transferred HTTP objects as standalone files in `./http_out`.',
      },
      {
        label: 'Theo dõi luồng TCP dạng ASCII',
        cmd: 'tshark -r capture.pcap -q -z follow,tcp,ascii,0',
        note_vi: 'Đọc ghép nối toàn bộ phiên TCP stream số 0 ngay trên terminal.',
        note_en: 'Reassembles and prints TCP stream 0 as readable ASCII in the terminal.',
      },
    ],
    quiz: [
      {
        id: 'q-07-1',
        question_vi: 'Lệnh `tshark` nào giúp biết nhanh những giao thức nào đang xuất hiện trong một tệp PCAP lớn?',
        question_en: 'Which `tshark` command quickly summarizes all protocols present in a large PCAP file?',
        options_vi: [
          '`tshark -r cap.pcap -V`',
          '`tshark -r cap.pcap -q -z io,phs`',
          '`tshark -r cap.pcap -Y tcp`',
          '`tshark -r cap.pcap -c 10`',
        ],
        options_en: [
          '`tshark -r cap.pcap -V`',
          '`tshark -r cap.pcap -q -z io,phs`',
          '`tshark -r cap.pcap -Y tcp`',
          '`tshark -r cap.pcap -c 10`',
        ],
        correctIndex: 1,
        explanation_vi:
          '`-q -z io,phs` in bảng Protocol Hierarchy Statistics gọn gàng thay vì xả hàng nghìn gói tin ra màn hình.',
        explanation_en:
          '`-q -z io,phs` outputs Protocol Hierarchy Statistics concisely without printing every packet.',
      },
      {
        id: 'q-07-2',
        question_vi: 'Tùy chọn nào của `tshark` cho phép tự động tách các tệp ảnh, ZIP hoặc văn bản được truyền qua HTTP?',
        question_en: 'Which `tshark` option automatically extracts files transferred over HTTP?',
        options_vi: [
          '`--export-objects http,./out`',
          '`-e http.file`',
          '`-z conv,http`',
          '`-Y http.export`',
        ],
        options_en: [
          '`--export-objects http,./out`',
          '`-e http.file`',
          '`-z conv,http`',
          '`-Y http.export`',
        ],
        correctIndex: 0,
        explanation_vi:
          '`--export-objects <protocol>,<dir>` hỗ trợ xuất trực tiếp tệp từ HTTP, SMB, TFTP và nhiều giao thức khác.',
        explanation_en:
          '`--export-objects <protocol>,<dir>` reconstructs and saves transferred objects from HTTP, SMB, TFTP, and more.',
      },
    ],
    relatedLabIds: ['lab-07-http-pcap'],
  },

  {
    id: 'lesson-08-covert-exfil',
    track: 'network',
    stageNumber: 3,
    orderInStage: 2,
    durationMin: 18,
    level: 'intermediate',
    title_vi: 'Kênh ẩn DNS Tunneling & ICMP Exfiltration',
    title_en: 'Covert Channels: DNS Tunneling & ICMP Exfiltration',
    summary_vi:
      'Phát hiện và tái dựng dữ liệu bị tuồn ra ngoài qua nhãn subdomain DNS (Hex/Base32) hoặc trường payload của gói ICMP Echo Request bằng tshark -T fields.',
    summary_en:
      'Detect and reconstruct data exfiltrated through DNS subdomain labels (Hex/Base32) or ICMP Echo Request payloads using tshark -T fields.',
    objectives_vi: [
      'Nhận diện dấu hiệu bất thường của DNS Tunneling (nhiều subdomain ngẫu nhiên cùng một tên miền gốc).',
      'Trích xuất chính xác truy vấn DNS (bỏ qua gói phản hồi) bằng `tshark -T fields -e dns.qry.name`.',
      'Lọc gói ICMP Echo Request (`icmp.type == 8`) để tránh bị lặp dữ liệu với gói Echo Reply (`type == 0`).',
      'Viết pipeline shell/Python nối mảnh dữ liệu và giải mã Hex hoặc Base32.',
    ],
    objectives_en: [
      'Recognize DNS tunneling anomalies (high-entropy subdomains querying one base domain).',
      'Extract outbound DNS queries cleanly using `tshark -T fields -e dns.qry.name`.',
      'Filter ICMP Echo Requests (`icmp.type == 8`) to avoid duplicate data from Echo Replies (`type == 0`).',
      'Reassemble ordered chunks and decode Hex or Base32 payloads via shell/Python pipelines.',
    ],
    content_vi: `## Vì sao dữ liệu hay bị tuồn qua DNS và ICMP?

Khi tường lửa chặn kết nối HTTP/TCP ra ngoài, DNS (UDP/53) và ICMP (ping) thường vẫn được phép đi qua để duy trì mạng. Dữ liệu bí mật sẽ được cắt thành từng mảnh nhỏ, mã hóa sang ký tự an toàn (Hex hoặc Base32) rồi nhét vào tên miền truy vấn hoặc phần dữ liệu gói ping.

## Tái dựng DNS Subdomain Exfiltration

Mỗi nhãn DNS dài tối đa 63 ký tự và không phân biệt hoa thường — lý tưởng cho **Hex** hoặc **Base32**. Ta lọc riêng gói truy vấn (\`dns.flags.response == 0\`) tới tên miền nghi vấn:

\`\`\`bash
tshark -r dns.pcap -Y "dns.flags.response == 0 && dns.qry.name contains exfil" \\
  -T fields -e dns.qry.name | cut -d. -f1 | tr -d '\\n' | xxd -r -p
\`\`\`

## Tái dựng ICMP Ping Exfiltration

Gói ping chuẩn mang phần đệm cố định. Nếu kích thước hoặc byte trong trường \`data.data\` thay đổi liên tục qua từng gói, rất có thể dữ liệu đang được giấu tại đó. Luôn lọc đúng chiều \`icmp.type == 8\` (Request) để không bị ghép đúp bởi gói Reply (\`icmp.type == 0\`):

\`\`\`bash
tshark -r icmp.pcap -Y "icmp.type == 8" -T fields -e data.data | tr -d '\\n' | xxd -r -p
\`\`\`

## Lỗi hay gặp

- Quên lọc \`dns.flags.response == 0\` hoặc \`icmp.type == 8\`, dẫn tới mỗi mảnh dữ liệu bị ghép **hai lần** (Request + Reply).
- Không lọc bỏ tên miền hợp lệ (như \`ntp.ubuntu.com\`, \`cdn\`) hoặc gói gửi lại (retransmission) làm hỏng chuỗi ghép.
- Thấy chuỗi có số thứ tự ở đầu mảnh (ví dụ \`01-54524143\`) nhưng không sắp xếp lại theo thứ tự trước khi nối.`,
    content_en: `## Why Attackers Abuse DNS and ICMP

When firewalls restrict outbound HTTP/TCP, DNS (UDP/53) and ICMP (ping) often remain permitted. Secrets are split into small chunks, encoded into DNS-safe alphabets (Hex or Base32), and smuggled inside query names or ping payloads.

## Reassembling DNS Subdomain Exfiltration

DNS labels allow up to 63 case-insensitive characters—well suited for **Hex** or **Base32**. Filter strictly for queries (\`dns.flags.response == 0\`) targeting the suspicious base domain:

\`\`\`bash
tshark -r dns.pcap -Y "dns.flags.response == 0 && dns.qry.name contains exfil" \\
  -T fields -e dns.qry.name | cut -d. -f1 | tr -d '\\n' | xxd -r -p
\`\`\`

## Reassembling ICMP Ping Exfiltration

Normal ping packets repeat a predictable padding pattern. Varying bytes in \`data.data\` signal a covert channel. Filter on \`icmp.type == 8\` (Echo Request) so Echo Replies (\`type == 0\`) do not duplicate every chunk:

\`\`\`bash
tshark -r icmp.pcap -Y "icmp.type == 8" -T fields -e data.data | tr -d '\\n' | xxd -r -p
\`\`\`

## Common Pitfalls

- Omitting \`dns.flags.response == 0\` or \`icmp.type == 8\`, causing every chunk to be concatenated **twice** (Request + Reply).
- Leaving benign background domains or duplicate retransmissions mixed into the concatenated stream.
- Overlooking sequence prefixes on chunks and concatenating out-of-order packets without sorting.`,
    commands: [
      {
        label: 'Trích tên miền truy vấn DNS',
        cmd: 'tshark -r dns.pcap -Y "dns.flags.response == 0" -T fields -e dns.qry.name',
        note_vi: 'Chỉ lấy gói query đi ra, bỏ qua response để tránh trùng lặp.',
        note_en: 'Extracts outbound DNS queries only, avoiding response duplicates.',
      },
      {
        label: 'Ghép subdomain Hex và giải mã',
        cmd: 'tshark -r dns.pcap -Y "dns.flags.response == 0 && dns.qry.name contains exfil" -T fields -e dns.qry.name | cut -d. -f1 | tr -d "\\n" | xxd -r -p',
        note_vi: 'Cắt nhãn đầu tiên trước dấu chấm, nối liền rồi chuyển Hex sang ASCII.',
        note_en: 'Takes the leftmost label, joins chunks, and hex-decodes to ASCII.',
      },
      {
        label: 'Trích payload ICMP Echo Request',
        cmd: 'tshark -r icmp.pcap -Y "icmp.type == 8" -T fields -e data.data',
        note_vi: 'Lọc riêng gói ICMP type 8 và in trường dữ liệu dạng hex.',
        note_en: 'Filters ICMP type 8 packets and prints the hex data payload.',
      },
    ],
    quiz: [
      {
        id: 'q-08-1',
        question_vi: 'Tại sao khi trích dữ liệu từ ICMP exfiltration ta cần thêm bộ lọc `icmp.type == 8`?',
        question_en: 'Why should you filter with `icmp.type == 8` when extracting ICMP exfiltration payloads?',
        options_vi: [
          'Vì chỉ gói type 8 mới dùng giao thức TCP',
          'Để chỉ lấy gói Echo Request, tránh ghép trùng dữ liệu phản xạ từ gói Echo Reply (`type == 0`)',
          'Vì Wireshark không giải mã được gói type 0',
          'Để tự động giải mã Base32',
        ],
        options_en: [
          'Because only type 8 uses TCP',
          'To capture only Echo Requests and prevent duplicating mirrored payloads from Echo Replies (`type == 0`)',
          'Because Wireshark cannot parse type 0 packets',
          'To decode Base32 automatically',
        ],
        correctIndex: 1,
        explanation_vi:
          'Gói ICMP Echo Reply thường lặp nguyên xi payload của Echo Request. Nếu không lọc `type == 8`, mỗi đoạn dữ liệu sẽ bị lặp đôi.',
        explanation_en:
          'ICMP Echo Replies echo the Request payload verbatim; filtering `icmp.type == 8` prevents doubling every chunk.',
      },
      {
        id: 'q-08-2',
        question_vi: 'Vì sao Base32 hoặc Hex thường được dùng trong DNS exfiltration thay vì Base64 chuẩn?',
        question_en: 'Why are Base32 or Hex preferred over standard Base64 in DNS exfiltration?',
        options_vi: [
          'Vì DNS không phân biệt chữ hoa/chữ thường và không cho phép ký tự `/` hay `+` trong nhãn tên miền',
          'Vì Hex nén dữ liệu nhỏ hơn Base64',
          'Vì DNS chỉ hỗ trợ tối đa 8 byte mỗi gói',
          'Vì Base64 không hoạt động qua UDP',
        ],
        options_en: [
          'Because DNS labels are case-insensitive and disallow characters like `/` and `+`',
          'Because Hex compresses data smaller than Base64',
          'Because DNS packets are limited to 8 bytes total',
          'Because Base64 cannot traverse UDP',
        ],
        correctIndex: 0,
        explanation_vi:
          'Tên miền DNS không phân biệt hoa thường (làm hỏng Base64 vốn phân biệt hoa/thường) và hạn chế ký tự đặc biệt; Hex và Base32 khắc phục hoàn toàn điều này.',
        explanation_en:
          'DNS hostnames are case-insensitive and restrict special characters, breaking standard Base64 while Hex and Base32 remain safe.',
      },
    ],
    relatedLabIds: ['lab-08-dns-exfil', 'lab-15-icmp-exfil'],
  },

  {
    id: 'lesson-09-usb-hid',
    track: 'network',
    stageNumber: 3,
    orderInStage: 3,
    durationMin: 20,
    level: 'advanced',
    title_vi: 'Phân tích USB HID & Keylogger Replay',
    title_en: 'USB HID Analysis & Keylogger Replay',
    summary_vi:
      'Giải mã lưu lượng bàn phím và chuột USB trong tệp PCAP thông qua trường usbhid.data/usb.capdata và cấu trúc báo cáo Boot Keyboard 8 byte.',
    summary_en:
      'Decode captured USB keyboard and mouse traffic from PCAP files using usbhid.data/usb.capdata fields and the 8-byte Boot Keyboard HID report format.',
    objectives_vi: [
      'Trích xuất dữ liệu USB HID từ PCAP (`usbhid.data`, `usb.capdata`, hoặc `data.data` khi chuyển tiếp qua UDP).',
      'Hiểu ý nghĩa từng byte trong gói USB HID Keyboard 8 byte (modifier, reserved, keycodes).',
      'Ánh xạ chính xác USB HID Usage ID kết hợp trạng thái phím Shift (`0x02` / `0x20`).',
      'Nắm nhanh cấu trúc gói chuột USB HID (button mask + độ lệch `dx, dy` có dấu).',
    ],
    objectives_en: [
      'Extract USB HID payloads from captures (`usbhid.data`, `usb.capdata`, or forwarded UDP `data.data`).',
      'Interpret each byte of an 8-byte USB Boot Keyboard report (modifier, reserved, keycodes).',
      'Map USB HID Usage IDs accurately with Shift modifiers (`0x02` / `0x20`).',
      'Recognize USB mouse HID delta reports (button state plus signed `dx, dy` offsets).',
    ],
    content_vi: `## Cấu trúc gói báo cáo bàn phím USB HID (8 byte)

Khi bắt lưu lượng USB bằng \`usbmon\` (hoặc nhận luồng HID chuyển tiếp qua mạng), mỗi thao tác nhấn/nhả phím tạo ra một báo cáo **8 byte** chuẩn HID Boot Keyboard:

\`\`\`text
Byte 0: Modifier bitmask (0x02 = Left Shift, 0x20 = Right Shift)
Byte 1: Reserved (luôn là 0x00)
Byte 2..7: Tối đa 6 mã phím (HID Usage ID) nhấn đồng thời
\`\`\`

Ví dụ gói \`02 00 17 00 00 00 00 00\`: Byte 0 là \`0x02\` (Shift), Byte 2 là \`0x17\` (\`t\`) -> ký tự **\`T\`**. Gói \`00 00 00 00 00 00 00 00\` biểu thị sự kiện **nhả phím** và cần bỏ qua.

## Trích dữ liệu và giải mã bằng Python

Tùy phiên bản Wireshark và cách bắt gói tin, trường dữ liệu có tên \`usbhid.data\`, \`usb.capdata\` hoặc \`data.data\` (nếu thiết bị keylogger gửi gói HID qua UDP):

\`\`\`bash
tshark -r usb.pcapng -Y "usb.transfer_type == 0x01" -T fields -e usbhid.data
\`\`\`

\`\`\`python
SHIFT_MOD = {0x02, 0x20}
NORMAL = {0x04: "a", 0x05: "b", 0x1e: "1", 0x2d: "-", 0x2f: "[", 0x30: "]"}
SHIFTED = {0x04: "A", 0x05: "B", 0x1e: "!", 0x2d: "_", 0x2f: "{", 0x30: "}"}

def decode_report(hex_str: str) -> str:
    b = bytes.fromhex(hex_str.replace(":", ""))
    if len(b) < 3 or b[2] == 0:
        return ""
    table = SHIFTED if (b[0] in SHIFT_MOD) else NORMAL
    return table.get(b[2], "")
\`\`\`

## Mở rộng: Gói tin chuột USB HID

Với chuột USB, báo cáo thường dài 4 byte \`[button, dx, dy, wheel]\`, trong đó \`dx, dy\` là số nguyên **có dấu 8-bit** (\`signed int8\`). Cộng dồn tọa độ \`(x += dx, y -= dy)\` và chỉ vẽ điểm khi \`button & 1\` (nhấn chuột trái) sẽ hiện ra chữ viết tay.

## Lỗi hay gặp

- Dùng sai tên trường tshark (\`usb.capdata\` trên Wireshark cũ vs \`usbhid.data\` trên Wireshark mới vs \`data.data\` khi bọc trong UDP).
- Bỏ sót phím đặc biệt như \`Backspace\` (\`0x2a\`), \`CapsLock\` (\`0x39\`) hoặc ký tự \`_\`, \`{\`, \`}\` cần Shift.
- Không xử lý tổ hợp nhiều phím nhấn giữ cùng lúc (nằm ở byte 3..7), làm mất ký tự khi gõ nhanh.`,
    content_en: `## 8-Byte USB HID Boot Keyboard Report

Captured USB keyboard traffic (via \`usbmon\` or network-forwarded HID streams) uses an **8-byte** Boot Keyboard report layout:

\`\`\`text
Byte 0: Modifier bitmask (0x02 = Left Shift, 0x20 = Right Shift)
Byte 1: Reserved (always 0x00)
Byte 2..7: Up to 6 simultaneous keycodes (HID Usage IDs)
\`\`\`

For example, \`02 00 17 00 00 00 00 00\` sets modifier \`0x02\` (Shift) and keycode \`0x17\` (\`t\`), yielding **\`T\`**. An all-zero packet \`00 00 00 00 00 00 00 00\` indicates **key release** and is skipped.

## Extracting & Mapping Keystrokes in Python

Depending on capture type and Wireshark version, the payload field is \`usbhid.data\`, \`usb.capdata\`, or \`data.data\` (when encapsulated in UDP):

\`\`\`bash
tshark -r usb.pcapng -Y "usb.transfer_type == 0x01" -T fields -e usbhid.data
\`\`\`

\`\`\`python
SHIFT_MOD = {0x02, 0x20}
NORMAL = {0x04: "a", 0x05: "b", 0x1e: "1", 0x2d: "-", 0x2f: "[", 0x30: "]"}
SHIFTED = {0x04: "A", 0x05: "B", 0x1e: "!", 0x2d: "_", 0x2f: "{", 0x30: "}"}

def decode_report(hex_str: str) -> str:
    b = bytes.fromhex(hex_str.replace(":", ""))
    if len(b) < 3 or b[2] == 0:
        return ""
    table = SHIFTED if (b[0] in SHIFT_MOD) else NORMAL
    return table.get(b[2], "")
\`\`\`

## Bonus: USB HID Mouse Reports

Mouse captures typically emit 4-byte reports \`[button, dx, dy, wheel]\` where \`dx\` and \`dy\` are **signed 8-bit integers**. Accumulating \`(x += dx, y -= dy)\` and plotting points while \`button & 1\` is set reveals drawn text.

## Common Pitfalls

- Picking the wrong tshark field name (\`usb.capdata\` on older Wireshark vs \`usbhid.data\` on newer builds vs \`data.data\` over UDP).
- Ignoring \`Backspace\` (\`0x2a\`), \`CapsLock\` (\`0x39\`), or shifted punctuation (\`_\`, \`{\`, \`}\`).
- Dropping key rollover bytes (bytes 3..7) during fast typing when two keys overlap before release.`,
    commands: [
      {
        label: 'Trích trường usbhid.data từ PCAP USB',
        cmd: 'tshark -r usb.pcapng -Y "usb.transfer_type == 0x01" -T fields -e usbhid.data',
        note_vi: 'Lọc gói USB Interrupt transfer và xuất payload HID dạng hex.',
        note_en: 'Filters USB interrupt transfers and prints HID hex payloads.',
      },
      {
        label: 'Trích báo cáo HID chuyển tiếp qua UDP',
        cmd: 'tshark -r keylogger.pcap -Y "udp" -T fields -e data.data',
        note_vi: 'Dùng khi keylogger mạng gửi báo cáo HID 8 byte bên trong gói UDP.',
        note_en: 'Use when a network keylogger wraps 8-byte HID reports inside UDP.',
      },
      {
        label: 'Kiểm tra danh sách thiết bị USB trong PCAP',
        cmd: 'tshark -r usb.pcapng -Y "usb.bDescriptorType == 0x01" -V',
        note_vi: 'Xem Vendor ID/Product ID để phân biệt bàn phím và chuột.',
        note_en: 'Checks device descriptors to distinguish keyboard vs mouse endpoints.',
      },
    ],
    quiz: [
      {
        id: 'q-09-1',
        question_vi: 'Trong báo cáo bàn phím USB HID 8 byte, byte 0 và byte 2 lần lượt biểu diễn thông tin gì?',
        question_en: 'In an 8-byte USB HID Boot Keyboard report, what do byte 0 and byte 2 represent?',
        options_vi: [
          'Byte 0 là độ dài gói, byte 2 là mã ASCII trực tiếp',
          'Byte 0 là mặt nạ phím bổ trợ (Shift/Ctrl/Alt), byte 2 là mã phím HID Usage ID đầu tiên',
          'Byte 0 là tọa độ X, byte 2 là tọa độ Y',
          'Byte 0 là checksum, byte 2 là số thứ tự gói',
        ],
        options_en: [
          'Byte 0 is packet length, byte 2 is direct ASCII code',
          'Byte 0 is the modifier bitmask (Shift/Ctrl/Alt), byte 2 is the first HID Usage ID keycode',
          'Byte 0 is X coordinate, byte 2 is Y coordinate',
          'Byte 0 is a checksum, byte 2 is a sequence counter',
        ],
        correctIndex: 1,
        explanation_vi:
          'USB HID không gửi mã ASCII trực tiếp mà gửi tổ hợp Modifier ở byte 0 (vd `0x02` = Left Shift) cùng Usage ID bắt đầu từ byte 2.',
        explanation_en:
          'USB HID transmits modifier bitflags in byte 0 (e.g., `0x02` = Left Shift) and HID Usage IDs starting at byte 2.',
      },
      {
        id: 'q-09-2',
        question_vi: 'Một gói USB HID bàn phím toàn giá trị `00 00 00 00 00 00 00 00` mang ý nghĩa gì?',
        question_en: 'What does an all-zero USB HID keyboard report (`00 00 00 00 00 00 00 00`) signify?',
        options_vi: [
          'Người dùng nhấn phím Space',
          'Gói lỗi cần giải mã lại bằng XOR',
          'Sự kiện nhả phím (không có phím nào đang được giữ)',
          'Ký tự kết thúc chuỗi null-terminator',
        ],
        options_en: [
          'The user pressed the Spacebar',
          'A corrupted frame requiring XOR recovery',
          'A key-release event (no keys currently pressed)',
          'A null-terminator marking the end of capture',
        ],
        correctIndex: 2,
        explanation_vi:
          'Khi nhả phím, bàn phím gửi báo cáo toàn số 0 để báo cho hệ điều hành dừng trạng thái giữ phím; script giải mã cần bỏ qua gói này.',
        explanation_en:
          'Releasing all keys produces an all-zero HID report so the host stops repeating; decoder scripts skip it.',
      },
    ],
    relatedLabIds: ['lab-09-usb-hid'],
  },

  // =========================================================================
  // STAGE 4: DISK
  // =========================================================================
  {
    id: 'lesson-10-disk-filesystem',
    track: 'disk',
    stageNumber: 4,
    orderInStage: 1,
    durationMin: 18,
    level: 'intermediate',
    title_vi: 'Ảnh ổ đĩa, Partition & Khôi phục file đã xóa',
    title_en: 'Disk Images, Partitions & Deleted File Recovery',
    summary_vi:
      'Phân tích bảng phân vùng MBR/GPT, liệt kê và khôi phục inode đã xóa trên ext4/FAT32/NTFS bằng Sleuth Kit (mmls, fls, icat) và carve dữ liệu từ sector thô.',
    summary_en:
      'Inspect MBR/GPT partition layouts, recover deleted files on ext4/FAT32/NTFS with The Sleuth Kit (mmls, fls, icat), and carve raw unallocated sectors.',
    objectives_vi: [
      'Hiểu vì sao xóa tệp trên hệ thống tệp vẫn để lại dữ liệu trong vùng unallocated.',
      'Đọc bảng phân vùng bằng `mmls` và truyền đúng offset sector (`-o`) cho công cụ Sleuth Kit.',
      'Liệt kê tệp đã xóa bằng `fls -r` và khôi phục nguyên bản nội dung theo inode bằng `icat`.',
      'Thực hiện raw sector carving bằng `binwalk`/`foremost`/`dd` khi bảng phân vùng bị phá hủy.',
    ],
    objectives_en: [
      'Understand why deleting a file leaves data blocks intact in unallocated space until overwritten.',
      'Inspect partition tables with `mmls` and pass the correct sector offset (`-o`) to Sleuth Kit tools.',
      'List deleted entries with `fls -r` and recover file contents by inode using `icat`.',
      'Fall back to signature-based raw sector carving when filesystem metadata is wiped.',
    ],
    content_vi: `## Vì sao tệp đã xóa vẫn khôi phục được?

Khi người dùng xóa tệp trên FAT32, NTFS hay ext4, hệ điều hành thường chỉ đánh dấu mục thư mục/inode là "trống" và giải phóng con trỏ cấp phát — **các sector dữ liệu thực tế vẫn còn nguyên** cho tới khi dữ liệu mới ghi đè lên.

## Quy trình 3 bước với The Sleuth Kit (TSK)

Khi có ảnh đĩa nguyên vẹn (MBR hoặc GPT), không cần mount trực tiếp mà dùng bộ công cụ read-only của Sleuth Kit:

1. **Xem bảng phân vùng**: \`mmls disk.img\` để lấy chỉ số **Start sector** (ví dụ \`2048\`).
2. **Liệt kê tệp & tệp đã xóa**: \`fls -o 2048 -r -p disk.img\`. Dấu sao \`*\` đánh dấu tệp đã bị xóa, kèm mã **inode**.
3. **Khôi phục theo inode**: \`icat -o 2048 disk.img <inode> > recovered.bin\`.

\`\`\`bash
mmls disk.img
fls -o 2048 -r -p disk.img | grep "\\*"
icat -o 2048 disk.img 15 > recovered_secret.txt
\`\`\`

## Khi bảng phân vùng hoặc filesystem bị xóa trắng (Raw Carving)

Nếu ảnh đĩa bị ghi đè vùng đầu bằng dữ liệu nhiễu khiến \`mmls\`/\`fls\` không nhận diện được filesystem, hãy chuyển sang **Signature Carving**: tìm chữ ký tệp (ZIP \`50 4B 03 04\`, PNG, PDF) trực tiếp trong các sector thô bằng \`binwalk\`, \`foremost\` hoặc \`dd\`.

\`\`\`bash
binwalk raw_disk.img
dd if=raw_disk.img of=carved.zip bs=1 skip=25600
\`\`\`

## Lỗi hay gặp

- Quên tham số \`-o <start_sector>\` khiến \`fls\` báo lỗi không nhận diện được loại hệ thống tệp.
- Mount ảnh đĩa ở chế độ đọc-ghi (\`rw\`) thay vì chỉ đọc (\`-o ro,loop,offset=...\`), vô tình làm thay đổi timestamp và hash chứng cứ.
- Chỉ tìm file bằng \`fls\` mà bỏ qua bước quét \`strings\` hoặc \`binwalk\` khi siêu dữ liệu filesystem đã bị phá hỏng.`,
    content_en: `## Why Deleted Files Survive on Disk

Deleting a file on FAT32, NTFS, or ext4 typically unlinks its directory entry and marks its blocks free—the **underlying data sectors remain intact** until overwritten by new writes.

## 3-Step Sleuth Kit (TSK) Workflow

For intact partitioned disk images (MBR or GPT), analyze safely read-only without mounting:

1. **Inspect partitions**: Run \`mmls disk.img\` to find the partition **Start sector** (e.g., \`2048\`).
2. **Enumerate files & deleted entries**: Run \`fls -o 2048 -r -p disk.img\`. An asterisk (\`*\`) flags deleted entries alongside their **inode**.
3. **Extract by inode**: Run \`icat -o 2048 disk.img <inode> > recovered.bin\`.

\`\`\`bash
mmls disk.img
fls -o 2048 -r -p disk.img | grep "\\*"
icat -o 2048 disk.img 15 > recovered_secret.txt
\`\`\`

## Raw Sector Carving (Wiped Filesystems)

When partition tables or superblocks are overwritten with noise and \`mmls\`/\`fls\` fail, switch to **Signature Carving**: scan raw sectors for intact headers (ZIP \`50 4B 03 04\`, PNG, PDF) with \`binwalk\`, \`foremost\`, or \`dd\`.

\`\`\`bash
binwalk raw_disk.img
dd if=raw_disk.img of=carved.zip bs=1 skip=25600
\`\`\`

## Common Pitfalls

- Omitting \`-o <start_sector>\`, causing \`fls\` to fail with an unrecognized filesystem error.
- Mounting an image read-write instead of read-only (\`-o ro,loop\`), mutating evidence timestamps and hashes.
- Stopping when \`fls\` fails instead of running \`binwalk\` or \`strings\` for raw carving.`,
    commands: [
      {
        label: 'Xem bảng phân vùng ảnh đĩa',
        cmd: 'mmls disk.img',
        note_vi: 'Tìm sector bắt đầu (`Start`) của phân vùng chứa dữ liệu.',
        note_en: 'Locates the starting sector offset for each partition.',
      },
      {
        label: 'Liệt kê tệp (gồm tệp đã xóa) trong phân vùng',
        cmd: 'fls -o 2048 -r -p disk.img',
        note_vi: 'Thay `2048` bằng Start sector; dấu `*` chỉ tệp đã bị xóa.',
        note_en: 'Replace `2048` with the Start sector; `*` marks deleted entries.',
      },
      {
        label: 'Khôi phục tệp theo số inode',
        cmd: 'icat -o 2048 disk.img 15 > recovered.bin',
        note_vi: 'Xuất nguyên vẹn nội dung tệp gắn với inode `15` ra đĩa.',
        note_en: 'Recovers the raw file content for inode `15` to disk.',
      },
      {
        label: 'Carve tệp nén từ ảnh đĩa thô',
        cmd: 'binwalk -e raw_disk.img',
        note_vi: 'Hiệu quả khi bảng phân vùng bị phá hỏng nhưng dữ liệu tệp vẫn liên tục.',
        note_en: 'Recovers contiguous embedded files when filesystem metadata is wiped.',
      },
    ],
    quiz: [
      {
        id: 'q-10-1',
        question_vi: 'Thứ tự sử dụng đúng của bộ công cụ The Sleuth Kit để khôi phục một tệp đã xóa trong ảnh đĩa nhiều phân vùng là gì?',
        question_en: 'What is the correct Sleuth Kit sequence to recover a deleted file from a multi-partition disk image?',
        options_vi: [
          '`icat` -> `fls` -> `mmls`',
          '`mmls` (tìm offset phân vùng) -> `fls -o` (tìm inode tệp đã xóa) -> `icat -o` (xuất nội dung)',
          '`fls` -> `mmls` -> `dd`',
          '`strings` -> `mmls` -> `unzip`',
        ],
        options_en: [
          '`icat` -> `fls` -> `mmls`',
          '`mmls` (find partition offset) -> `fls -o` (find deleted inode) -> `icat -o` (extract content)',
          '`fls` -> `mmls` -> `dd`',
          '`strings` -> `mmls` -> `unzip`',
        ],
        correctIndex: 1,
        explanation_vi:
          'Cần `mmls` lấy sector bắt đầu của phân vùng, `fls -o <offset>` tìm mã inode bị đánh dấu `*`, cuối cùng `icat -o <offset>` trích dữ liệu.',
        explanation_en:
          '`mmls` identifies the partition start sector, `fls -o` locates the deleted `*` inode, and `icat -o` extracts its bytes.',
      },
      {
        id: 'q-10-2',
        question_vi: 'Khi bảng phân vùng và siêu dữ liệu filesystem trên ảnh đĩa bị ghi đè bằng dữ liệu ngẫu nhiên, kỹ thuật nào phù hợp nhất?',
        question_en: 'When partition tables and filesystem metadata are overwritten with noise, which recovery approach works best?',
        options_vi: [
          'Chạy `exiftool` lên ảnh đĩa',
          'Mount trực tiếp bằng `mount -o rw`',
          'Signature-based File Carving (`binwalk`, `foremost`, `dd`) dựa trên Magic Bytes',
          'Chạy `git log` trên ảnh đĩa',
        ],
        options_en: [
          'Running `exiftool` on the disk image',
          'Mounting directly with `mount -o rw`',
          'Signature-based File Carving (`binwalk`, `foremost`, `dd`) using magic bytes',
          'Running `git log` on the disk image',
        ],
        correctIndex: 2,
        explanation_vi:
          'File carving không phụ thuộc vào bảng phân vùng hay inode mà quét trực tiếp các chữ ký đầu/cuối tệp trong vùng sector thô.',
        explanation_en:
          'File carving ignores damaged filesystem metadata and locates intact files directly by header/footer signatures.',
      },
    ],
    relatedLabIds: ['lab-10-disk-carve'],
  },

  {
    id: 'lesson-11-git-forensics',
    track: 'disk',
    stageNumber: 4,
    orderInStage: 2,
    durationMin: 14,
    level: 'beginner',
    title_vi: 'Git Forensics & Lịch sử Commit ẩn',
    title_en: 'Git Forensics & Hidden Commit History',
    summary_vi:
      'Khôi phục khóa bí mật, tệp đã xóa và các đối tượng treo (dangling blobs/commits) bên trong thư mục .git bằng git log, git reflog và git fsck.',
    summary_en:
      'Recover deleted secrets, historical file versions, and dangling blobs/commits from .git repositories using git log, git reflog, and git fsck.',
    objectives_vi: [
      'Hiểu mô hình lưu trữ bất biến trong `.git/objects` (commit, tree, blob).',
      'Truy vết tệp bị xóa hoặc chỉnh sửa qua `git log --all -p` và `git show`.',
      'Khôi phục nhánh ẩn, tag, stash và lịch sử bị `git reset --hard` bằng `git reflog`.',
      'Tìm và đọc các đối tượng mồ côi (dangling/unreachable) bằng `git fsck --lost-found` và `git cat-file -p`.',
    ],
    objectives_en: [
      'Understand Git immutable object storage inside `.git/objects` (commit, tree, blob).',
      'Inspect removed files and past diffs with `git log --all -p` and `git show`.',
      'Uncover hidden branches, tags, stashes, and reset commits via `git reflog`.',
      'Locate and read unreachable dangling objects with `git fsck --lost-found` and `git cat-file -p`.',
    ],
    content_vi: `## Vì sao xóa tệp trong Git không xóa được lịch sử?

Git lưu dữ liệu dưới dạng cơ sở dữ liệu hướng nội dung trong \`.git/objects\` gồm 3 loại đối tượng chính: **blob** (nội dung tệp), **tree** (cấu trúc thư mục) và **commit** (ảnh chụp thời điểm). Khi lập trình viên lỡ commit mật khẩu rồi xóa ở commit sau, **blob cũ vẫn nằm nguyên trong lịch sử**.

## Quy trình điều tra một kho Git

Bắt đầu từ lịch sử công khai đến các nhánh, stash và đối tượng ẩn:

\`\`\`bash
# 1. Xem toàn bộ diff trên mọi nhánh và tag
git log --all -p

# 2. Kiểm tra nhánh ẩn, tag và stash
git branch -a
git tag -l
git stash list

# 3. Truy vết các thao tác reset/checkout đã từng diễn ra
git reflog
\`\`\`

## Khôi phục đối tượng treo (Dangling Objects)

Nếu một commit bị tách khỏi mọi nhánh (ví dụ sau \`git reset --hard\` hoặc rebase), \`git log\` sẽ không hiện nó nữa, nhưng đối tượng vẫn tồn tại trong \`.git/objects\` cho đến khi garbage collection chạy:

\`\`\`bash
git fsck --full --unreachable
git fsck --lost-found
git cat-file -p <object_hash>
\`\`\`

## Lỗi hay gặp

- Chỉ chạy \`git log\` (chỉ xem nhánh hiện tại \`HEAD\`) mà quên cờ \`--all\` để kiểm tra các nhánh khác.
- Chỉ xem tiêu đề commit (\`git log --oneline\`) mà bỏ qua nội dung diff (\`-p\`) hoặc \`git stash show -p\`.
- Chạy lệnh dọn dẹp như \`git gc --prune=now\` trên kho chứng cứ khiến các dangling objects bị xóa vĩnh viễn.`,
    content_en: `## Why Deleting a File in Git Preserves History

Git stores content-addressed immutable objects under \`.git/objects\`: **blobs** (file contents), **trees** (directories), and **commits** (snapshots). Deleting a secret in a subsequent commit adds a new snapshot without erasing the earlier **blob**.

## Standard Git Investigation Flow

Sweep visible history first, then inspect alternate references and local reflogs:

\`\`\`bash
# 1. Inspect full diffs across all branches and tags
git log --all -p

# 2. Check hidden branches, tags, and stashes
git branch -a
git tag -l
git stash list

# 3. Inspect historical HEAD movements (resets, checkouts)
git reflog
\`\`\`

## Recovering Dangling Objects

After a \`git reset --hard\` or rebase, orphaned commits vanish from \`git log\` yet remain inside \`.git/objects\` until garbage-collected:

\`\`\`bash
git fsck --full --unreachable
git fsck --lost-found
git cat-file -p <object_hash>
\`\`\`

## Common Pitfalls

- Running plain \`git log\` (current branch only) instead of \`git log --all -p\`.
- Checking commit messages while skipping \`git stash list\` and \`git reflog\`.
- Running \`git gc --prune=now\` on evidence, permanently destroying unreachable objects.`,
    commands: [
      {
        label: 'Xem toàn bộ lịch sử diff trên mọi nhánh',
        cmd: 'git log --all -p',
        note_vi: 'Hiển thị chi tiết mọi dòng thêm/xóa qua từng commit trên tất cả các nhánh.',
        note_en: 'Displays every added and deleted line across all branches and commits.',
      },
      {
        label: 'Kiểm tra reflog và stash ẩn',
        cmd: 'git reflog && git stash list',
        note_vi: 'Phát hiện commit từng bị `reset --hard` hoặc thay đổi cất tạm trong stash.',
        note_en: 'Uncovers commits dropped by `reset --hard` or saved in stash entries.',
      },
      {
        label: 'Tìm đối tượng mồ côi trong .git',
        cmd: 'git fsck --full --unreachable --lost-found',
        note_vi: 'Liệt kê và trích xuất các dangling commit/blob vào `.git/lost-found`.',
        note_en: 'Finds unreachable commits/blobs and writes them under `.git/lost-found`.',
      },
      {
        label: 'Đọc trực tiếp một Git object theo hash',
        cmd: 'git cat-file -p <hash>',
        note_vi: 'Giải nén và in nội dung của blob, tree hoặc commit bất kỳ.',
        note_en: 'Decompresses and prints any blob, tree, or commit object by hash.',
      },
    ],
    quiz: [
      {
        id: 'q-11-1',
        question_vi: 'Khi một commit đã bị gỡ khỏi nhánh hiện tại bằng `git reset --hard`, lệnh nào giúp tìm lại mã hash của nó?',
        question_en: 'After a commit is dropped from the current branch with `git reset --hard`, which commands help recover its hash?',
        options_vi: [
          '`git status` và `git diff`',
          '`git reflog` và `git fsck --full --unreachable`',
          '`git init` và `git clean -fd`',
          '`git pull --rebase`',
        ],
        options_en: [
          '`git status` and `git diff`',
          '`git reflog` and `git fsck --full --unreachable`',
          '`git init` and `git clean -fd`',
          '`git pull --rebase`',
        ],
        correctIndex: 1,
        explanation_vi:
          '`git reflog` ghi lại mọi dịch chuyển của HEAD, còn `git fsck --unreachable` quét trực tiếp các đối tượng còn sót trong `.git/objects`.',
        explanation_en:
          '`git reflog` tracks past HEAD pointers, and `git fsck --unreachable` finds orphaned objects still inside `.git/objects`.',
      },
      {
        id: 'q-11-2',
        question_vi: 'Ba loại đối tượng cốt lõi lưu nội dung và lịch sử trong `.git/objects` là gì?',
        question_en: 'What are the three core object types storing content and history in `.git/objects`?',
        options_vi: [
          'Header, Footer, Payload',
          'Blob, Tree, Commit',
          'Branch, Remote, Hook',
          'Diff, Patch, Index',
        ],
        options_en: [
          'Header, Footer, Payload',
          'Blob, Tree, Commit',
          'Branch, Remote, Hook',
          'Diff, Patch, Index',
        ],
        correctIndex: 1,
        explanation_vi:
          'Blob lưu nội dung tệp, Tree lưu cấu trúc thư mục ánh xạ tên tệp tới blob, và Commit lưu siêu dữ liệu cùng con trỏ tới Tree và commit cha.',
        explanation_en:
          'Blobs hold file data, Trees map filenames to blobs/subtrees, and Commits link snapshots with parent metadata.',
      },
    ],
    relatedLabIds: ['lab-11-git-history'],
  },

  {
    id: 'lesson-12-archives-office',
    track: 'disk',
    stageNumber: 4,
    orderInStage: 3,
    durationMin: 16,
    level: 'intermediate',
    title_vi: 'Phân tích Archive, Office OpenXML & Windows Artifacts',
    title_en: 'Archives, Office OpenXML & Windows Artifacts',
    summary_vi:
      'Giải phẫu cấu trúc tệp ZIP, nhận biết các tệp Office hiện đại (.docx/.xlsx/.pptm) là kho ZIP chứa XML/macro, và tổng quan dấu vết Windows như LNK, Prefetch và EVTX.',
    summary_en:
      'Dissect ZIP archive internals, inspect modern Office OpenXML documents (.docx/.xlsx/.pptm) as ZIP/XML containers, and review core Windows artifacts (LNK, Prefetch, EVTX).',
    objectives_vi: [
      'Nắm 3 phần của tệp ZIP: Local File Header, Central Directory và End of Central Directory (kèm Comment).',
      'Phân tích tài liệu Office hiện đại (`.docx`, `.xlsx`, `.pptm`) bằng cách giải nén và kiểm tra cấu trúc XML/macro.',
      'Hiểu dấu hiệu nhận diện mã hóa ZIP yếu (ZipCrypto / cờ pseudo-encryption) qua `zipinfo`.',
      'Nắm vai trò điều tra của 3 nhóm Windows Artifacts cốt lõi: LNK, Prefetch và Event Logs (EVTX).',
    ],
    objectives_en: [
      'Understand the three ZIP regions: Local File Header, Central Directory, and End of Central Directory (including comments).',
      'Inspect modern Office files (`.docx`, `.xlsx`, `.pptm`) by unzipping and reading XML/macro structures.',
      'Identify ZIP encryption flags and pseudo-encryption indicators using `zipinfo`.',
      'Summarize forensic value of three key Windows artifact classes: LNK, Prefetch, and EVTX.',
    ],
    content_vi: `## Giải phẫu tệp ZIP & Bẫy hay gặp

Một tệp ZIP chuẩn gồm ba phần: **Local File Header** (\`50 4B 03 04\`), **Central Directory** (\`50 4B 01 02\`) và **End of Central Directory** (\`50 4B 05 06\`).

Khi phân tích ZIP, luôn kiểm tra:

- **Archive Comment**: Chứa văn bản hoặc chuỗi mã hóa ẩn (\`unzip -z\`).
- **Pseudo-encryption**: Bit 0 của trường *General Purpose Bit Flag* bị bật lên \`1\` dù dữ liệu thực chất chưa mã hóa; chỉnh lại về \`0\` là giải nén được.
- **Thuật toán mã hóa**: \`zipinfo -v\` cho biết tệp dùng ZipCrypto (yếu hơn AES-256) và hiển thị CRC32 gốc của tệp bên trong.

## Office OpenXML (.docx, .xlsx, .pptm) thực chất là ZIP

Mọi định dạng Office từ 2007 trở đi đều là tệp nén ZIP chứa các tệp XML:

\`\`\`bash
unzip -l document.docx
unzip document.docx -d doc_out/
grep -rn "TRACE\\|http\\|base64" doc_out/
\`\`\`

Các vị trí hay giấu thông tin: \`docProps/core.xml\` (metadata tác giả), \`word/comments.xml\`, thư mục slide ẩn trong \`ppt/\`, hoặc tệp nhị phân \`vbaProject.bin\` (kiểm tra an toàn bằng \`olevba\` mà không cần mở Word).

## Tổng quan 3 nhóm Windows Artifacts cốt lõi

Trong các bài điều tra máy trạm Windows, 3 nguồn bằng chứng có giá trị cao nhất gồm:

- **LNK (Shortcut)**: Ghi lại đường dẫn gốc, thời điểm truy cập và số serial ổ đĩa của tệp người dùng từng mở.
- **Prefetch (\`.pf\`)**: Chứng minh một chương trình đã từng được thực thi, kèm số lần chạy và mốc thời gian gần nhất.
- **EVTX (Windows Event Logs)**: Nhật ký bảo mật, tạo tiến trình và thực thi script giúp dựng lại chuỗi hành vi.

## Lỗi hay gặp

- Mở tệp \`.docx\`/\`.pptm\` trực tiếp trong ứng dụng Office thay vì giải nén tĩnh để đọc XML/macro an toàn.
- Bỏ qua \`unzip -z\` và \`zipinfo -v\` khi thấy tệp ZIP hỏi mật khẩu hoặc chỉ chứa tệp mồi trống.
- Quên kiểm tra các tệp ẩn hoặc quan hệ liên kết trong thư mục \`_rels/\` của tài liệu OOXML.`,
    content_en: `## ZIP Structure & Classic Tricks

A standard ZIP archive has three sections: **Local File Headers** (\`50 4B 03 04\`), **Central Directory** (\`50 4B 01 02\`), and **End of Central Directory** (\`50 4B 05 06\`).

Always check three details when inspecting ZIP files:

- **Archive Comment**: Hidden notes inside EOCD (\`unzip -z\`).
- **Pseudo-encryption**: Bit 0 of the *General Purpose Bit Flag* set to \`1\` on unencrypted data; clearing the bit restores normal extraction.
- **Encryption metadata**: \`zipinfo -v\` reports whether an entry uses legacy ZipCrypto vs AES-256 along with stored CRC32 values.

## Modern Office Files (OOXML) Are ZIP Containers

Every \`.docx\`, \`.xlsx\`, and \`.pptm\` file is a ZIP archive of XML components:

\`\`\`bash
unzip -l document.docx
unzip document.docx -d doc_out/
grep -rn "TRACE\\|http\\|base64" doc_out/
\`\`\`

High-value locations include \`docProps/core.xml\` (author metadata), \`word/comments.xml\`, hidden files inside \`ppt/\`, and \`vbaProject.bin\` macros (inspect statically with \`olevba\` rather than opening Office).

## Three High-Value Windows Artifacts

During Windows workstation forensics, three artifact families anchor most investigations:

- **LNK (Shortcuts)**: Record target file paths, MAC timestamps, and volume serial numbers for opened files.
- **Prefetch (\`.pf\`)**: Provide evidence of program execution, run counts, and last-run timestamps.
- **EVTX (Event Logs)**: Capture authentication, process creation, and script execution telemetry.

## Common Pitfalls

- Opening untrusted \`.docx\`/\`.pptm\` files in Office instead of statically unzipping XML and running \`olevba\`.
- Skipping \`unzip -z\` and \`zipinfo -v\` on password-prompted or decoy-only ZIP files.
- Missing hidden targets referenced inside OOXML \`_rels/\` relationship files.`,
    commands: [
      {
        label: 'Xem chi tiết cấu trúc, cờ mã hóa và CRC của ZIP',
        cmd: 'zipinfo -v archive.zip',
        note_vi: 'Hiển thị phương thức nén, cờ mã hóa, CRC32 và comment từng mục.',
        note_en: 'Shows compression method, encryption flags, CRC32, and entry comments.',
      },
      {
        label: 'Giải nén tĩnh tài liệu Office OOXML',
        cmd: 'unzip report.docx -d docx_unpacked && ls -R docx_unpacked',
        note_vi: 'Khám phá toàn bộ cây XML, ảnh nhúng và tệp ẩn bên trong tài liệu.',
        note_en: 'Inspects XML parts, embedded media, and hidden files safely.',
      },
      {
        label: 'Kiểm tra macro VBA tĩnh bằng olevba',
        cmd: 'olevba suspicious.pptm',
        note_vi: 'Trích xuất mã macro mà không kích hoạt thực thi.',
        note_en: 'Extracts VBA macro source statically without executing code.',
      },
    ],
    quiz: [
      {
        id: 'q-12-1',
        question_vi: 'Cách phân tích an toàn và nhanh nhất để tìm dữ liệu ẩn trong tệp `.docx` hoặc `.pptm` là gì?',
        question_en: 'What is the safest and fastest way to inspect hidden data inside a `.docx` or `.pptm` file?',
        options_vi: [
          'Bật Enable Macros trong Microsoft Office để xem tệp chạy gì',
          'Giải nén tệp như một kho ZIP (`unzip`) rồi kiểm tra các tệp XML, thư mục ẩn và chạy `olevba` nếu có macro',
          'Đổi đuôi tệp sang `.png` rồi chạy `zsteg`',
          'Chạy `tshark` trên tệp tài liệu',
        ],
        options_en: [
          'Enable Macros in Microsoft Office to observe execution',
          'Unzip it as a ZIP archive (`unzip`) to inspect XML parts, hidden folders, and run `olevba` statically',
          'Rename the extension to `.png` and run `zsteg`',
          'Analyze the document using `tshark`',
        ],
        correctIndex: 1,
        explanation_vi:
          'Office OpenXML sử dụng cấu trúc ZIP + XML; giải nén tĩnh giúp thấy mọi thư mục ẩn, metadata và macro mà không có rủi ro thực thi.',
        explanation_en:
          'OOXML documents are ZIP containers of XML files; static extraction exposes hidden directories, metadata, and macros safely.',
      },
      {
        id: 'q-12-2',
        question_vi: 'Artifact nào trên Windows chủ yếu được dùng để chứng minh một tệp thực thi đã từng chạy trên máy và số lần chạy của nó?',
        question_en: 'Which Windows artifact primarily proves that an executable ran on a system along with its run count?',
        options_vi: ['Tệp PNG `IHDR`', 'Windows Prefetch (`.pf`)', 'Tệp `docProps/core.xml`', 'ZIP Central Directory'],
        options_en: ['PNG `IHDR`', 'Windows Prefetch (`.pf`)', '`docProps/core.xml`', 'ZIP Central Directory'],
        correctIndex: 1,
        explanation_vi:
          'Windows Prefetch (`.pf`) lưu tên chương trình, số lần thực thi và tối đa 8 mốc thời gian chạy gần nhất.',
        explanation_en:
          'Windows Prefetch (`.pf`) records the executable name, execution count, and recent run timestamps.',
      },
    ],
    relatedLabIds: ['lab-14-zip-comment'],
  },

  // =========================================================================
  // STAGE 5: MEMORY & LOGS
  // =========================================================================
  {
    id: 'lesson-13-log-timeline',
    track: 'memory-logs',
    stageNumber: 5,
    orderInStage: 1,
    durationMin: 16,
    level: 'intermediate',
    title_vi: 'Phân tích Log sự cố & Dựng Timeline',
    title_en: 'Incident Log Analysis & Timeline Reconstruction',
    summary_vi:
      'Xâu chuỗi nhật ký auth.log, Nginx/Apache access log và bash_history bằng grep/awk/jq để dựng dòng thời gian xâm nhập, phát hiện brute-force, webshell và hoạt động tuồn dữ liệu.',
    summary_en:
      'Correlate auth.log, Nginx/Apache web logs, and bash_history with grep, awk, and jq to reconstruct breach timelines and spot brute-force, webshells, and exfiltration.',
    objectives_vi: [
      'Hiểu vai trò liên kết đa nguồn log: truy cập mạng (web log), xác thực (`auth.log`) và hậu xâm nhập (`bash_history`).',
      'Lọc nhanh IP bất thường, tần suất đăng nhập lỗi và mã trạng thái HTTP bằng `grep`, `awk`, `sort`, `uniq -c`.',
      'Phân tích log định dạng JSON hiệu quả bằng `jq`.',
      'Quy đổi múi giờ về UTC khi ghép các mốc thời gian thành timeline thống nhất.',
    ],
    objectives_en: [
      'Correlate multi-source telemetry across web logs, authentication logs (`auth.log`), and shell history (`bash_history`).',
      'Aggregate suspicious IPs, failed logins, and HTTP status anomalies using `grep`, `awk`, `sort`, and `uniq -c`.',
      'Query structured JSON logs cleanly with `jq`.',
      'Normalize timestamps to UTC when building a unified incident timeline.',
    ],
    content_vi: `## Tư duy Dựng Timeline Sự cố

Một vụ xâm nhập hiếm khi để lại toàn bộ câu trả lời trong một dòng log duy nhất. Mục tiêu của nhà điều tra là nối 3 mắt xích theo trục thời gian **UTC**:

1. **Xâm nhập ban đầu**: Quét cổng, brute-force SSH (\`auth.log\`) hoặc khai thác ứng dụng web (\`access.log\`).
2. **Thực thi & Leo thang**: Lệnh gọi webshell, dùng \`sudo\`, tải công cụ hoặc chạy script (\`bash_history\`).
3. **Tuồn dữ liệu / C2**: Kết nối định kỳ (beacon), gửi payload mã hóa qua \`curl\`/\`POST\` hoặc tạo tệp nén tạm.

## Lọc nhanh trên dòng lệnh (grep / awk / jq)

\`\`\`bash
# Tìm IP đăng nhập SSH thất bại nhiều nhất rồi kiểm tra phiên thành công
grep "Failed password" auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -nr | head
grep -E "Accepted|sudo:" auth.log

# Thống kê IP và đường dẫn bất thường trong Nginx access.log
awk '{print $1, $7, $9}' nginx_access.log | grep -E "POST|\\.php|cmd=|404|500"

# Lọc log JSON bằng jq theo mức cảnh báo hoặc IP nguồn
jq -r 'select(.status >= 400) | "\\(.timestamp) \\(.src_ip) \\(.path)"' app.jsonl
\`\`\`

## Nhận diện dấu hiệu bất thường chính

- **Brute-force thành công**: Hàng loạt \`Failed password\` từ một IP, theo ngay sau bởi một dòng \`Accepted password\` cùng IP đó.
- **Webshell / C2 Beacon**: Nhiều request \`POST\` đều đặn tới một đường dẫn lạ (vd \`/uploads/img.php\`) hoặc User-Agent bất thường.
- **Dọn dấu vết**: Lệnh xóa log hoặc truyền chuỗi mã hóa Base64/XOR trong \`bash_history\`.

## Lỗi hay gặp

- Ghép mốc thời gian từ hai máy chủ khác múi giờ mà không chuẩn hóa về **UTC**, làm đảo lộn thứ tự nhân quả.
- Chỉ tìm mã lỗi \`200 OK\` mà bỏ qua chuỗi request \`404\`/\`403\` thể hiện giai đoạn dò quét ban đầu.
- Bỏ qua \`bash_history\` hoặc tệp ghi chú tạm nơi lưu tham số/khóa dùng để mã hóa dữ liệu tuồn ra ngoài.`,
    content_en: `## Incident Timeline Mindset

A compromise rarely lives inside a single log line. Your goal is to stitch three phases along a single **UTC** timeline:

1. **Initial Access**: Scanning, SSH brute-force (\`auth.log\`), or web exploitation (\`access.log\`).
2. **Execution & Escalation**: Webshell invocations, \`sudo\` usage, or tool staging (\`bash_history\`).
3. **Exfiltration / C2**: Periodic beacons, outbound \`curl\`/\`POST\` transfers, or encoded archive uploads.

## Fast CLI Triage (grep / awk / jq)

\`\`\`bash
# Rank top SSH brute-force IPs, then check successful logins
grep "Failed password" auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -nr | head
grep -E "Accepted|sudo:" auth.log

# Inspect suspicious requests and status codes in Nginx access.log
awk '{print $1, $7, $9}' nginx_access.log | grep -E "POST|\\.php|cmd=|404|500"

# Filter structured JSON logs with jq
jq -r 'select(.status >= 400) | "\\(.timestamp) \\(.src_ip) \\(.path)"' app.jsonl
\`\`\`

## Key Behavioral Indicators

- **Successful Brute-Force**: A burst of \`Failed password\` entries from one IP immediately followed by \`Accepted password\` from the same source.
- **Webshell / C2 Beacon**: Repeated \`POST\` traffic to an unusual script path or steady-interval callbacks with atypical User-Agents.
- **Staging & Obfuscation**: Encoded Base64/XOR pipelines or archive creation commands in \`bash_history\`.

## Common Pitfalls

- Merging logs from different timezones without normalizing to **UTC**, scrambling cause and effect.
- Filtering only \`200 OK\` responses and missing reconnaissance bursts (\`404\`/\`403\`).
- Overlooking \`bash_history\` or temporary memory dumps that reveal the exact encoding key used during exfiltration.`,
    commands: [
      {
        label: 'Lọc phiên đăng nhập thành công & sudo',
        cmd: 'grep -E "Accepted|sudo:" auth.log',
        note_vi: 'Xác định nhanh thời điểm và IP giành được quyền truy cập.',
        note_en: 'Pinpoints when and from which IP an attacker gained access.',
      },
      {
        label: 'Thống kê top IP gửi request trong web log',
        cmd: 'awk \'{print $1}\' nginx_access.log | sort | uniq -c | sort -nr | head -n 10',
        note_vi: 'Phát hiện IP dò quét hoặc gửi lượng request đột biến.',
        note_en: 'Surfaces scanning IPs or abnormal request spikes.',
      },
      {
        label: 'Lọc sự kiện lỗi từ log JSON bằng jq',
        cmd: 'jq -r \'select(.level=="error" or .status>=400) | "\\(.ts) \\(.ip) \\(.uri)"\' events.jsonl',
        note_vi: 'Trích gọn mốc thời gian, IP và đường dẫn từ log JSONL.',
        note_en: 'Extracts timestamp, IP, and URI cleanly from JSONL logs.',
      },
    ],
    quiz: [
      {
        id: 'q-13-1',
        question_vi: 'Bước bắt buộc khi ghép mốc thời gian từ nhiều nguồn log khác nhau (web server, SSH, máy trạm) thành một Timeline chung là gì?',
        question_en: 'What is essential when merging timestamps from multiple log sources into one incident timeline?',
        options_vi: [
          'Xóa toàn bộ các dòng có mã trạng thái 404',
          'Chuẩn hóa tất cả mốc thời gian về cùng một múi giờ (thường là UTC)',
          'Chuyển toàn bộ log sang định dạng PNG',
          'Chỉ giữ lại log của 5 phút cuối cùng',
        ],
        options_en: [
          'Delete all lines containing HTTP 404 status codes',
          'Normalize all timestamps to a single timezone (typically UTC)',
          'Convert all log files into PNG format',
          'Keep only the last 5 minutes of logs',
        ],
        correctIndex: 1,
        explanation_vi:
          'Mỗi thiết bị hoặc dịch vụ có thể ghi log theo giờ địa phương khác nhau; chuẩn hóa về UTC đảm bảo trình tự sự kiện chính xác.',
        explanation_en:
          'Services and hosts often log in different local timezones; normalizing to UTC preserves accurate chronological order.',
      },
      {
        id: 'q-13-2',
        question_vi: 'Chuỗi lệnh `awk \'{print $1}\' access.log | sort | uniq -c | sort -nr | head` dùng để làm gì?',
        question_en: 'What does `awk \'{print $1}\' access.log | sort | uniq -c | sort -nr | head` compute?',
        options_vi: [
          'Liệt kê các IP xuất hiện nhiều nhất theo thứ tự giảm dần trong `access.log`',
          'Xóa các dòng trùng lặp khỏi tệp `access.log` gốc',
          'Giải mã chuỗi Base64 trong cột đầu tiên',
          'Kiểm tra mã băm SHA-256 của từng dòng log',
        ],
        options_en: [
          'Ranks the most frequent source IPs in descending order from `access.log`',
          'Deletes duplicate lines from the original `access.log` file',
          'Base64-decodes the first column of the log',
          'Computes SHA-256 hashes for each log line',
        ],
        correctIndex: 0,
        explanation_vi:
          '`awk` lấy cột IP đầu tiên, `sort | uniq -c` đếm tần suất từng IP, và `sort -nr | head` xếp hạng giảm dần các IP nổi bật nhất.',
        explanation_en:
          '`awk` extracts the leading IP column, `sort | uniq -c` counts occurrences, and `sort -nr | head` lists top talkers.',
      },
    ],
    relatedLabIds: ['lab-12-breach-xor'],
  },

  {
    id: 'lesson-14-xor-decoding',
    track: 'memory-logs',
    stageNumber: 5,
    orderInStage: 2,
    durationMin: 16,
    level: 'intermediate',
    title_vi: 'Giải mã Payload: XOR, Base32/64, CyberChef & Python',
    title_en: 'Payload Decoding: XOR, Base32/64, CyberChef & Python',
    summary_vi:
      'Phân tích và giải mã các lớp che giấu dữ liệu kinh điển trong DFIR: chuỗi lồng Base64/Base32 + XOR 1 byte, XOR lặp khóa (repeating-key) và kỹ thuật crib dragging.',
    summary_en:
      'Reverse common DFIR obfuscation layers: stacked Base64/Base32 plus single-byte XOR, repeating-key XOR, and crib dragging with known flag prefixes.',
    objectives_vi: [
      'Hiểu tính chất đối xứng của phép XOR: `A ^ K = B` suy ra `B ^ K = A` và `A ^ B = K`.',
      'Viết script Python chuẩn giải mã chuỗi lồng nhiều tầng (Base64/Hex -> XOR).',
      'Brute-force khóa XOR 1 byte (256 khả năng) và tìm khóa nhiều byte bằng **crib dragging** (`TRACE{`, `picoCTF{`).',
      'Biết kết hợp chuỗi công thức (recipe) trong CyberChef để thử nghiệm nhanh.',
    ],
    objectives_en: [
      'Apply XOR invertibility: `A ^ K = B` implies `B ^ K = A` and `A ^ B = K`.',
      'Write clean Python decoders for multi-stage payloads (Base64/Hex followed by XOR).',
      'Brute-force single-byte XOR (256 keys) and recover repeating keys via **crib dragging** (`TRACE{`, `picoCTF{`).',
      'Chain multi-step recipes in CyberChef for rapid hypothesis testing.',
    ],
    content_vi: `## Tính chất vàng của phép XOR

Phép toán XOR (\`^\`) cực kỳ phổ biến để che giấu chuỗi trong log, mã độc và bộ nhớ vì nhẹ và tự đảo ngược:

- **Mã hóa & Giải mã giống nhau**: \`(plaintext ^ key) ^ key == plaintext\`.
- **Truy ngược khóa (Crib Dragging)**: Nếu biết trước phần mở đầu bản rõ (như \`TRACE{\`, \`http://\`, hoặc \`MZ\`), chỉ cần tính \`ciphertext[:n] ^ known_prefix\` là lộ ngay khóa!

## Giải mã nhiều tầng bằng Python

Trong thực tế, dữ liệu sau khi XOR thường chứa byte không in được nên hay được bọc thêm một lớp **Base64**, **Base32** hoặc **Hex** ở ngoài. Luôn bóc lớp bọc (decode Base64/Hex) **trước**, rồi mới XOR trên mảng byte thu được:

\`\`\`python
import base64

raw = base64.b64decode("FhADBxk+...")

# Thử khóa đã biết (ví dụ 0x42)
print(bytes(b ^ 0x42 for b in raw))

# Hoặc brute-force toàn bộ 256 khóa 1 byte và lọc theo tiền tố
for key in range(256):
    cand = bytes(b ^ key for b in raw)
    if b"TRACE{" in cand:
        print(hex(key), cand.decode("ascii", errors="ignore"))
\`\`\`

## Repeating-Key XOR & CyberChef

Với khóa nhiều byte lặp lại, dùng \`itertools.cycle(key)\` (hoặc \`raw[i] ^ key[i % len(key)]\`). Trong CyberChef, công thức **From Base64 -> XOR Brute Force** (nhập crib như \`TRACE{\`) giúp kiểm chứng giả thuyết chỉ trong vài giây.

## Lỗi hay gặp

- XOR trực tiếp lên chuỗi ký tự Base64 **trước** khi \`base64.b64decode\`, làm sai thứ tự giải mã ngược.
- Nhầm định dạng khóa (dùng ký tự ASCII \`"42"\` thay vì số nguyên hex \`0x42\`).
- Quên kiểm tra bảng mã **UTF-16LE** (đặc biệt với \`powershell -EncodedCommand\`) sau khi giải mã Base64.`,
    content_en: `## Core Properties of XOR

XOR (\`^\`) is widely used to obfuscate strings in logs, memory dumps, and scripts because it is fast and self-inverse:

- **Symmetric decryption**: \`(plaintext ^ key) ^ key == plaintext\`.
- **Key recovery (Crib Dragging)**: Knowing a plaintext prefix (such as \`TRACE{\`, \`http://\`, or \`MZ\`) directly yields the key via \`ciphertext[:n] ^ known_prefix\`.

## Multi-Stage Decoding in Python

Raw XOR output often contains non-printable bytes, so it is typically wrapped in **Base64**, **Base32**, or **Hex**. Always unwrap the outer encoding **first**, then apply XOR to the resulting bytes:

\`\`\`python
import base64

raw = base64.b64decode("FhADBxk+...")

# Apply a known single-byte key (e.g., 0x42)
print(bytes(b ^ 0x42 for b in raw))

# Or brute-force all 256 single-byte keys with a crib
for key in range(256):
    cand = bytes(b ^ key for b in raw)
    if b"TRACE{" in cand:
        print(hex(key), cand.decode("ascii", errors="ignore"))
\`\`\`

## Repeating-Key XOR & CyberChef

For multi-byte repeating keys, cycle the key bytes with \`raw[i] ^ key[i % len(key)]\`. In CyberChef, chaining **From Base64 -> XOR Brute Force** with a crib validates hypotheses in seconds.

## Common Pitfalls

- Applying XOR to the Base64 string **before** decoding Base64 (reversing the pipeline order).
- Treating a hex key like \`0x42\` as ASCII characters \`"42"\` instead of integer byte \`66\`.
- Forgetting to decode as **UTF-16LE** after Base64 decoding Windows PowerShell \`-EncodedCommand\` blobs.`,
    commands: [
      {
        label: 'Giải mã Base64 rồi XOR 1 byte bằng Python',
        cmd: 'python3 -c "import base64; b=base64.b64decode(\'BASE64_HERE\'); print(bytes(x^0x42 for x in b))"',
        note_vi: 'Thay `BASE64_HERE` và khóa `0x42` theo dữ liệu thực tế.',
        note_en: 'Replace `BASE64_HERE` and `0x42` with your target buffer and key.',
      },
      {
        label: 'Brute-force 256 khóa XOR 1 byte tìm tiền tố',
        cmd: 'python3 -c "import base64; b=base64.b64decode(\'BASE64_HERE\'); print([(hex(k), bytes(x^k for x in b)) for k in range(256) if b\'TRACE{\' in bytes(x^k for x in b)])"',
        note_vi: 'Tự động tìm mọi khóa 1 byte cho ra chuỗi chứa `TRACE{`.',
        note_en: 'Automatically finds any 1-byte key whose output contains `TRACE{`.',
      },
      {
        label: 'Giải mã PowerShell Base64 UTF-16LE',
        cmd: 'python3 -c "import base64; print(base64.b64decode(\'BASE64_HERE\').decode(\'utf-16-le\'))"',
        note_vi: 'Chuyển đúng bảng mã UTF-16LE của tham số `-EncodedCommand`.',
        note_en: 'Decodes Windows PowerShell `-EncodedCommand` UTF-16LE payloads.',
      },
    ],
    quiz: [
      {
        id: 'q-14-1',
        question_vi: 'Nếu một payload được tạo bằng cách XOR bản rõ với `0x42` rồi mã hóa Base64, thứ tự giải mã đúng là gì?',
        question_en: 'If a payload was created by XORing plaintext with `0x42` and then Base64-encoding it, what is the correct decoding order?',
        options_vi: [
          'XOR chuỗi Base64 với `0x42` trước, sau đó giải mã Base64',
          'Giải mã Base64 trước để lấy mảng byte gốc, sau đó XOR từng byte với `0x42`',
          'Giải mã Base32 rồi cộng thêm `0x42` vào từng byte',
          'Thứ tự nào cũng cho ra cùng một kết quả',
        ],
        options_en: [
          'XOR the Base64 string with `0x42` first, then Base64-decode',
          'Base64-decode first to recover the raw bytes, then XOR each byte with `0x42`',
          'Base32-decode and add `0x42` to each byte',
          'Either order produces the identical plaintext',
        ],
        correctIndex: 1,
        explanation_vi:
          'Giải mã nhiều tầng luôn đi ngược thứ tự mã hóa (LIFO): lớp bọc ngoài (Base64) phải được bóc trước khi áp dụng phép XOR.',
        explanation_en:
          'Layered decoding follows LIFO order: strip the outer Base64 transport encoding before reversing the inner XOR.',
      },
      {
        id: 'q-14-2',
        question_vi: 'Biết byte đầu của bản mã là `0x16` và byte đầu bản rõ là ký tự `T` (`0x54`), khóa XOR 1 byte bằng bao nhiêu?',
        question_en: 'Given first ciphertext byte `0x16` and known first plaintext byte `T` (`0x54`), what is the single-byte XOR key?',
        options_vi: ['`0x68`', '`0x42`', '`0x3E`', '`0x54`'],
        options_en: ['`0x68`', '`0x42`', '`0x3E`', '`0x54`'],
        correctIndex: 1,
        explanation_vi: 'Do tính chất XOR, `key = 0x16 ^ 0x54 = 0x42`. Đây là nền tảng của kỹ thuật crib dragging.',
        explanation_en: 'By XOR symmetry, `key = 0x16 ^ 0x54 = 0x42`, which is the basis of crib dragging.',
      },
    ],
    relatedLabIds: ['lab-12-breach-xor'],
  },

  {
    id: 'lesson-15-memory-volatility',
    track: 'memory-logs',
    stageNumber: 5,
    orderInStage: 3,
    durationMin: 20,
    level: 'advanced',
    title_vi: 'Memory Forensics với Volatility 3',
    title_en: 'Memory Forensics with Volatility 3',
    summary_vi:
      'Nắm quy trình điều tra ảnh RAM Windows/Linux bằng Volatility 3: xác định thông tin hệ thống, truy vết tiến trình, dòng lệnh, kết nối mạng, tệp mở trong bộ nhớ và trích xuất bằng chứng.',
    summary_en:
      'Follow a structured Volatility 3 workflow on RAM dumps: OS fingerprinting, process trees, command lines, network sockets, file scanning, file dumping, and credential extraction.',
    objectives_vi: [
      'Hiểu giá trị của RAM dump: lưu giữ tiến trình sống, khóa giải mã và dữ liệu chưa từng ghi ra ổ đĩa.',
      'Áp dụng thứ tự plugin cốt lõi của Volatility 3: `info` -> `pslist`/`pstree` -> `cmdline` -> `netscan`.',
      'Tìm và trích xuất tệp còn nằm trong bộ nhớ bằng `windows.filescan` và `windows.dumpfiles`.',
      'Biết kết hợp `strings` (ASCII & UTF-16LE) song song với Volatility 3 để không bỏ sót buffer tạm.',
    ],
    objectives_en: [
      'Understand why RAM dumps capture volatile processes, encryption keys, and fileless artifacts.',
      'Execute the core Volatility 3 sequence: `info` -> `pslist`/`pstree` -> `cmdline` -> `netscan`.',
      'Locate and extract cached files from memory using `windows.filescan` and `windows.dumpfiles`.',
      'Pair ASCII/UTF-16LE `strings` triage alongside Volatility 3 plugins for in-memory secrets.',
    ],
    content_vi: `## Tại sao Memory Forensics quan trọng?

Nhiều dữ liệu nhạy cảm — như tham số dòng lệnh, khóa XOR/AES, mã độc chạy trên RAM (fileless) hoặc nội dung clipboard — **chỉ tồn tại trong bộ nhớ khả biến (RAM)** và biến mất ngay khi tắt máy.

## Quy trình chuẩn với Volatility 3

Khác với Volatility 2 phải đoán thủ công \`--profile\`, **Volatility 3** tự động nhận diện bảng ký hiệu (ISF) của hệ điều hành. Luôn đi theo trình tự từ tổng quan đến trích xuất chi tiết:

1. **Nhận diện hệ điều hành**: \`windows.info\` (xác nhận phiên bản Windows, kiến trúc 64-bit và thời điểm dump).
2. **Kiểm tra tiến trình**: \`windows.pslist\` và \`windows.pstree\` (soi quan hệ tiến trình cha-con bất thường, vd \`cmd.exe\`/\`powershell.exe\` sinh ra từ Word hoặc dịch vụ web).
3. **Đọc tham số khởi chạy**: \`windows.cmdline\` (lộ script, đường dẫn payload hoặc chuỗi \`-enc\`).
4. **Kiểm tra mạng & tệp**: \`windows.netscan\` (kết nối C2), \`windows.filescan\` + \`windows.dumpfiles\` (trích tệp nằm trong cache RAM) và \`windows.hashdump\` (trích hash SAM khi cần).

\`\`\`bash
vol -f mem.raw windows.info
vol -f mem.raw windows.pstree
vol -f mem.raw windows.cmdline
vol -f mem.raw windows.netscan
vol -f mem.raw windows.filescan | grep -iE "flag|secret|desktop"
vol -f mem.raw windows.dumpfiles --virtaddr 0x<address>
\`\`\`

## Kết hợp Strings trên ảnh RAM

Khi ảnh bộ nhớ nhỏ hoặc chỉ là phần dump tiến trình (\`.dmp\`), quét nhanh \`strings -n 8\` (ASCII) và \`strings -e l -n 8\` (UTF-16LE) thường tìm ra ngay biến môi trường, mật khẩu hoặc khóa XOR đang nằm trong heap.

## Lỗi hay gặp

- Chạy \`windows.filescan\` rồi dump hàng trăm tệp ngẫu nhiên mà chưa xác định tiến trình khả nghi qua \`pstree\` và \`cmdline\`.
- Quên dùng \`windows.psscan\` (quét pool bộ nhớ) khi nghi ngờ tiến trình đã thoát hoặc bị ẩn khỏi danh sách liên kết của \`pslist\`.
- Quên chạy \`strings -e l\` trên dump Windows, bỏ sót toàn bộ chuỗi UTF-16LE trong bộ nhớ tiến trình.`,
    content_en: `## Why Memory Forensics Matters

Volatile artifacts—command-line arguments, XOR/AES keys, fileless malware, and active network sockets—exist **only in RAM** and vanish on shutdown.

## Structured Volatility 3 Workflow

Unlike Volatility 2, **Volatility 3** automatically detects OS symbol tables (ISF) without manual \`--profile\` flags. Follow a disciplined progression:

1. **Fingerprint OS**: \`windows.info\` verifies OS version, architecture, and capture timestamp.
2. **Inspect Processes**: \`windows.pslist\` and \`windows.pstree\` reveal anomalous parent-child chains (e.g., shells spawned by Office or web services).
3. **Review Arguments**: \`windows.cmdline\` exposes scripts, staged paths, and encoded arguments.
4. **Network, Files & Hashes**: \`windows.netscan\` (C2 connections), \`windows.filescan\` + \`windows.dumpfiles\` (extract cached files), and \`windows.hashdump\` (local SAM hashes when relevant).

\`\`\`bash
vol -f mem.raw windows.info
vol -f mem.raw windows.pstree
vol -f mem.raw windows.cmdline
vol -f mem.raw windows.netscan
vol -f mem.raw windows.filescan | grep -iE "flag|secret|desktop"
vol -f mem.raw windows.dumpfiles --virtaddr 0x<address>
\`\`\`

## Pairing Volatility with Strings

On smaller process dumps (\`.dmp\`) or quick triage, combining ASCII \`strings -n 8\` and UTF-16LE \`strings -e l -n 8\` rapidly surfaces environment variables, tokens, and in-memory keys.

## Common Pitfalls

- Dumping arbitrary files from \`filescan\` before scoping suspicious processes with \`pstree\` and \`cmdline\`.
- Forgetting \`windows.psscan\` when investigating terminated or unlinked hidden processes missing from \`pslist\`.
- Omitting UTF-16LE scanning (\`strings -e l\`) on Windows memory dumps.`,
    commands: [
      {
        label: 'Xem cây tiến trình và dòng lệnh (Vol 3)',
        cmd: 'vol -f mem.raw windows.pstree && vol -f mem.raw windows.cmdline',
        note_vi: 'Phát hiện tiến trình cha-con bất thường và tham số khởi chạy.',
        note_en: 'Reveals suspicious parent-child chains and process arguments.',
      },
      {
        label: 'Liệt kê kết nối mạng đang mở',
        cmd: 'vol -f mem.raw windows.netscan',
        note_vi: 'Tìm địa chỉ IP/cổng từ xa gắn với từng PID tiến trình.',
        note_en: 'Maps remote IPs and ports directly to owning process PIDs.',
      },
      {
        label: 'Tìm và trích tệp trong bộ nhớ',
        cmd: 'vol -f mem.raw windows.filescan | grep -iE "secret|flag" && vol -f mem.raw windows.dumpfiles --virtaddr 0x<addr>',
        note_vi: 'Lấy địa chỉ đối tượng tệp từ `filescan` rồi xuất tệp bằng `dumpfiles`.',
        note_en: 'Locate a file object address with `filescan`, then extract it via `dumpfiles`.',
      },
      {
        label: 'Quét chuỗi ASCII và UTF-16LE trong dump RAM',
        cmd: 'strings -n 8 mem.dmp | grep -iE "key|token|pass" && strings -e l -n 8 mem.dmp | grep -iE "key|token|pass"',
        note_vi: 'Rất hữu ích với tệp dump tiến trình hoặc tìm khóa mã hóa còn lưu trong bộ nhớ.',
        note_en: 'Useful on process dumps to surface cached keys or credentials.',
      },
    ],
    quiz: [
      {
        id: 'q-15-1',
        question_vi: 'Plugin Volatility 3 nào giúp xem toàn bộ tham số dòng lệnh đã dùng để khởi chạy từng tiến trình Windows?',
        question_en: 'Which Volatility 3 plugin displays the command-line arguments used to launch each Windows process?',
        options_vi: ['`windows.netscan`', '`windows.cmdline`', '`windows.hashdump`', '`windows.filescan`'],
        options_en: ['`windows.netscan`', '`windows.cmdline`', '`windows.hashdump`', '`windows.filescan`'],
        correctIndex: 1,
        explanation_vi:
          '`windows.cmdline` đọc cấu trúc PEB của tiến trình trong RAM để hiển thị đường dẫn thực thi và mọi tham số truyền vào.',
        explanation_en:
          '`windows.cmdline` parses each process PEB in memory to show the full executable path and arguments.',
      },
      {
        id: 'q-15-2',
        question_vi: 'Sự khác biệt chính giữa `windows.pslist` và `windows.psscan` trong Volatility 3 là gì?',
        question_en: 'What is the key difference between `windows.pslist` and `windows.psscan` in Volatility 3?',
        options_vi: [
          '`pslist` chỉ chạy trên Linux, còn `psscan` chạy trên Windows',
          '`pslist` duyệt danh sách tiến trình đang hoạt động, còn `psscan` quét pool bộ nhớ để tìm cả tiến trình đã thoát hoặc bị ẩn',
          '`psscan` tự động giải mã mật khẩu người dùng',
          'Hai plugin này hoàn toàn giống hệt nhau',
        ],
        options_en: [
          '`pslist` is for Linux only, while `psscan` is for Windows',
          '`pslist` walks the active process list, while `psscan` carves memory pools to spot terminated or unlinked processes',
          '`psscan` automatically cracks user password hashes',
          'Both plugins perform the exact same operation',
        ],
        correctIndex: 1,
        explanation_vi:
          '`pslist` đi theo danh sách liên kết đôi của kernel (dễ bị rootkit gỡ liên kết hoặc bỏ qua tiến trình đã thoát), còn `psscan` quét chữ ký pool `EPROCESS` trong RAM.',
        explanation_en:
          '`pslist` traverses the kernel doubly-linked list, whereas `psscan` scans memory pools for `EPROCESS` structures, surfacing exited or unlinked processes.',
      },
    ],
    relatedLabIds: ['lab-12-breach-xor'],
  },
];

export function getLessonsByTrack(track: TrackId): Lesson[] {
  return LESSONS.filter((lesson) => lesson.track === track).sort(
    (a, b) => a.orderInStage - b.orderInStage,
  );
}

export function getLessonById(id: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}
