import crypto from 'node:crypto';
import manifest from '../client/public/artifacts/manifest.json' with { type: 'json' };

export function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export const ROADMAP_MODULES = [
  {
    id: 'stage-1-triage',
    order_index: 1,
    track: 'triage',
    title_en: 'Stage 1: Binary Triage, Magic Bytes & Metadata',
    title_vi: 'Chặng 1: Phân loại Tệp, Magic Bytes & Siêu dữ liệu',
    summary_en: 'Build a repeatable 60-second triage workflow before jumping into heavy tools: identify real file types, inspect strings, repair corrupted headers, and extract EXIF/XMP metadata.',
    summary_vi: 'Xây dựng quy trình kiểm tra nhanh 60 giây trước khi mở công cụ nặng: xác định đúng định dạng thật, lọc chuỗi ký tự, sửa header hỏng và trích xuất metadata EXIF/XMP.',
    theory_en: `### Core Principle
Never trust a file extension. An attacker can rename a ZIP archive to \`avatar.jpg\` or zero out the first 8 bytes of a PNG so viewers fail to open it.

### 60-Second Triage Order
1. \`file <target>\` — inspects magic bytes at offset 0.
2. \`exiftool <target>\` — reads EXIF, JFIF comments, PNG \`tEXt\`, PDF Author/Producer fields.
3. \`strings -n 6 <target>\` — dumps printable ASCII (use \`-e l\` for UTF-16LE Windows strings).
4. \`xxd <target> | head -n 16\` — verifies magic signature manually against standard headers (\`89 50 4E 47\`, \`FF D8 FF\`, \`50 4B 03 04\`, \`25 50 44 46\`).

### Common Pitfalls
- Forgetting UTF-16LE strings inside Windows executables or memory dumps.
- Stopping at Base64 strings without checking Hex or URL-encoded metadata comments.`,
    theory_vi: `### Nguyên lý cốt lõi
Không bao giờ tin vào đuôi file (\`.png\`, \`.jpg\`, \`.bin\`). Kẻ tấn công có thể đổi tên file ZIP thành \`avatar.jpg\` hoặc xóa 8 byte đầu của PNG để phần mềm xem ảnh báo lỗi.

### Quy trình kiểm tra nhanh 60 giây
1. \`file <tệp>\` — nhận diện chữ ký byte (magic bytes) ở offset 0.
2. \`exiftool <tệp>\` — đọc EXIF, ghi chú JFIF/COM, chunk \`tEXt\` của PNG hoặc metadata PDF.
3. \`strings -n 6 <tệp>\` — trích xuất chuỗi ASCII in được (thêm \`-e l\` để đọc UTF-16LE trên Windows).
4. \`xxd <tệp> | head -n 16\` — đối chiếu thủ công header với bảng Magic Bytes chuẩn (\`89 50 4E 47\`, \`FF D8 FF\`, \`50 4B 03 04\`, \`25 50 44 46\`).

### Lỗi hay gặp
- Quên quét chuỗi UTF-16LE khi phân tích file Windows hoặc dump RAM.
- Thấy chuỗi hex hoặc Base64 trong metadata nhưng bỏ qua bước giải mã tiếp.`,
    commands: [
      { label: 'Nhận diện định dạng thật', cmd: 'file suspect.bin' },
      { label: 'Đọc toàn bộ metadata EXIF/tEXt', cmd: 'exiftool -a -u -g1 image.jpg' },
      { label: 'Tìm chuỗi ASCII & Base64', cmd: 'strings -n 6 suspect.bin | grep -iE "TRACE|CTF|flag|==$"' },
      { label: 'Xem 256 byte đầu bằng hex', cmd: 'xxd -l 256 suspect.bin' },
      { label: 'Sửa 8 byte PNG Magic bằng Python', cmd: "python3 -c 'd=bytearray(open(\"bad.png\",\"rb\").read()); d[:8]=b\"\\x89PNG\\r\\n\\x1a\\n\"; open(\"fixed.png\",\"wb\").write(d)'" }
    ],
    checklist: [
      { id: 'c1-1', en: 'Run file + xxd on unknown binary blobs', vi: 'Biết chạy file + xxd để xác định Magic Bytes của tệp lạ' },
      { id: 'c1-2', en: 'Repair corrupted PNG/JPEG header bytes', vi: 'Tự sửa được header PNG/JPEG bị hỏng bằng Python hoặc Hex Editor' },
      { id: 'c1-3', en: 'Extract hidden comments via exiftool', vi: 'Trích xuất được comment/metadata ẩn bằng exiftool' }
    ]
  },
  {
    id: 'stage-2-file-stego',
    order_index: 2,
    track: 'file-stego',
    title_en: 'Stage 2: File Carving, Polyglots & Steganography',
    title_vi: 'Chặng 2: Tách Tệp Lồng (Polyglot) & Giấu Tin (Stego)',
    summary_en: 'Detect files appended after EOF markers (IEND/FFD9), inspect PNG chunks with CRC verification, and extract LSB payloads from RGB images and PCM WAV audio.',
    summary_vi: 'Phát hiện tệp giấu sau điểm kết thúc (IEND/FFD9), kiểm tra cấu trúc chunk PNG và giải mã dữ liệu ẩn trong bit thấp nhất (LSB) của ảnh RGB và âm thanh WAV.',
    theory_en: `### File Structure & Polyglots
Most parsers stop reading when they hit an end marker: \`IEND\` (\`49 45 4E 44 AE 42 60 82\`) for PNG or \`FF D9\` for JPEG. Any ZIP, PDF, or text appended afterward is ignored by image viewers yet valid to \`binwalk\` or \`unzip\`.

### Least Significant Bit (LSB) Steganography
Changing the lowest bit (bit 0) of an 8-bit RGB channel or 16-bit PCM audio sample alters brightness/amplitude by 1/256 or 1/65536 — invisible to humans, trivial to extract programmatically by reading \`value & 1\` across consecutive pixels/samples.`,
    theory_vi: `### Cấu trúc tệp & Polyglot
Phần lớn trình xem ảnh dừng đọc ngay khi gặp marker kết thúc: \`IEND\` (\`49 45 4E 44 AE 42 60 82\`) với PNG hoặc \`FF D9\` với JPEG. Tệp ZIP hay văn bản nối phía sau không làm hỏng ảnh, nhưng \`binwalk\` và \`unzip\` vẫn tách ra nguyên vẹn.

### Kỹ thuật LSB (Least Significant Bit)
Thay đổi bit cuối cùng (bit 0) của kênh màu RGB 8-bit hoặc mẫu âm thanh PCM 16-bit chỉ làm lệch giá trị đúng 1 đơn vị — mắt và tai người không thể phân biệt, nhưng script Python chỉ cần gom \`sample & 1\` để ghép lại từng byte bí mật.`,
    commands: [
      { label: 'Quét chữ ký tệp lồng bên trong', cmd: 'binwalk -e polyglot.png' },
      { label: 'Kiểm tra cấu trúc & CRC của PNG', cmd: 'pngcheck -v suspect.png' },
      { label: 'Kiểm tra LSB nhanh trên ảnh PNG', cmd: 'zsteg -a stego.png' },
      { label: 'Tách ZIP từ offset cụ thể', cmd: 'dd if=polyglot.png of=out.zip bs=1 skip=7887' },
      { label: 'Đọc mẫu PCM 16-bit WAV bằng Python', cmd: 'python3 -c "import wave,struct; w=wave.open(\'a.wav\'); print(w.getparams())"' }
    ],
    checklist: [
      { id: 'c2-1', en: 'Carve embedded ZIP archives after PNG IEND', vi: 'Dùng binwalk/dd tách được tệp ZIP giấu sau IEND của PNG' },
      { id: 'c2-2', en: 'Write Python script to extract RGB LSB bits', vi: 'Viết được script Python đọc bit LSB từ pixel ảnh PNG' },
      { id: 'c2-3', en: 'Parse 16-bit PCM samples in WAV audio', vi: 'Biết đọc mẫu PCM trong file WAV để tìm dữ liệu ẩn' }
    ]
  },
  {
    id: 'stage-3-network',
    order_index: 3,
    track: 'network',
    title_en: 'Stage 3: Network Forensics (PCAP, HTTP, DNS & USB HID)',
    title_vi: 'Chặng 3: Điều tra Mạng (PCAP, HTTP, DNS & USB HID)',
    summary_en: 'Master Wireshark/tshark display filters, reconstruct TCP/HTTP streams, detect DNS tunneling exfiltration, and decode USB HID keyboard scancodes.',
    summary_vi: 'Thành thạo bộ lọc Wireshark/tshark, khôi phục luồng TCP/HTTP, phát hiện tuồn dữ liệu qua DNS tunneling và giải mã phím bấm từ gói tin USB HID.',
    theory_en: `### Triage a Capture File
Start with protocol hierarchy (\`tshark -r cap.pcapng -q -z io,phs\`) to spot unusual protocols or high-volume DNS/ICMP/USB traffic instead of scrolling blindly through thousands of packets.

### Key Patterns in CTF PCAPs
- **Cleartext HTTP/FTP/SMTP**: Follow TCP stream or export HTTP objects (\`tshark --export-objects http,./out\`).
- **DNS Exfiltration**: Subdomain labels carrying Hex or Base32 chunks (e.g. \`54524143.exfil.domain\`).
- **USB HID Keystrokes**: 8-byte interrupt data where byte 0 is modifier (\`0x02\` = Left Shift) and byte 2 is the HID Usage ID (\`0x04\` = 'a', \`0x1e\` = '1').`,
    theory_vi: `### Quy trình soi file PCAP/PCAPNG
Luôn chạy thống kê giao thức (\`tshark -r cap.pcapng -q -z io,phs\`) trước để thấy ngay giao thức bất thường (DNS dày đặc, HTTP POST, USB...) thay vì cuộn tay hàng nghìn gói tin.

### 3 dạng bài Network Forensics kinh điển
- **HTTP/FTP không mã hóa**: Dùng *Follow TCP Stream* hoặc trích xuất file trực tiếp (\`tshark --export-objects http,./out\`).
- **DNS Exfiltration**: Dữ liệu bị cắt nhỏ mã hóa Hex/Base32 nhét vào subdomain trước tên miền đích.
- **USB HID Keyboard**: Gói 8 byte trong đó byte 0 là phím bổ trợ (\`0x02\` = Shift) và byte 2 là mã phím HID Usage ID (\`0x04\` = 'a', \`0x1e\` = '1').`,
    commands: [
      { label: 'Thống kê phân cấp giao thức', cmd: 'tshark -r capture.pcapng -q -z io,phs' },
      { label: 'Lọc HTTP POST và xem nội dung', cmd: 'tshark -r capture.pcap -Y "http.request.method == POST" -V' },
      { label: 'Trích xuất file truyền qua HTTP', cmd: 'tshark -r capture.pcap --export-objects http,./http_out' },
      { label: 'Lấy danh sách tên miền truy vấn DNS', cmd: 'tshark -r dns.pcap -Y "dns.flags.response == 0" -T fields -e dns.qry.name' },
      { label: 'Trích payload UDP hoặc USB HID data', cmd: 'tshark -r usb.pcap -T fields -e data.data' }
    ],
    checklist: [
      { id: 'c3-1', en: 'Summarize protocols with tshark io,phs', vi: 'Biết dùng tshark io,phs để khoanh vùng giao thức bất thường' },
      { id: 'c3-2', en: 'Extract HTTP POST payloads and files', vi: 'Trích xuất được dữ liệu POST / file tải lên trong luồng HTTP' },
      { id: 'c3-3', en: 'Reassemble hex-encoded DNS exfiltration queries', vi: 'Ghép và giải mã được dữ liệu tuồn qua DNS subdomain' },
      { id: 'c3-4', en: 'Map USB HID scancodes including Shift modifier', vi: 'Giải mã được USB HID Usage ID kèm byte Shift' }
    ]
  },
  {
    id: 'stage-4-disk',
    order_index: 4,
    track: 'disk',
    title_en: 'Stage 4: Disk Images, File Carving & Git Forensics',
    title_vi: 'Chặng 4: Ảnh Đĩa, Khôi phục Tệp Đã Xóa & Git Forensics',
    summary_en: 'Inspect partition layouts, carve intact archives from unallocated disk sectors, recover deleted filesystem entries, and hunt secrets buried in Git commit history.',
    summary_vi: 'Phân tích bảng phân vùng, khôi phục tệp (file carving) từ vùng sector thô, phục hồi file đã xóa và truy vết bí mật nằm trong lịch sử commit của Git.',
    theory_en: `### Raw Disk Images & File Carving
Deleting a file usually only unlinks its directory entry/inode; the actual data blocks remain intact until overwritten. Tools like \`binwalk\`, \`foremost\`, or \`Sleuth Kit\` (\`mmls\`, \`fls\`, \`icat\`) recover files by scanning signatures or parsing filesystem metadata.

### Git Repository Forensics
Removing a secret in a later commit does **not** erase it from \`.git/objects\`. Commands like \`git log -p\`, \`git log --all --stat\`, or \`git reflog\` expose every historical blob.`,
    theory_vi: `### Ảnh đĩa thô & File Carving
Khi xóa file thông thường, hệ điều hành chỉ gỡ liên kết trong bảng mục lục/inode; dữ liệu thực tế vẫn nằm nguyên trên sector cho đến khi bị ghi đè. Có thể dùng \`Sleuth Kit\` (\`mmls\`, \`fls\`, \`icat\`) hoặc carving theo signature ZIP/PNG/PDF.

### Git Forensics
Việc xóa file bí mật ở commit sau hoàn toàn **không** xóa nó khỏi thư mục \`.git/objects\`. Các lệnh \`git log -p\`, \`git show <hash>\` hay \`git reflog\` cho phép khôi phục nguyên bản mọi commit cũ.`,
    commands: [
      { label: 'Xem bảng phân vùng ảnh đĩa', cmd: 'mmls disk.img' },
      { label: 'Liệt kê file (kể cả đã xóa) trong phân vùng', cmd: 'fls -r -p disk.img' },
      { label: 'Tìm offset header ZIP trong ảnh đĩa', cmd: 'grep -aobP "\\x50\\x4b\\x03\\x04" disk.img' },
      { label: 'Xem lịch sử mọi thay đổi trong Git', cmd: 'git log -p --all' },
      { label: 'Khôi phục commit treo (dangling)', cmd: 'git reflog && git fsck --lost-found' }
    ],
    checklist: [
      { id: 'c4-1', en: 'Locate file signatures inside raw disk images', vi: 'Tìm được offset chữ ký ZIP/PNG ẩn trong sector ảnh đĩa thô' },
      { id: 'c4-2', en: 'Recover deleted secrets from Git commit history', vi: 'Khôi phục được tệp bí mật đã xóa qua git log -p / git show' }
    ]
  },
  {
    id: 'stage-5-memory-logs',
    order_index: 5,
    track: 'memory-logs',
    title_en: 'Stage 5: Memory Dumps, Log Timelines & Malware Decoding',
    title_vi: 'Chặng 5: Phân tích RAM, Nhật ký Hệ thống & Giải mã Payload',
    summary_en: 'Correlate SSH/Nginx/shell logs into an attack timeline, inspect process strings in memory dumps, and reverse common XOR/Base64 obfuscation.',
    summary_vi: 'Xâu chuỗi log SSH/Nginx/bash_history thành dòng thời gian tấn công, tìm dấu vết tiến trình trong dump RAM và giải mã payload XOR/Base64.',
    theory_en: `### Incident Timeline Reconstruction
In DFIR challenges you rarely get a single file with the flag. You correlate timestamps across \`auth.log\` (initial access), \`nginx_access.log\` (payload delivery), \`bash_history\` (post-exploitation), and RAM strings (in-memory secrets or XOR keys).

### Volatility 3 & Quick XOR Triage
For full Windows/Linux RAM images, follow: \`windows.info\` -> \`windows.pslist\` / \`pstree\` -> \`windows.cmdline\` -> \`windows.filescan\` -> \`windows.dumpfiles\`. For suspicious encoded buffers, always test single-byte XOR + Base64.`,
    theory_vi: `### Dựng dòng thời gian sự cố (DFIR Timeline)
Ở bài tổng hợp, dấu vết rải rác qua nhiều nguồn: \`auth.log\` (xâm nhập ban đầu), \`nginx_access.log\` (tải payload), \`bash_history\` (lệnh kẻ tấn công gõ) và dump RAM (key hoặc buffer chưa ghi ra đĩa).

### Volatility 3 & Giải mã nhanh
Với dump RAM đầy đủ, chạy theo trình tự: \`windows.info\` -> \`windows.pslist\` -> \`windows.cmdline\` -> \`windows.filescan\` -> \`windows.dumpfiles\`. Với chuỗi nghi vấn, luôn thử Base64 kết hợp brute-force XOR 1 byte.`,
    commands: [
      { label: 'Liệt kê tiến trình RAM (Volatility 3)', cmd: 'vol -f mem.raw windows.pslist' },
      { label: 'Xem tham số dòng lệnh tiến trình', cmd: 'vol -f mem.raw windows.cmdline' },
      { label: 'Lọc IP đăng nhập thành công trong auth.log', cmd: 'grep -E "Accepted|sudo" auth.log' },
      { label: 'Giải mã Base64 + XOR 0x42 bằng Python', cmd: 'python3 -c "import base64; b=base64.b64decode(\'...\'); print(bytes(x^0x42 for x in b))"' }
    ],
    checklist: [
      { id: 'c5-1', en: 'Correlate timestamps across multiple log files', vi: 'Đối chiếu được mốc thời gian giữa auth.log, web log và bash_history' },
      { id: 'c5-2', en: 'Decode multi-stage Base64 + XOR obfuscated payloads', vi: 'Giải mã được chuỗi lồng Base64 + XOR 1 byte' },
      { id: 'c5-3', en: 'Know core Volatility 3 plugins order', vi: 'Nắm được thứ tự plugin cốt lõi của Volatility 3' }
    ]
  }
];

function fileEntry(id, fallbackName) {
  const m = manifest[id] || { filename: fallbackName, size: 0, sha256: '' };
  return [
    {
      name: m.filename,
      size: m.size,
      sha256: m.sha256,
      source: 'artifact',
      url: `/artifacts/${encodeURIComponent(m.filename)}`,
    },
  ];
}

export const BUILTIN_LABS = [
  {
    id: 'lab-01-strings',
    track: 'triage',
    difficulty: 'easy',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 01: Telemetry Needle',
    title_vi: 'Lab 01: Mò kim trong tệp nhị phân',
    description_en: 'An unknown telemetry blob `01_hidden_strings.bin` was recovered from a staging server. Inspect printable strings, ignore decoys, and decode the operator token.',
    description_vi: 'Thu được một tệp nhị phân lạ `01_hidden_strings.bin` từ máy chủ thử nghiệm. Hãy lọc các chuỗi ký tự in được, bỏ qua bẫy giả và giải mã token của người vận hành.',
    hints: [
      { en: 'Run `strings -n 8 01_hidden_strings.bin` or click "Soi nhanh Hex & Strings" right here.', vi: 'Chạy `strings -n 8 01_hidden_strings.bin` hoặc bấm nút "Soi nhanh Hex & Strings" ngay bên dưới.' },
      { en: 'Look for a string near `OPERATOR_TOKEN=` ending with `=` or Base64 characters.', vi: 'Tìm dòng chứa `OPERATOR_TOKEN=` có chuỗi kết thúc bằng dấu `=` (đặc trưng Base64).' },
      { en: 'Decode the Base64 token in Toolbox -> Decoder Workbench or `echo "..." | base64 -d`.', vi: 'Giải mã Base64 ở mục Toolbox -> Bộ giải mã hoặc lệnh `echo "..." | base64 -d`.' }
    ],
    writeup_en: 'Running `strings -n 8 01_hidden_strings.bin` reveals a decoy `FAKE_FLAG` and `OPERATOR_TOKEN=VFJBQ0V7c3RyMW5nc19hbmRfYjRzMzY0X2YxcnN0fQ==`. Decoding Base64 yields `TRACE{str1ngs_and_b4s364_f1rst}`.',
    writeup_vi: 'Chạy `strings -n 8 01_hidden_strings.bin` thấy 1 flag giả `FAKE_FLAG` và dòng `OPERATOR_TOKEN=VFJBQ0V7c3RyMW5nc19hbmRfYjRzMzY0X2YxcnN0fQ==`. Giải mã Base64 ra `TRACE{str1ngs_and_b4s364_f1rst}`.',
    files: fileEntry('lab-01-strings', '01_hidden_strings.bin'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{str1ngs_and_b4s364_f1rst}')
  },
  {
    id: 'lab-02-magic-png',
    track: 'triage',
    difficulty: 'easy',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 02: Broken Badge Header',
    title_vi: 'Lab 02: Sửa Magic Bytes ảnh PNG',
    description_en: 'Someone wiped the opening bytes of `02_magic_corrupt.png` so image viewers refuse to load it. Restore the standard PNG signature and inspect its metadata/chunks.',
    description_vi: 'Ai đó đã xóa mất phần byte mở đầu của tệp `02_magic_corrupt.png` khiến trình xem ảnh báo lỗi. Hãy khôi phục chữ ký PNG chuẩn và đọc chunk chứa thông tin bí mật.',
    hints: [
      { en: 'Check the first 8 bytes (`xxd -l 16 02_magic_corrupt.png`). Standard PNG begins with `89 50 4E 47 0D 0A 1A 0A`.', vi: 'Kiểm tra 8 byte đầu (`xxd -l 16 02_magic_corrupt.png`). Ảnh PNG chuẩn luôn mở đầu bằng `89 50 4E 47 0D 0A 1A 0A`.' },
      { en: 'After repairing the 4 zeroed bytes (`00 00 00 00` -> `89 50 4E 47`), run `exiftool` or `strings`.', vi: 'Sau khi sửa 4 byte `00 00 00 00` thành `89 50 4E 47`, chạy `exiftool` hoặc `strings` lên ảnh vừa sửa.' },
      { en: 'The flag is stored inside a PNG `tEXt` chunk labeled `Flag`.', vi: 'Flag nằm trong chunk `tEXt` có nhãn `Flag` của ảnh PNG.' }
    ],
    writeup_en: 'Replace bytes 0..3 (`00 00 00 00`) with `89 50 4E 47` to restore the PNG signature `89 50 4E 47 0D 0A 1A 0A`, then run `exiftool fixed.png` to read `Flag : TRACE{f1x_th3_png_m4g1c_byt3s}`.',
    writeup_vi: 'Thay 4 byte đầu `00 00 00 00` bằng `89 50 4E 47` để khôi phục header PNG chuẩn `89 50 4E 47 0D 0A 1A 0A`, rồi chạy `exiftool fixed.png` sẽ thấy `Flag : TRACE{f1x_th3_png_m4g1c_byt3s}`.',
    files: fileEntry('lab-02-magic-png', '02_magic_corrupt.png'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{f1x_th3_png_m4g1c_byt3s}')
  },
  {
    id: 'lab-03-exif-jpg',
    track: 'triage',
    difficulty: 'easy',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 03: Inspector Comment Dossier',
    title_vi: 'Lab 03: Ghi chú ẩn trong ảnh JPEG',
    description_en: 'Inspect `03_exif_dossier.jpg` with metadata tools. The field agent left a hex-encoded reference string inside the JPEG metadata.',
    description_vi: 'Kiểm tra tệp `03_exif_dossier.jpg` bằng công cụ đọc metadata. Đặc vụ hiện trường đã để lại một mã tham chiếu dạng Hex bên trong phần bình luận JPEG.',
    hints: [
      { en: 'Run `exiftool 03_exif_dossier.jpg` and check the `Comment` field.', vi: 'Chạy `exiftool 03_exif_dossier.jpg` và chú ý trường `Comment`.' },
      { en: 'Copy the long hexadecimal string after `inspector_ref=`.', vi: 'Sao chép chuỗi thập lục phân (Hex) dài sau `inspector_ref=`.' },
      { en: 'Convert Hex to ASCII in Toolbox -> Decoder Workbench.', vi: 'Chuyển đổi Hex sang ASCII tại mục Toolbox -> Bộ giải mã.' }
    ],
    writeup_en: '`exiftool 03_exif_dossier.jpg` prints `Comment : CaseNote: inspector_ref=54524143457b6d337434643474345f6e337633725f6c3133737d`. Hex-decoding yields `TRACE{m3t4d4t4_n3v3r_l13s}`.',
    writeup_vi: 'Lệnh `exiftool 03_exif_dossier.jpg` in ra `Comment : CaseNote: inspector_ref=54524143457b6d337434643474345f6e337633725f6c3133737d`. Giải mã Hex được `TRACE{m3t4d4t4_n3v3r_l13s}`.',
    files: fileEntry('lab-03-exif-jpg', '03_exif_dossier.jpg'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{m3t4d4t4_n3v3r_l13s}')
  },
  {
    id: 'lab-04-polyglot-zip',
    track: 'file-stego',
    difficulty: 'easy',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 04: Calm Gradient Polyglot',
    title_vi: 'Lab 04: Tệp ZIP ẩn sau ảnh PNG',
    description_en: 'This 64x64 gradient image `04_polyglot_archive.png` renders normally, yet its size seems suspiciously large. Check what hides past the PNG `IEND` marker.',
    description_vi: 'Ảnh gradient 64x64 `04_polyglot_archive.png` hiển thị hoàn toàn bình thường nhưng dung lượng có vẻ bất thường. Hãy kiểm tra xem thứ gì được nối sau marker `IEND`.',
    hints: [
      { en: 'Scan the image for embedded file signatures using `binwalk 04_polyglot_archive.png`.', vi: 'Quét chữ ký tệp lồng bên trong bằng `binwalk 04_polyglot_archive.png`.' },
      { en: 'Extract embedded files with `binwalk -e 04_polyglot_archive.png` or `unzip 04_polyglot_archive.png`.', vi: 'Giải nén trực tiếp bằng `binwalk -e 04_polyglot_archive.png` hoặc `unzip 04_polyglot_archive.png`.' },
      { en: 'Read `evidence/flag.txt` inside the extracted ZIP.', vi: 'Đọc tệp `evidence/flag.txt` vừa giải nén được.' }
    ],
    writeup_en: '`binwalk` detects a ZIP archive at offset `0x1ECF` right after PNG `IEND`. Running `unzip 04_polyglot_archive.png` extracts `evidence/flag.txt` containing `TRACE{p0lygl0t_z1p_aft3r_13nd}`.',
    writeup_vi: '`binwalk` phát hiện tệp ZIP tại offset `0x1ECF` ngay sau `IEND`. Chạy `unzip 04_polyglot_archive.png` tách được `evidence/flag.txt` chứa `TRACE{p0lygl0t_z1p_aft3r_13nd}`.',
    files: fileEntry('lab-04-polyglot-zip', '04_polyglot_archive.png'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{p0lygl0t_z1p_aft3r_13nd}')
  },
  {
    id: 'lab-05-lsb-png',
    track: 'file-stego',
    difficulty: 'medium',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 05: Red Channel Whisper (LSB)',
    title_vi: 'Lab 05: Giấu tin LSB trên kênh màu Đỏ',
    description_en: 'A message was embedded into the Least Significant Bit (LSB) of the Red channel in `05_lsb_pixels.png`, starting at pixel `(0,0)` across row 0 (MSB-first per byte, null-terminated).',
    description_vi: 'Một thông điệp đã được giấu vào bit thấp nhất (LSB) của kênh màu Đỏ (Red) trong ảnh `05_lsb_pixels.png`, bắt đầu từ pixel `(0,0)` dọc theo hàng 0 (MSB trước, kết thúc bằng byte `0x00`).',
    hints: [
      { en: 'Check `exiftool 05_lsb_pixels.png` to confirm bit ordering.', vi: 'Chạy `exiftool 05_lsb_pixels.png` để xác nhận thứ tự bit.' },
      { en: 'Decompress the `IDAT` chunk with Python `zlib` (or read RGB pixels via `PIL`/`Pillow` if installed). Each row in raw PNG data has 1 leading filter byte (`0`) followed by `3 * width` RGB bytes.', vi: 'Giải nén chunk `IDAT` bằng `zlib` trong Python (hoặc `Pillow`). Lưu ý mỗi hàng dữ liệu PNG thô có 1 byte filter ở đầu rồi mới tới `3 * width` byte RGB.' },
      { en: 'Take `r & 1` from each pixel on row 0, group into 8-bit bytes, and stop at `0x00`.', vi: 'Lấy `r & 1` của từng pixel trên hàng 0, ghép mỗi 8 bit thành 1 ký tự ASCII cho tới khi gặp `0x00`.' }
    ],
    writeup_en: 'Extracting the Red channel LSB bits along row 0 (MSB-first) with Python `zlib` (or `zsteg -a 05_lsb_pixels.png`) reveals `TRACE{lsb_r3d_ch4nn3l_s3cr3t}`.',
    writeup_vi: 'Đọc bit `r & 1` của kênh Đỏ trên hàng 0 (MSB trước) bằng Python hoặc `zsteg -a 05_lsb_pixels.png` thu được `TRACE{lsb_r3d_ch4nn3l_s3cr3t}`.',
    files: fileEntry('lab-05-lsb-png', '05_lsb_pixels.png'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{lsb_r3d_ch4nn3l_s3cr3t}')
  },
  {
    id: 'lab-06-wav-lsb',
    track: 'file-stego',
    difficulty: 'medium',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 06: 440Hz Carrier Wave (Audio LSB)',
    title_vi: 'Lab 06: Giấu tin LSB trong tệp âm thanh WAV',
    description_en: 'Listen or inspect `06_secret_wave.wav`: it sounds like an ordinary 440Hz tone, but the first audio samples carry an LSB-encoded secret.',
    description_vi: 'Nghe qua thì `06_secret_wave.wav` chỉ là âm đơn 440Hz bình thường, nhưng các mẫu âm thanh đầu tiên đang mang một chuỗi bí mật giấu ở bit LSB.',
    hints: [
      { en: 'Inspect metadata first (`exiftool 06_secret_wave.wav` or `strings`).', vi: 'Kiểm tra metadata trước (`exiftool 06_secret_wave.wav` hoặc `strings`).' },
      { en: 'Use Python stdlib `wave` and `struct` to unpack signed 16-bit little-endian PCM samples (`<h`).', vi: 'Dùng thư viện chuẩn `wave` và `struct` của Python để đọc các mẫu PCM 16-bit little-endian (`<h`).' },
      { en: 'Take `sample & 1` for the first 300 samples, pack every 8 bits (MSB-first) into bytes until `\\x00`.', vi: 'Lấy `sample & 1` của khoảng 300 mẫu đầu tiên, gom từng nhóm 8 bit (MSB trước) thành ký tự cho đến khi gặp byte `0x00`.' }
    ],
    writeup_en: 'Using Python `wave` to unpack 16-bit PCM frames and reading `sample & 1` MSB-first outputs `TRACE{w4v_lsb_aud10_st3g0}`.',
    writeup_vi: 'Dùng module `wave` đọc các mẫu PCM 16-bit rồi trích bit `sample & 1` (MSB trước) sẽ giải mã ra `TRACE{w4v_lsb_aud10_st3g0}`.',
    files: fileEntry('lab-06-wav-lsb', '06_secret_wave.wav'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{w4v_lsb_aud10_st3g0}')
  },
  {
    id: 'lab-07-http-pcap',
    track: 'network',
    difficulty: 'easy',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 07: Plaintext HTTP Exfiltration',
    title_vi: 'Lab 07: Đánh cắp dữ liệu qua HTTP không mã hóa',
    description_en: 'An employee workstation uploaded a sensitive backup over unencrypted HTTP in `07_http_leak.pcap`. Find the exfiltrated payload.',
    description_vi: 'Một máy trạm nội bộ đã tải bản sao lưu nhạy cảm qua kết nối HTTP không mã hóa trong tệp `07_http_leak.pcap`. Hãy tìm nội dung bị rò rỉ.',
    hints: [
      { en: 'Filter for HTTP traffic: `tshark -r 07_http_leak.pcap -Y http`.', vi: 'Lọc gói tin HTTP bằng `tshark -r 07_http_leak.pcap -Y http`.' },
      { en: 'Inspect the `POST /upload` packet details with `-V` or Follow TCP Stream in Wireshark.', vi: 'Xem chi tiết gói `POST /upload` bằng thêm cờ `-V` hoặc mở trong Wireshark -> Follow TCP Stream.' },
      { en: 'Look at the form-urlencoded `payload=` parameter.', vi: 'Kiểm tra tham số `payload=` trong thân request POST.' }
    ],
    writeup_en: 'Running `tshark -r 07_http_leak.pcap -Y http -V` (or `strings 07_http_leak.pcap`) displays the HTTP POST body `filename=secret_backup.txt&payload=TRACE{httP_pl41nt3xt_l34k}`.',
    writeup_vi: 'Chạy `tshark -r 07_http_leak.pcap -Y http -V` (hoặc Follow TCP Stream) sẽ thấy thân HTTP POST chứa `filename=secret_backup.txt&payload=TRACE{httP_pl41nt3xt_l34k}`.',
    files: fileEntry('lab-07-http-pcap', '07_http_leak.pcap'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{httP_pl41nt3xt_l34k}')
  },
  {
    id: 'lab-08-dns-exfil',
    track: 'network',
    difficulty: 'medium',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 08: DNS Subdomain Tunnel',
    title_vi: 'Lab 08: Tuồn dữ liệu qua truy vấn DNS',
    description_en: 'Firewall blocked HTTP uploads, so malware chunked a secret into DNS queries inside `08_dns_exfil.pcap`. Reconstruct the exfiltrated message.',
    description_vi: 'Tường lửa đã chặn HTTP nên mã độc băm nhỏ bí mật vào các truy vấn tên miền DNS trong `08_dns_exfil.pcap`. Hãy ghép lại thông điệp gốc.',
    hints: [
      { en: 'List all DNS queries with `tshark -r 08_dns_exfil.pcap -Y dns -T fields -e dns.qry.name`.', vi: 'Liệt kê toàn bộ tên miền truy vấn bằng `tshark -r 08_dns_exfil.pcap -Y dns -T fields -e dns.qry.name`.' },
      { en: 'Ignore `cdn.ubuntu.com` and `ntp.ubuntu.com`; focus on `*.exfil.tracelab.local`.', vi: 'Bỏ qua `cdn.ubuntu.com` và `ntp.ubuntu.com`; tập trung vào các subdomain của `exfil.tracelab.local`.' },
      { en: 'Concatenate the leftmost hex labels in order and decode Hex -> ASCII.', vi: 'Nối các chuỗi hex ở nhãn đầu tiên theo đúng thứ tự rồi giải mã từ Hex sang ASCII.' }
    ],
    writeup_en: 'Extracting the subdomains of `exfil.tracelab.local` gives `54524143457b646e735f74756e6e336c5f337866316c5f6334756768747d`, which hex-decodes to `TRACE{dns_tunn3l_3xf1l_c4ught}`.',
    writeup_vi: 'Nối các nhãn hex trước `.exfil.tracelab.local` được `54524143457b646e735f74756e6e336c5f337866316c5f6334756768747d`, giải mã Hex ra `TRACE{dns_tunn3l_3xf1l_c4ught}`.',
    files: fileEntry('lab-08-dns-exfil', '08_dns_exfil.pcap'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{dns_tunn3l_3xf1l_c4ught}')
  },
  {
    id: 'lab-09-usb-hid',
    track: 'network',
    difficulty: 'hard',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 09: Intercepted HID Keystrokes',
    title_vi: 'Lab 09: Giải mã thao tác gõ phím USB HID',
    description_en: 'A hardware keylogger forwarded raw 8-byte USB HID Boot Keyboard reports over UDP port 31337 in `09_usb_keylogger.pcap`. Recover every typed character.',
    description_vi: 'Một thiết bị keylogger phần cứng đã gửi các gói báo cáo bàn phím USB HID dài 8 byte qua cổng UDP 31337 trong `09_usb_keylogger.pcap`. Hãy khôi phục chuỗi phím đã gõ.',
    hints: [
      { en: 'Dump the UDP payloads: `tshark -r 09_usb_keylogger.pcap -Y "udp.dstport == 31337" -T fields -e data.data`.', vi: 'Trích payload UDP bằng `tshark -r 09_usb_keylogger.pcap -Y "udp.dstport == 31337" -T fields -e data.data`.' },
      { en: 'Each 8-byte report is `[modifier, reserved, keycode, 0,0,0,0,0]`. Skip all-zero key-release packets.', vi: 'Mỗi gói 8 byte có dạng `[modifier, reserved, keycode, 0,0,0,0,0]`. Bỏ qua các gói toàn số 0 (nhả phím).' },
      { en: 'USB HID Usage IDs: `0x04..0x1d` = `a..z` (Shift `modifier == 0x02` makes `A..Z`), `0x1e..0x27` = `1..9,0`, `0x2d` + Shift = `_`, `0x2f` + Shift = `{`, `0x30` + Shift = `}`.', vi: 'Bảng mã USB HID Usage ID: `0x04..0x1d` = `a..z` (nếu `modifier == 0x02` thì viết hoa `A..Z`), `0x1e..0x27` = `1..9,0`, `0x2d`+Shift=`_`, `0x2f`+Shift=`{`, `0x30`+Shift=`}`.' }
    ],
    writeup_en: 'Mapping non-zero 8-byte HID reports (byte 0 shift modifier, byte 2 USB HID Usage ID) yields `TRACE{h1d_k3ystr0k3_r3pl4y}`.',
    writeup_vi: 'Ánh xạ byte 0 (phím Shift) và byte 2 (HID Usage ID) của các gói khác 0 thu được chuỗi gõ phím `TRACE{h1d_k3ystr0k3_r3pl4y}`.',
    files: fileEntry('lab-09-usb-hid', '09_usb_keylogger.pcap'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{h1d_k3ystr0k3_r3pl4y}')
  },
  {
    id: 'lab-10-disk-carve',
    track: 'disk',
    difficulty: 'medium',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 10: Raw Sector Carving',
    title_vi: 'Lab 10: Khôi phục dữ liệu từ ảnh đĩa thô',
    description_en: 'The filesystem table on `10_carved_disk.img` (64 KB) was wiped with noise, but an intact archive still resides in unallocated sectors. Carve and extract it.',
    description_vi: 'Bảng mục lục tệp trên ảnh đĩa `10_carved_disk.img` (64 KB) đã bị phá hủy, nhưng một tệp nén vẫn còn nguyên vẹn trong các sector chưa cấp phát. Hãy carve và giải nén nó.',
    hints: [
      { en: 'Search for embedded archives using `binwalk 10_carved_disk.img`.', vi: 'Tìm chữ ký tệp nén bằng `binwalk 10_carved_disk.img`.' },
      { en: 'Look for a `PK\\x03\\x04` ZIP signature around offset `0x6400` (25600 decimal).', vi: 'Để ý chữ ký ZIP `50 4B 03 04` quanh offset `0x6400` (25600 thập phân).' },
      { en: 'Carve it out with `dd if=10_carved_disk.img of=carved.zip bs=1 skip=25600` (or `binwalk -e`) and unzip.', vi: 'Cắt tệp bằng `dd if=10_carved_disk.img of=carved.zip bs=1 skip=25600` (hoặc `binwalk -e`) rồi giải nén.' }
    ],
    writeup_en: '`binwalk 10_carved_disk.img` finds a ZIP archive at `0x6400`. Extracting `deleted_report.txt` reveals `TRACE{c4rv1ng_r4w_s3ct0rs}`.',
    writeup_vi: '`binwalk 10_carved_disk.img` tìm thấy tệp ZIP tại offset `0x6400`. Giải nén tệp `deleted_report.txt` nhận được `TRACE{c4rv1ng_r4w_s3ct0rs}`.',
    files: fileEntry('lab-10-disk-carve', '10_carved_disk.img'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{c4rv1ng_r4w_s3ct0rs}')
  },
  {
    id: 'lab-11-git-history',
    track: 'disk',
    difficulty: 'easy',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 11: Forgotten Commit Secrets',
    title_vi: 'Lab 11: Truy vết bí mật bị xóa trong Git',
    description_en: 'A developer accidentally committed credentials and deleted them in the next commit before archiving `11_git_history.tar.gz`. Recover the deleted secret.',
    description_vi: 'Một lập trình viên lỡ commit thông tin nhạy cảm rồi vội xóa đi ở commit ngay sau đó trước khi đóng gói `11_git_history.tar.gz`. Hãy khôi phục bí mật từ lịch sử Git.',
    hints: [
      { en: 'Extract the archive: `tar -xzf 11_git_history.tar.gz && cd audit-repo`.', vi: 'Giải nén: `tar -xzf 11_git_history.tar.gz && cd audit-repo`.' },
      { en: 'Inspect full commit diffs using `git log -p`.', vi: 'Xem toàn bộ lịch sử thay đổi bằng `git log -p`.' },
      { en: 'Check the removed lines in `credentials.env` from the initial commit.', vi: 'Xem nội dung `credentials.env` ở commit đầu tiên.' }
    ],
    writeup_en: 'Extracting `11_git_history.tar.gz` and running `git log -p` inside `audit-repo` reveals `API_SECRET=TRACE{g1t_h1st0ry_f0r3v3r}` in the initial commit.',
    writeup_vi: 'Giải nén `11_git_history.tar.gz` và chạy `git log -p` trong thư mục `audit-repo` sẽ thấy ngay `API_SECRET=TRACE{g1t_h1st0ry_f0r3v3r}` ở commit đầu tiên.',
    files: fileEntry('lab-11-git-history', '11_git_history.tar.gz'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{g1t_h1st0ry_f0r3v3r}')
  },
  {
    id: 'lab-12-breach-xor',
    track: 'memory-logs',
    difficulty: 'hard',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 12: Breach Timeline & XOR Exfil',
    title_vi: 'Lab 12: Dựng Timeline xâm nhập & Giải mã XOR',
    description_en: 'Unpack `12_breach_bundle.zip` containing `auth.log`, `nginx_access.log`, `bash_history`, and `mem_strings.dmp`. Reconstruct how the attacker exfiltrated data and decode the payload.',
    description_vi: 'Giải nén `12_breach_bundle.zip` gồm `auth.log`, `nginx_access.log`, `bash_history` và `mem_strings.dmp`. Hãy lần theo dấu vết tấn công và giải mã dữ liệu đã bị tuồn ra ngoài.',
    hints: [
      { en: 'Read `artifacts/bash_history` and `memory/mem_strings.dmp` after unzipping.', vi: 'Đọc `artifacts/bash_history` và `memory/mem_strings.dmp` sau khi giải nén.' },
      { en: 'Notice the Base64 buffer and the hint `XOR single-byte key = 0x42`.', vi: 'Chú ý chuỗi Base64 và ghi chú `XOR single-byte key = 0x42`.' },
      { en: 'Base64-decode first, then XOR every byte with `0x42` (or use Toolbox -> Decoder Workbench!).', vi: 'Giải mã Base64 trước, sau đó XOR từng byte với `0x42` (hoặc dùng ngay Toolbox -> Bộ giải mã).' }
    ],
    writeup_en: 'Both `bash_history` and `mem_strings.dmp` show `XOR_HINT_KEY=0x42` and Base64 buffer `FhADBxk+bhUhc3Z+cXM0LzEnfScxb3Y7MXFxZzE/`. Base64 decoding followed by XOR `0x42` yields `TRACE{l0g_t1m3l1n3_x0r_d3c0d3}`.',
    writeup_vi: 'Trong `bash_history` và `mem_strings.dmp` có khóa `0x42` và chuỗi Base64 `FhADBxk+bhUhc3Z+cXM0LzEnfScxb3Y7MXFxZzE/`. Giải mã Base64 rồi XOR từng byte với `0x42` cho ra `TRACE{l0g_t1m3l1n3_x0r_d3c0d3}`.',
    files: fileEntry('lab-12-breach-xor', '12_breach_bundle.zip'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{l0g_t1m3l1n3_x0r_d3c0d3}')
  },
  {
    id: 'lab-13-zerowidth',
    track: 'triage',
    difficulty: 'easy',
    is_starter: true,
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 13: Invisible Zero-Width Ink',
    title_vi: 'Lab 13: Chữ tàng hình Unicode Zero-Width',
    description_en: 'The notice file `13_zero_width_note.txt` looks like 3 plain lines, yet its byte count is much larger than visible text. Uncover the message hidden in zero-width Unicode characters.',
    description_vi: 'Tệp thông báo `13_zero_width_note.txt` nhìn tưởng chỉ có 3 dòng chữ ngắn bình thường, nhưng dung lượng byte lại lớn hơn hẳn số ký tự nhìn thấy. Hãy giải mã thông điệp giấu bằng ký tự Unicode không độ rộng.',
    hints: [
      { en: 'Inspect raw bytes (`xxd 13_zero_width_note.txt`) or check UTF-8 sequences `e2 80 8b` (`\\u200b`) and `e2 80 8c` (`\\u200c`).', vi: 'Soi hex (`xxd 13_zero_width_note.txt`) để thấy chuỗi byte lặp lại `e2 80 8b` (`\\u200b`) và `e2 80 8c` (`\\u200c`).' },
      { en: 'Map `\\u200b` -> `0` and `\\u200c` -> `1`, then pack every 8 bits (MSB-first) into ASCII.', vi: 'Quy đổi `\\u200b` -> `0` và `\\u200c` -> `1`, gom từng nhóm 8 bit (MSB trước) thành ký tự ASCII.' },
      { en: 'Or copy line 2 straight into Toolbox -> Decoder Workbench -> Zero-Width Unicode!', vi: 'Hoặc dán nguyên dòng 2 vào mục Toolbox -> Bộ giải mã -> Zero-Width Unicode!' }
    ],
    writeup_en: 'Line 2 contains 200 zero-width characters (`\\u200b` = 0, `\\u200c` = 1). Grouping 8 bits per byte yields `TRACE{z3r0_w1dth_un1c0d3}`.',
    writeup_vi: 'Dòng 2 chứa 200 ký tự tàng hình (`\\u200b` = 0, `\\u200c` = 1). Gom mỗi 8 bit thành 1 ký tự ASCII giải mã ra `TRACE{z3r0_w1dth_un1c0d3}`.',
    files: fileEntry('lab-13-zerowidth', '13_zero_width_note.txt'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{z3r0_w1dth_un1c0d3}')
  },
  {
    id: 'lab-14-zip-comment',
    track: 'file-stego',
    difficulty: 'easy',
    is_starter: true,
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 14: Archive Margin Note (ZIP Comment)',
    title_vi: 'Lab 14: Ghi chú ẩn trong ZIP Comment & Base32',
    description_en: '`14_zip_comment_clue.zip` only holds an empty decoy `readme.txt`, but the ZIP End-Of-Central-Directory carries a hidden archive comment encoded in Base32.',
    description_vi: 'Giải nén `14_zip_comment_clue.zip` chỉ thấy tệp mồi `readme.txt`, nhưng phần Archive Comment ở cuối cấu trúc ZIP lại đang chứa một chuỗi Base32 bí mật.',
    hints: [
      { en: 'Run `unzip -z 14_zip_comment_clue.zip` or `exiftool 14_zip_comment_clue.zip`.', vi: 'Chạy `unzip -z 14_zip_comment_clue.zip` hoặc `exiftool 14_zip_comment_clue.zip`.' },
      { en: 'Notice the uppercase string ending with `=` inside `base32_payload=`.', vi: 'Chú ý chuỗi chữ in hoa kết thúc bằng `=` sau `base32_payload=`.' },
      { en: 'Decode Base32 using Toolbox -> Decoder Workbench or `echo "..." | base32 -d`.', vi: 'Giải mã Base32 trong Toolbox -> Bộ giải mã hoặc lệnh `echo "..." | base32 -d`.' }
    ],
    writeup_en: '`unzip -z 14_zip_comment_clue.zip` prints `ARCHIVE_NOTE: base32_payload=KRJECQ2FPN5DC4C7MMYG23JTNZ2F65DSGFRWW7I=`, which Base32-decodes to `TRACE{z1p_c0mm3nt_tr1ck}`.',
    writeup_vi: '`unzip -z 14_zip_comment_clue.zip` in ra `base32_payload=KRJECQ2FPN5DC4C7MMYG23JTNZ2F65DSGFRWW7I=`. Giải mã Base32 ra `TRACE{z1p_c0mm3nt_tr1ck}`.',
    files: fileEntry('lab-14-zip-comment', '14_zip_comment_clue.zip'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{z1p_c0mm3nt_tr1ck}')
  },
  {
    id: 'lab-15-icmp-exfil',
    track: 'network',
    difficulty: 'medium',
    source_type: 'lab',
    source_name: 'TraceLab Built-in',
    source_url: '',
    local_dir: '',
    title_en: 'Lab 15: Ping Covert Channel (ICMP Exfil)',
    title_vi: 'Lab 15: Kênh ngầm đánh cắp dữ liệu qua ICMP Ping',
    description_en: 'Attackers bypassed strict TCP/UDP firewall rules by smuggling 2-byte payload chunks inside ICMP Echo Request packets in `15_icmp_ping_exfil.pcap`. Reconstruct the secret.',
    description_vi: 'Kẻ tấn công né tường lửa TCP/UDP bằng cách nhét từng mảnh 2 byte vào phần dữ liệu của các gói ICMP Echo Request (ping) trong `15_icmp_ping_exfil.pcap`. Hãy ghép lại bí mật.',
    hints: [
      { en: 'Filter ICMP Echo Requests: `tshark -r 15_icmp_ping_exfil.pcap -Y "icmp.type == 8" -T fields -e data.data`.', vi: 'Lọc gói ping đi bằng `tshark -r 15_icmp_ping_exfil.pcap -Y "icmp.type == 8" -T fields -e data.data`.' },
      { en: 'Concatenate all 4-hex-digit chunks (`5452`, `4143`, `457b`, ...) in sequence order.', vi: 'Nối toàn bộ các đoạn hex (`5452`, `4143`, `457b`, ...) theo đúng thứ tự gói tin.' },
      { en: 'Convert the combined Hex string to ASCII in Toolbox -> Decoder Workbench.', vi: 'Đưa chuỗi Hex ghép được vào Toolbox -> Bộ giải mã (Hex → Text).' }
    ],
    writeup_en: 'Concatenating `data.data` across ICMP Echo Requests gives `54524143457b31636d705f70316e675f6330763372745f6368346e6e336c7d`, decoding to `TRACE{1cmp_p1ng_c0v3rt_ch4nn3l}`.',
    writeup_vi: 'Ghép các trường `data.data` của gói ICMP type 8 thu được `54524143457b31636d705f70316e675f6330763372745f6368346e6e336c7d`, giải mã Hex ra `TRACE{1cmp_p1ng_c0v3rt_ch4nn3l}`.',
    files: fileEntry('lab-15-icmp-exfil', '15_icmp_ping_exfil.pcap'),
    flag_format: 'TRACE{...}',
    flag_hash: sha256('TRACE{1cmp_p1ng_c0v3rt_ch4nn3l}')
  }
];

export const CURATED_CRAWLED = [
  {
    id: 'curated-pico-information',
    track: 'triage',
    difficulty: 'easy',
    is_starter: true,
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Information (EXIF Base64 License)',
    title_vi: 'picoCTF — Information (Metadata EXIF mã hóa Base64)',
    description_en: 'One of the most famous beginner CTF Forensics problems: an ordinary cat JPEG stores a suspicious Base64-encoded string inside its `License` EXIF field.',
    description_vi: 'Bài mở đầu kinh điển nhất của picoCTF: một tấm ảnh mèo JPEG hoàn toàn bình thường nhưng ẩn chuỗi Base64 trong trường siêu dữ liệu `License` của EXIF.',
    hints: [
      { en: 'Inspect all metadata tags with `exiftool cat.jpg`.', vi: 'Đọc toàn bộ thẻ siêu dữ liệu bằng `exiftool cat.jpg`.' },
      { en: 'Decode the `License` field (`cGljb0NURnt...`) from Base64.', vi: 'Giải mã Base64 giá trị của trường `License` (`cGljb0NURnt...`).' }
    ],
    writeup_en: '### Technique Summary\n1. Run `exiftool cat.jpg` -> spot `License : cGljb0NURnt0aGVfbTN0YWRhdGFfMXNfbW9kaWZpZWR9`.\n2. Run `echo "..." | base64 -d` to recover the flag.',
    writeup_vi: '### Tóm tắt kỹ thuật\n1. Chạy `exiftool cat.jpg` → thấy trường `License : cGljb0NURnt0aGVfbTN0YWRhdGFfMXNfbW9kaWZpZWR9`.\n2. Giải mã Base64 để lấy flag hoàn chỉnh.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-pico-glory-garden',
    track: 'triage',
    difficulty: 'easy',
    is_starter: true,
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Glory of the Garden (Trailing EOI Bytes)',
    title_vi: 'picoCTF — Glory of the Garden (Chuỗi nối sau JPEG EOI)',
    description_en: 'A classic starter challenge where a JPEG displays cleanly yet carries plaintext appended right after the `FF D9` End-Of-Image marker.',
    description_vi: 'Bài mở đầu nổi tiếng: tệp ảnh JPEG hiển thị bình thường nhưng có dòng văn bản flag nối ngay phía sau marker kết thúc `FF D9`.',
    hints: [
      { en: 'Run `strings garden.jpg | tail -n 15` or `xxd garden.jpg | tail`.', vi: 'Chạy `strings garden.jpg | tail -n 15` hoặc `xxd garden.jpg | tail`.' }
    ],
    writeup_en: '### Technique Summary\nJPEG viewers stop decoding at `FF D9`. Checking trailing strings with `strings` or `xxd` immediately exposes the appended flag.',
    writeup_vi: '### Tóm tắt kỹ thuật\nTrình xem ảnh dừng đọc tại cặp byte `FF D9`. Dùng `strings` hoặc `xxd` ở cuối tệp sẽ thấy ngay flag nối thêm.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-pico-macrohard',
    track: 'triage',
    difficulty: 'easy',
    is_starter: true,
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — MacroHard WeakEdge (OOXML PPTM Archive)',
    title_vi: 'picoCTF — MacroHard WeakEdge (Giải phẫu file PowerPoint .pptm)',
    description_en: 'Modern Office files (`.docx`, `.xlsx`, `.pptm`) are actually ZIP archives! Unzipping the presentation uncovers hidden XML/slide folders containing spaced Base64.',
    description_vi: 'Định dạng Office hiện đại (`.docx`, `.xlsx`, `.pptm`) thực chất là tệp ZIP! Giải nén tệp PowerPoint này sẽ lộ ra thư mục ẩn chứa chuỗi Base64 bị tách khoảng trắng.',
    hints: [
      { en: 'Rename or unzip directly: `unzip Forensics\\ is\\ fun.pptm -d ppt_out`.', vi: 'Giải nén trực tiếp bằng `unzip "Forensics is fun.pptm" -d ppt_out`.' },
      { en: 'Look inside `ppt/slideMasters/hidden` and strip spaces before Base64 decoding.', vi: 'Kiểm tra `ppt/slideMasters/hidden`, bỏ dấu cách rồi giải mã Base64.' }
    ],
    writeup_en: '### Technique Summary\n1. `unzip` the `.pptm` file.\n2. Inspect `ppt/slideMasters/hidden`.\n3. Remove spaces (`tr -d " "`) and decode Base64.',
    writeup_vi: '### Tóm tắt kỹ thuật\n1. Giải nén `.pptm` như một file ZIP bình thường.\n2. Đọc tệp `ppt/slideMasters/hidden`.\n3. Xóa khoảng trắng rồi giải mã Base64.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-pico-matryoshka',
    track: 'file-stego',
    difficulty: 'easy',
    is_starter: true,
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Matryoshka Doll (Nested Polyglot)',
    title_vi: 'picoCTF — Matryoshka Doll (Búp bê Nga nhiều lớp ảnh-ZIP)',
    description_en: 'An image contains another image inside a trailing ZIP archive, repeated across multiple nested layers like Russian nesting dolls.',
    description_vi: 'Một bức ảnh chứa tệp nén ZIP ở cuối, giải nén ra lại thấy ảnh khác tiếp tục giấu tệp ZIP qua nhiều lớp lồng nhau.',
    hints: [
      { en: 'Run `binwalk -e` recursively (`binwalk -Me dolls.jpg`).', vi: 'Dùng `binwalk -Me dolls.jpg` để tách đệ quy hoặc bóc từng lớp bằng `binwalk -e`.' }
    ],
    writeup_en: '### Technique Summary\nRun `binwalk -Me dolls.jpg` (or peel layer by layer with `unzip`) until `flag.txt` appears in the innermost folder.',
    writeup_vi: '### Tóm tắt kỹ thuật\nChạy `binwalk -Me dolls.jpg` (hoặc `unzip` từng lớp) cho tới khi thấy `flag.txt` ở lớp trong cùng.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-png-ihdr-height',
    track: 'file-stego',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'CTF Famous Classics',
    source_url: 'https://ctftime.org/',
    local_dir: '',
    title_en: 'Classic CTF — Cropped PNG Height & IHDR CRC32 Bruteforce',
    title_vi: 'Kinh điển — Ảnh PNG bị cắt chiều cao & Brute-force IHDR CRC32',
    description_en: 'One of the most iconic PNG forensics tricks in CTF: the bottom half of an image containing the flag is hidden by shrinking the 4-byte height in `IHDR`, causing `pngcheck` to complain about an IHDR CRC mismatch.',
    description_vi: 'Chiêu kinh điển bậc nhất trong Image Forensics: kẻ ra đề sửa 4 byte chiều cao trong chunk `IHDR` nhỏ lại để giấu nửa dưới bức ảnh (nơi viết flag). `pngcheck` sẽ báo lỗi sai CRC của `IHDR`!',
    hints: [
      { en: 'Run `pngcheck -v image.png` to spot `CRC error in chunk IHDR`.', vi: 'Chạy `pngcheck -v image.png` để phát hiện `CRC error in chunk IHDR`.' },
      { en: 'Brute-force width/height pairs in Python until `zlib.crc32(b"IHDR" + ihdr_data)` matches the stored CRC!', vi: 'Viết vòng lặp Python thử các giá trị chiều cao `h` sao cho `zlib.crc32(b"IHDR" + ihdr_data)` khớp đúng CRC gốc ở cuối chunk IHDR.' }
    ],
    writeup_en: '### Technique Summary\nRead bytes 12..29 (`IHDR` type + 13-byte body + 4-byte target CRC). Loop `height` from 1..4000, pack `>IIBBBBB`, check `zlib.crc32(b"IHDR" + body) == target_crc`, write back the true height, and open the full image.',
    writeup_vi: '### Tóm tắt kỹ thuật\nĐọc chunk `IHDR` (byte 12..32), lấy 4 byte CRC chuẩn ở cuối chunk. Thử lần lượt chiều cao `h = 1..4000` trong Python đến khi `zlib.crc32(b"IHDR" + body)` khớp CRC gốc rồi ghi đè lại chiều cao thật để lộ phần ảnh bị cắt.',
    files: [],
    flag_format: 'CTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-audio-spectrogram',
    track: 'file-stego',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'CTF Famous Classics',
    source_url: 'https://ctftime.org/',
    local_dir: '',
    title_en: 'Classic CTF — Audio Spectrogram Hidden Text',
    title_vi: 'Kinh điển — Văn bản ẩn trong phổ tần số âm thanh (Spectrogram)',
    description_en: 'When a `.wav` or `.mp3` file sounds like robotic noise, switching from waveform view to Spectrogram (e.g., in Audacity or Sonic Visualiser) reveals letters painted across frequencies.',
    description_vi: 'Khi file `.wav`/`.mp3` phát ra tiếng rít điện tử kỳ lạ, chuyển từ dạng sóng (Waveform) sang biểu đồ phổ tần số (Spectrogram) sẽ thấy các ký tự flag được vẽ thẳng lên dải tần.',
    hints: [
      { en: 'Open in Sonic Visualiser -> Add Spectrogram layer, or generate via `sox audio.wav -n spectrogram`.', vi: 'Mở bằng Audacity / Sonic Visualiser (chế độ Spectrogram) hoặc chạy `sox audio.wav -n spectrogram -o spec.png`.' }
    ],
    writeup_en: '### Technique Summary\nRun `sox suspect.wav -n spectrogram -o out.png` or open in Audacity -> Track Dropdown -> Spectrogram (adjust max frequency to 20kHz) to read the painted flag.',
    writeup_vi: '### Tóm tắt kỹ thuật\nChạy `sox suspect.wav -n spectrogram -o out.png` hoặc mở bằng Audacity chuyển sang chế độ Spectrogram để đọc chữ hiện trên phổ tần.',
    files: [],
    flag_format: 'CTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-pico-wireshark-doo',
    track: 'network',
    difficulty: 'easy',
    is_starter: true,
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Wireshark doo dooo do doo (HTTP Stream & ROT13)',
    title_vi: 'picoCTF — Wireshark doo dooo (Luồng HTTP & ROT13)',
    description_en: 'Inspect a noisy packet capture and isolate an HTTP `200 OK` response carrying a Caesar/ROT13-shifted flag string.',
    description_vi: 'Lọc một tệp bắt gói tin nhiều giao thức nhiễu để tìm gói phản hồi HTTP `200 OK` chứa flag bị mã hóa dịch vòng ROT13.',
    hints: [
      { en: 'Filter `http.response.code == 200` and inspect `text/html` payloads.', vi: 'Lọc `http.response.code == 200` rồi Follow HTTP Stream.' }
    ],
    writeup_en: '### Technique Summary\n1. Filter `http.response.code == 200`.\n2. Follow HTTP stream on the suspicious response.\n3. Apply ROT13 (`Gur synt vf ...` -> `The flag is ...`).',
    writeup_vi: '### Tóm tắt kỹ thuật\n1. Lọc `http.response.code == 200`.\n2. Mở *Follow HTTP Stream* ở gói khả nghi.\n3. Giải mã ROT13 (`Gur synt vf ...` -> `The flag is ...`).',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-pico-shark-wire',
    track: 'network',
    difficulty: 'easy',
    is_starter: true,
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Shark on Wire 1 (Follow UDP Streams)',
    title_vi: 'picoCTF — Shark on Wire 1 (Truy vết luồng UDP)',
    description_en: 'Amidst decoy traffic and false flags in TCP streams, the real flag is sent one character at a time across a specific UDP stream.',
    description_vi: 'Giữa hàng loạt gói tin nhiễu và flag giả ở luồng TCP, flag thật được gửi từng ký tự một qua một luồng UDP riêng.',
    hints: [
      { en: 'Use `tshark -r capture.pcap -Y udp -z follow,udp,ascii,N` or cycle UDP streams in Wireshark.', vi: 'Dùng Wireshark → *Follow UDP Stream* duyệt qua các stream UDP (stream #2).' }
    ],
    writeup_en: '### Technique Summary\nIterate UDP streams (`tshark -r capture.pcap -q -z follow,udp,ascii,2`) instead of focusing only on TCP.',
    writeup_vi: '### Tóm tắt kỹ thuật\nDuyệt từng UDP stream (`tshark -r capture.pcap -q -z follow,udp,ascii,2`) để thấy chuỗi flag hoàn chỉnh.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-pico-tftp',
    track: 'network',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Trivial Flag Transfer Protocol (TFTP + Steghide)',
    title_vi: 'picoCTF — TFTP Packet Capture + ROT13 + Steghide',
    description_en: 'A multi-stage classic combining Network + Stego: export transferred TFTP files from PCAP, decode ROT13 instructions, install the `.deb` tool or extract `steghide` from `.bmp` images.',
    description_vi: 'Bài kết hợp Network + Stego rất nổi tiếng: xuất các file truyền qua giao thức TFTP trong PCAP, giải ROT13 đọc hướng dẫn và dùng `steghide` mở bí mật trong ảnh `.bmp`.',
    hints: [
      { en: 'Export TFTP objects: `tshark -r tftp.pcapng --export-objects tftp,./tftp_out`.', vi: 'Xuất file qua TFTP bằng `tshark -r tftp.pcapng --export-objects tftp,./tftp_out`.' },
      { en: 'Decode `instructions.txt` and `plan` with ROT13 to get the `steghide` passphrase.', vi: 'Giải mã ROT13 tệp `instructions.txt` và `plan` để lấy mật khẩu cho `steghide`.' }
    ],
    writeup_en: '### Technique Summary\n1. `tshark -r tftp.pcapng --export-objects tftp,./out` extracts `instructions.txt`, `plan`, `program.deb`, and 3 BMP pictures.\n2. ROT13 `plan` reveals the steghide passphrase `DUEDILIGENCE`.\n3. `steghide extract -sf picture3.bmp -p DUEDILIGENCE` yields `flag.txt`.',
    writeup_vi: '### Tóm tắt kỹ thuật\n1. Dùng `tshark --export-objects tftp,./out` lấy các tệp truyền qua TFTP.\n2. Giải mã ROT13 trong `instructions.txt` và `plan` ra mật khẩu `DUEDILIGENCE`.\n3. Chạy `steghide extract -sf picture3.bmp -p DUEDILIGENCE` để lấy `flag.txt`.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-usb-mouse-drawing',
    track: 'network',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'CTF Famous Classics',
    source_url: 'https://ctftime.org/',
    local_dir: '',
    title_en: 'Classic CTF — USB HID Mouse Coordinate Drawing',
    title_vi: 'Kinh điển — Tái dựng nét vẽ từ gói tin chuột USB HID',
    description_en: 'When a PCAP captures USB mouse movement (`usbhid.data` or `usb.capdata`), 4-byte or 8-byte packets encode button state and signed `(dx, dy)` deltas that draw text or flags when plotted.',
    description_vi: 'Khi tệp PCAP bắt lưu lượng chuột USB (`usbhid.data` / `usb.capdata`), mỗi gói chứa trạng thái nút bấm và độ lệch tọa độ có dấu `(dx, dy)`. Cộng dồn và vẽ lại sẽ hiện ra chữ hoặc flag.',
    hints: [
      { en: 'Extract `usbhid.data` with `tshark -r mouse.pcapng -Y "usb.transfer_type == 0x01" -T fields -e usbhid.data`.', vi: 'Trích `usbhid.data` bằng `tshark -r mouse.pcapng -Y "usb.transfer_type == 0x01" -T fields -e usbhid.data`.' }
    ],
    writeup_en: '### Technique Summary\nParse signed 8-bit integers `(dx, dy)` from mouse HID reports, accumulate `(x += dx, y -= dy)`, and plot points whenever left-click (`button & 1`) is pressed.',
    writeup_vi: '### Tóm tắt kỹ thuật\nĐọc số nguyên có dấu 8-bit `(dx, dy)` từ các byte tọa độ, cộng dồn `(x += dx, y -= dy)` và vẽ điểm khi bit nhấn chuột trái (`button & 1`) bật.',
    files: [],
    flag_format: 'CTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-https-sslkeylog',
    track: 'network',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'Wireshark DFIR Classic',
    source_url: 'https://wiki.wireshark.org/TLS',
    local_dir: '',
    title_en: 'Classic CTF — Decrypting TLS/HTTPS Traffic with SSLKEYLOGFILE',
    title_vi: 'Kinh điển — Giải mã lưu lượng HTTPS bằng tệp SSLKEYLOGFILE',
    description_en: 'When a challenge pairs a `.pcapng` full of TLS traffic with a `keylog.txt` (`CLIENT_RANDOM ...`), Wireshark or `tshark` decrypts the HTTPS payloads transparently.',
    description_vi: 'Khi đề bài cung cấp một tệp `.pcapng` chứa toàn TLS/HTTPS kèm theo tệp `sslkeylog.txt` (`CLIENT_RANDOM ...`), Wireshark/`tshark` sẽ giải mã toàn bộ nội dung HTTPS bên trong.',
    hints: [
      { en: 'Pass `-o tls.keylog_file:keylog.txt` to `tshark` or configure Preferences -> Protocols -> TLS in Wireshark.', vi: 'Truyền `-o tls.keylog_file:keylog.txt` vào `tshark` hoặc nạp file trong Wireshark -> Preferences -> Protocols -> TLS.' }
    ],
    writeup_en: '### Technique Summary\nRun `tshark -r traffic.pcapng -o tls.keylog_file:keylog.txt -Y http -V` (or `--export-objects http,./out`) to read decrypted HTTPS requests and responses.',
    writeup_vi: '### Tóm tắt kỹ thuật\nChạy `tshark -r traffic.pcapng -o tls.keylog_file:keylog.txt -Y http -V` để đọc thẳng nội dung HTTP sau khi giải mã lớp TLS.',
    files: [],
    flag_format: 'CTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-pico-disk-sleuth',
    track: 'disk',
    difficulty: 'easy',
    is_starter: true,
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Disk, disk, sleuth! (srch_strings on Raw Image)',
    title_vi: 'picoCTF — Disk, disk, sleuth! (Quét chuỗi trên ảnh đĩa thô)',
    description_en: 'A gentle introduction to Disk Forensics: before mounting partitions, run `srch_strings` (Sleuth Kit) or `strings` on a `.flag.img` disk image.',
    description_vi: 'Bài nhập môn Disk Forensics nổi tiếng: trước khi mount phân vùng phức tạp, chỉ cần dùng `srch_strings` hoặc `strings` quét qua ảnh đĩa `.img` để tìm dấu vết flag.',
    hints: [
      { en: 'Run `srch_strings dds1-alpine.flag.img | grep picoCTF`.', vi: 'Chạy `srch_strings dds1-alpine.flag.img | grep picoCTF` (hoặc `strings`).' }
    ],
    writeup_en: '### Technique Summary\nUncompress the `.img.gz` with `gunzip` and run `srch_strings <image> | grep picoCTF`.',
    writeup_vi: '### Tóm tắt kỹ thuật\nGiải nén `.img.gz` bằng `gunzip` rồi chạy `srch_strings <file.img> | grep picoCTF`.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-sleuthkit-deleted',
    track: 'disk',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'picoCTF Famous Classics',
    source_url: 'https://play.picoctf.org/',
    local_dir: '',
    title_en: 'picoCTF — Sleuthkit Apprentice (Partition & Deleted Inode Recovery)',
    title_vi: 'picoCTF — Sleuthkit Apprentice (Phân vùng & Khôi phục Inode)',
    description_en: 'Given a multi-partition `.img` disk image, compute partition offsets using `mmls`, list deleted entries with `fls -o <offset> -r`, and extract unlinked files via `icat`.',
    description_vi: 'Với ảnh đĩa nhiều phân vùng `.img`, dùng `mmls` tìm offset sector, liệt kê file đã xóa bằng `fls -o <offset> -r`, và khôi phục nguyên bản nội dung qua `icat`.',
    hints: [
      { en: 'Pass the starting sector offset (`-o <start_sector>`) from `mmls` to `fls` and `icat`.', vi: 'Truyền đúng số sector bắt đầu (`-o <start_sector>`) từ `mmls` sang `fls` và `icat`.' }
    ],
    writeup_en: '### Technique Summary\n1. `mmls disk.img` -> note Linux/NTFS start sector (e.g. `2048`).\n2. `fls -o 2048 -r disk.img | grep "*"` to spot deleted entries and inode numbers.\n3. `icat -o 2048 disk.img <inode> > recovered.bin`.',
    writeup_vi: '### Tóm tắt kỹ thuật\n1. Chạy `mmls disk.img` lấy sector bắt đầu (vd `2048`).\n2. Chạy `fls -o 2048 -r disk.img | grep "*"` để tìm file đã xóa và mã inode.\n3. Chạy `icat -o 2048 disk.img <inode> > recovered.bin`.',
    files: [],
    flag_format: 'picoCTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-git-reflog-dangling',
    track: 'disk',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'CTF Famous Classics',
    source_url: 'https://ctftime.org/',
    local_dir: '',
    title_en: 'Classic CTF — Git Reflog, Branches & Dangling Blobs',
    title_vi: 'Kinh điển — Khôi phục nhánh ẩn & Dangling Objects trong Git',
    description_en: 'When `git log` looks clean, attackers or developers may have used `git reset --hard`, orphaned branches, or `git stash`. `git fsck --lost-found` and `git reflog` recover unreachable objects.',
    description_vi: 'Khi `git log` trông sạch sẽ, dữ liệu vẫn có thể nằm ở nhánh ẩn, `git stash`, hoặc commit bị `reset --hard`. `git reflog` và `git fsck --lost-found` giúp lôi hết object bị treo ra.',
    hints: [
      { en: 'Check `git branch -a`, `git tag`, `git stash list`, `git reflog`, and `git fsck --full --unreachable`.', vi: 'Kiểm tra lần lượt `git branch -a`, `git reflog`, `git stash list`, và `git fsck --lost-found`.' }
    ],
    writeup_en: '### Technique Summary\nRun `git reflog` and `git fsck --lost-found`, then inspect every hash in `.git/lost-found/commit` or `other` with `git show <hash>`.',
    writeup_vi: '### Tóm tắt kỹ thuật\nChạy `git reflog` và `git fsck --lost-found`, rồi soi từng hash bằng `git show <hash>` để đọc lại blob/commit đã bị tách nhánh.',
    files: [],
    flag_format: 'CTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-evtx-powershell',
    track: 'memory-logs',
    difficulty: 'medium',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'Blue Team / CyberDefenders Classic',
    source_url: 'https://cyberdefenders.org/',
    local_dir: '',
    title_en: 'DFIR Classic — Windows EVTX Event ID 4104 & Encoded PowerShell',
    title_vi: 'DFIR Kinh điển — Truy vết PowerShell -EncodedCommand trong Windows EVTX',
    description_en: 'In Windows Incident Response CTFs, attackers run `powershell.exe -enc <base64_utf16le>`. Hunting Event ID `4688` (Process Creation) and `4104` (Script Block Logging) uncovers the payload.',
    description_vi: 'Trong các bài điều tra Windows thực tế, kẻ tấn công hay chạy `powershell -enc <chuỗi>`. Lọc Event ID `4688` (tạo tiến trình) và `4104` (PowerShell Script Block) sẽ tóm được toàn bộ payload UTF-16LE.',
    hints: [
      { en: 'Remember PowerShell `-EncodedCommand` encodes UTF-16LE bytes in Base64, not UTF-8!', vi: 'Lưu ý `-EncodedCommand` của PowerShell mã hóa Base64 từ chuỗi **UTF-16LE** chứ không phải UTF-8!' }
    ],
    writeup_en: '### Technique Summary\nParse `.evtx` with `chainsaw` or `python-evtx`, extract the Base64 argument after `-enc`, decode Base64, and decode as `utf-16-le`.',
    writeup_vi: '### Tóm tắt kỹ thuật\nĐọc file `.evtx` bằng `chainsaw` hoặc `EvtxECmd`, trích chuỗi Base64 sau `-enc`, giải mã Base64 rồi giải mã theo bảng mã `utf-16-le`.',
    files: [],
    flag_format: 'CTF{...}',
    flag_hash: ''
  },
  {
    id: 'curated-vol3-memory-hunt',
    track: 'memory-logs',
    difficulty: 'hard',
    is_iconic: true,
    source_type: 'crawled',
    source_name: 'DFIR Memory Playbook',
    source_url: 'https://volatility3.readthedocs.io/',
    local_dir: '',
    title_en: 'Volatility 3 Windows Memory Investigation Flow',
    title_vi: 'Quy trình điều tra Dump RAM Windows bằng Volatility 3',
    description_en: 'A structured workflow for inspecting Windows `.raw`/`.vmem` memory images: process lineage, suspicious command lines, injected handles, cached files, and SAM password hashes.',
    description_vi: 'Quy trình chuẩn khi phân tích ảnh RAM Windows `.raw`/`.vmem`: kiểm tra cây tiến trình, dòng lệnh bất thường, tệp đang mở trong bộ nhớ và trích xuất hash mật khẩu.',
    hints: [
      { en: 'Start with `windows.pstree` and `windows.cmdline` before dumping files.', vi: 'Luôn chạy `windows.pstree` và `windows.cmdline` trước khi trích xuất file.' }
    ],
    writeup_en: '### Technique Summary\n1. `vol -f mem.raw windows.pstree`\n2. `vol -f mem.raw windows.cmdline`\n3. `vol -f mem.raw windows.filescan | grep -iE "flag|secret|desktop"`\n4. `vol -f mem.raw windows.dumpfiles --virtaddr <addr>`',
    writeup_vi: '### Tóm tắt kỹ thuật\n1. `vol -f mem.raw windows.pstree`\n2. `vol -f mem.raw windows.cmdline`\n3. `vol -f mem.raw windows.filescan | grep -iE "flag|secret|desktop"`\n4. `vol -f mem.raw windows.dumpfiles --virtaddr <địa_chỉ>`',
    files: [],
    flag_format: 'CTF{...}',
    flag_hash: ''
  }
];

export const AUTO_FEED_SOURCES = [
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2019_picoCTF/shark_on_wire_1.md',
    sourceName: 'Auto-Crawl · Dvd848/picoCTF',
  },
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2021_picoCTF/Wireshark_doo_dooo_do_doo.md',
    sourceName: 'Auto-Crawl · Dvd848/picoCTF',
  },
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2021_picoCTF/MacroHard_WeakEdge.md',
    sourceName: 'Auto-Crawl · Dvd848/picoCTF',
  },
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2021_picoCTF/Disk_disk_sleuth.md',
    sourceName: 'Auto-Crawl · Dvd848/picoCTF',
  },
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2024_GoogleCTF_BQ/CorruptedZipFile.md',
    sourceName: 'Auto-Crawl · Dvd848/GoogleCTF',
  },
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2022_IntentCTF/Forensic_Tea_Party.md',
    sourceName: 'Auto-Crawl · Dvd848/IntentCTF',
  },
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2021_picoCTF/Disk_disk_sleuth_2.md',
    sourceName: 'Auto-Crawl · Dvd848/picoCTF',
  },
  {
    repo: 'Dvd848/CTFs',
    branch: 'master',
    path: '2021_picoCTF/Wireshark_twoo_twooo_two_twoo.md',
    sourceName: 'Auto-Crawl · Dvd848/picoCTF',
  },
];

export const CRAWL_PRESETS = [
  {
    id: 'picoctf-dvd848',
    name: 'picoCTF Forensics Writeups (Dvd848/CTFs)',
    description_vi: 'Kho bài giải picoCTF Forensics chi tiết kèm lệnh thực hành',
    description_en: 'Detailed picoCTF Forensics writeups with step-by-step commands',
    repo: 'Dvd848/CTFs',
    paths: [
      '2021_picoCTF/Matryoshka_doll.md',
      '2021_picoCTF/Wireshark_doo_dooo_do_doo.md',
      '2021_picoCTF/MacroHard_WeakEdge.md',
      '2021_picoCTF/Trivial_Flag_Transfer_Protocol.md',
      '2021_picoCTF/Disk_disk_sleuth.md',
    ],
  },
  {
    id: 'ctf-archives-forensics',
    name: 'CTF Archives — Classic Forensics (sajjadium)',
    description_vi: 'Tuyển tập đề và hướng dẫn Forensics từ nhiều giải CTF quốc tế',
    description_en: 'Curated Forensics challenges from international CTF competitions',
    repo: 'sajjadium/ctf-archives',
    searchDir: 'picoCTF',
  },
];

export const FLAG_HASH_MAP = Object.fromEntries(
  BUILTIN_LABS.filter((l) => l.flag_hash).map((l) => [l.id, l.flag_hash])
);

export function getPublicChallenges() {
  return [...BUILTIN_LABS, ...CURATED_CRAWLED].map((c) => ({
    id: c.id,
    track: c.track,
    difficulty: c.difficulty,
    is_starter: Boolean(c.is_starter || c.difficulty === 'easy'),
    is_iconic: Boolean(c.is_iconic),
    auto_crawled: false,
    source_type: c.source_type,
    source_name: c.source_name,
    source_url: c.source_url,
    local_dir: c.local_dir,
    title_en: c.title_en,
    title_vi: c.title_vi,
    description_en: c.description_en,
    description_vi: c.description_vi,
    hints: c.hints,
    writeup_en: c.writeup_en,
    writeup_vi: c.writeup_vi,
    files: c.files,
    flag_format: c.flag_format,
    has_flag_check: Boolean(c.flag_hash),
    solved: false,
    solved_at: null,
    user_notes: '',
    created_at: new Date(0).toISOString(),
  }));
}
