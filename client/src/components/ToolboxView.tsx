import { useMemo, useState } from 'react';
import { Check, Copy, FileUp, Wrench } from 'lucide-react';

const MAGIC_SIGNATURES: Array<{ hex: string; name: string; desc: string }> = [
  { hex: '89 50 4E 47 0D 0A 1A 0A', name: 'PNG', desc: 'Ảnh PNG (kết thúc bằng IEND: 49 45 4E 44 AE 42 60 82)' },
  { hex: 'FF D8 FF', name: 'JPEG', desc: 'Ảnh JPEG (kết thúc bằng EOI: FF D9)' },
  { hex: '47 49 46 38 39 61', name: 'GIF89a', desc: 'Ảnh GIF động' },
  { hex: '50 4B 03 04', name: 'ZIP / DOCX / APK', desc: 'Tệp nén PKZIP' },
  { hex: '1F 8B 08', name: 'GZIP', desc: 'Tệp nén .gz / .tar.gz' },
  { hex: '25 50 44 46', name: 'PDF', desc: 'Tài liệu %PDF-' },
  { hex: 'D4 C3 B2 A1 / A1 B2 C3 D4', name: 'PCAP', desc: 'libpcap network capture (little/big endian)' },
  { hex: '0A 0D 0D 0A', name: 'PCAPNG', desc: 'PCAP Next Generation Section Header Block' },
  { hex: '52 49 46 46', name: 'RIFF / WAV / AVI', desc: 'Container đa phương tiện RIFF' },
  { hex: '7F 45 4C 46', name: 'ELF', desc: 'Tệp thực thi Linux' },
  { hex: '4D 5A', name: 'PE / EXE / DLL', desc: 'Tệp thực thi Windows MZ' },
  { hex: '53 51 4C 69 74 65 20 66', name: 'SQLite 3', desc: 'Cơ sở dữ liệu SQLite format 3' },
  { hex: '45 6C 66 46 69 6C 65', name: 'EVTX', desc: 'Windows Event Log (.evtx)' },
];

const CHEATSHEET_ITEMS = [
  { cat: 'Triage', title: 'Kiểm tra Magic Bytes & loại file', cmd: 'file -b sample.bin && xxd -l 64 sample.bin' },
  { cat: 'Triage', title: 'Đọc chuỗi UTF-16LE (Windows)', cmd: 'strings -e l -n 6 memory.dmp' },
  { cat: 'Stego', title: 'Tìm & tách file giấu sau ảnh', cmd: 'binwalk -Me suspect.png' },
  { cat: 'Stego', title: 'Kiểm tra LSB / chunk ảnh PNG', cmd: 'zsteg -a image.png && pngcheck -v image.png' },
  { cat: 'Network', title: 'Thống kê giao thức PCAP', cmd: 'tshark -r cap.pcapng -q -z io,phs' },
  { cat: 'Network', title: 'Xuất toàn bộ file qua HTTP', cmd: 'tshark -r cap.pcap --export-objects http,./http_files' },
  { cat: 'Network', title: 'Trích tên miền truy vấn DNS', cmd: 'tshark -r cap.pcap -Y "dns.flags.response == 0" -T fields -e dns.qry.name' },
  { cat: 'Disk', title: 'Phân vùng & file đã xóa (Sleuth Kit)', cmd: 'mmls disk.img && fls -o 2048 -r disk.img' },
  { cat: 'Disk', title: 'Khôi phục commit Git đã xóa file', cmd: 'git log -p --all' },
  { cat: 'Memory', title: 'Volatility 3 tiến trình & dòng lệnh', cmd: 'vol -f mem.raw windows.pstree && vol -f mem.raw windows.cmdline' },
];

function detectClientMagic(bytes: Uint8Array): string {
  const startsWith = (sig: number[]) => sig.every((v, i) => bytes[i] === v);
  if (bytes.length >= 8 && startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'PNG Image';
  if (bytes.length >= 8 && startsWith([0x00, 0x00, 0x00, 0x00, 0x0d, 0x0a, 0x1a, 0x0a])) return 'Corrupted PNG (4 byte đầu bị xóa thành 00)';
  if (bytes.length >= 3 && startsWith([0xff, 0xd8, 0xff])) return 'JPEG Image';
  if (bytes.length >= 4 && startsWith([0x50, 0x4b, 0x03, 0x04])) return 'ZIP / Office Archive';
  if (bytes.length >= 4 && startsWith([0x25, 0x50, 0x44, 0x46])) return 'PDF Document';
  if (bytes.length >= 4 && (startsWith([0xd4, 0xc3, 0xb2, 0xa1]) || startsWith([0xa1, 0xb2, 0xc3, 0xd4]))) return 'libpcap Capture';
  if (bytes.length >= 4 && startsWith([0x0a, 0x0d, 0x0d, 0x0a])) return 'PCAPNG Capture';
  if (bytes.length >= 4 && startsWith([0x52, 0x49, 0x46, 0x46])) return 'RIFF / WAV Audio';
  if (bytes.length >= 3 && startsWith([0x1f, 0x8b, 0x08])) return 'GZIP Archive';
  if (bytes.length >= 4 && startsWith([0x7f, 0x45, 0x4c, 0x46])) return 'Linux ELF Binary';
  return 'Không khớp chữ ký phổ biến (Raw Binary / Text)';
}

function formatHexDump(bytes: Uint8Array): string {
  const lines: string[] = [];
  const limit = Math.min(bytes.length, 512);
  for (let off = 0; off < limit; off += 16) {
    const slice = bytes.subarray(off, off + 16);
    const hex = Array.from(slice, (b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
    const ascii = Array.from(slice, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
    lines.push(`${off.toString(16).padStart(8, '0')}  ${hex}  |${ascii}|`);
  }
  return lines.join('\n');
}

function caesarShift(str: string, shift: number): string {
  return str.replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + shift + 26) % 26) + base);
  });
}

export function ToolboxView() {
  // 1. File Header & Hex Inspector
  const [fileReport, setFileReport] = useState<{
    name: string;
    size: number;
    magic: string;
    hex: string;
    strings: string[];
  } | null>(null);

  // 2. Decoder Workbench
  const [decoderInput, setDecoderInput] = useState('VFJBQ0V7c3RyMW5nc19hbmRfYjRzMzY0X2YxcnN0fQ==');
  const [decoderMode, setDecoderMode] = useState<
    'b64-dec' | 'b64-enc' | 'hex-dec' | 'hex-enc' | 'url-dec' | 'rot13' | 'xor-brute' | 'b64-xor-brute'
  >('b64-dec');

  // 3. Cheat sheet filter
  const [sheetQuery, setSheetQuery] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleInspectLocalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const slice = file.slice(0, 4096);
    const buf = new Uint8Array(await slice.arrayBuffer());
    const textLatin = Array.from(buf, (b) => String.fromCharCode(b)).join('');
    const strings = textLatin.match(/[\x20-\x7e]{5,}/g) || [];
    setFileReport({
      name: file.name,
      size: file.size,
      magic: detectClientMagic(buf),
      hex: formatHexDump(buf),
      strings: strings.slice(0, 35),
    });
  };

  const decodedResult = useMemo(() => {
    const raw = decoderInput.trim();
    if (!raw) return '';
    try {
      if (decoderMode === 'b64-dec') {
        const bin = atob(raw.replace(/\s+/g, ''));
        const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      }
      if (decoderMode === 'b64-enc') {
        const bytes = new TextEncoder().encode(raw);
        return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
      }
      if (decoderMode === 'hex-dec') {
        const clean = raw.replace(/[^0-9a-fA-F]/g, '');
        const bytes = new Uint8Array(Math.floor(clean.length / 2));
        for (let i = 0; i < bytes.length; i++) {
          bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
        }
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      }
      if (decoderMode === 'hex-enc') {
        return Array.from(new TextEncoder().encode(raw), (b) => b.toString(16).padStart(2, '0')).join('');
      }
      if (decoderMode === 'url-dec') {
        return decodeURIComponent(raw);
      }
      if (decoderMode === 'rot13') {
        return caesarShift(raw, 13);
      }
      if (decoderMode === 'xor-brute' || decoderMode === 'b64-xor-brute') {
        let bytes: Uint8Array;
        if (decoderMode === 'b64-xor-brute') {
          const bin = atob(raw.replace(/\s+/g, ''));
          bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
        } else {
          bytes = new TextEncoder().encode(raw);
        }
        const candidates: string[] = [];
        for (let k = 1; k <= 255; k++) {
          const dec = Array.from(bytes, (b) => b ^ k);
          const printableCount = dec.filter((c) => c >= 32 && c <= 126).length;
          if (printableCount === dec.length) {
            const txt = String.fromCharCode(...dec);
            const star = /(TRACE|CTF|pico|flag|\{)/i.test(txt) ? ' ★' : '';
            candidates.push(`0x${k.toString(16).padStart(2, '0')}${star}: ${txt}`);
          }
        }
        return candidates.length > 0 ? candidates.join('\n') : 'Không có khóa XOR 1-byte nào cho chuỗi ASCII thuần túy.';
      }
    } catch (err) {
      return `Lỗi giải mã: ${(err as Error).message}`;
    }
    return '';
  }, [decoderInput, decoderMode]);

  const filteredSheet = useMemo(() => {
    const q = sheetQuery.trim().toLowerCase();
    if (!q) return CHEATSHEET_ITEMS;
    return CHEATSHEET_ITEMS.filter(
      (i) => i.cat.toLowerCase().includes(q) || i.title.toLowerCase().includes(q) || i.cmd.toLowerCase().includes(q)
    );
  }, [sheetQuery]);

  const copyText = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedCmd(txt);
      setTimeout(() => setCopiedCmd(null), 1500);
    } catch {}
  };

  return (
    <section aria-labelledby="toolbox-heading" style={{ display: 'grid', gap: '1.15rem' }}>
      <div className="page-header">
        <div>
          <h2 id="toolbox-heading">Toolbox & Cheat Sheet Điều tra Số</h2>
          <p>
            Soi nhanh Magic Bytes trực tiếp trên trình duyệt (chỉ đọc 4 KB đầu, an toàn cho RAM), giải mã Base64/Hex/XOR và tra cứu lệnh thực chiến.
          </p>
        </div>
      </div>

      <div className="grid-2">
        {/* File Header Inspector */}
        <div className="panel" style={{ display: 'grid', gap: '0.75rem', alignContent: 'start' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <FileUp size={17} />
            <span>1. Soi Magic Bytes & Hex (Client-side)</span>
          </h3>
          <input
            type="file"
            aria-label="Chọn tệp trên máy để soi 4 KB đầu"
            onChange={handleInspectLocalFile}
            className="input"
          />
          {fileReport && (
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              <div style={{ fontSize: '0.88rem' }}>
                <strong className="mono">{fileReport.name}</strong> ({fileReport.size.toLocaleString('en-US')} bytes)
                <div style={{ color: 'var(--evidence)', fontWeight: 600 }}>Nhận diện: {fileReport.magic}</div>
              </div>
              <pre className="hex-dump">{fileReport.hex}</pre>
              {fileReport.strings.length > 0 && (
                <details className="forensic-details">
                  <summary>Chuỗi ASCII tìm thấy ({fileReport.strings.length})</summary>
                  <div className="details-body">
                    <pre className="hex-dump">{fileReport.strings.join('\n')}</pre>
                  </div>
                </details>
              )}
            </div>
          )}
        </div>

        {/* Decoder Workbench */}
        <div className="panel" style={{ display: 'grid', gap: '0.7rem', alignContent: 'start' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Wrench size={17} />
            <span>2. Bộ giải mã nhanh (CyberChef Mini)</span>
          </h3>
          <select
            aria-label="Chọn phép giải mã"
            className="select"
            value={decoderMode}
            onChange={(e) => setDecoderMode(e.target.value as typeof decoderMode)}
          >
            <option value="b64-dec">Base64 → Text</option>
            <option value="b64-enc">Text → Base64</option>
            <option value="hex-dec">Hex → Text</option>
            <option value="hex-enc">Text → Hex</option>
            <option value="url-dec">URL Decode</option>
            <option value="rot13">ROT13</option>
            <option value="xor-brute">Brute-force XOR 1 byte (ASCII)</option>
            <option value="b64-xor-brute">Base64 → Brute-force XOR 1 byte (dùng cho Lab 12!)</option>
          </select>
          <textarea
            className="textarea mono"
            style={{ minHeight: 85 }}
            value={decoderInput}
            onChange={(e) => setDecoderInput(e.target.value)}
            placeholder="Dán chuỗi cần giải mã..."
          />
          <div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginBottom: 4 }}>Kết quả:</div>
            <pre className="hex-dump" style={{ maxHeight: 210, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
              {decodedResult}
            </pre>
          </div>
        </div>
      </div>

      {/* Cheat Sheet & Magic Bytes Table */}
      <div className="panel" style={{ display: 'grid', gap: '0.8rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.08rem' }}>3. Cheat Sheet lệnh thực chiến</h3>
          <input
            type="search"
            className="input"
            style={{ width: 'min(300px, 100%)' }}
            placeholder="Lọc lệnh (tshark, vol, binwalk...)"
            value={sheetQuery}
            onChange={(e) => setSheetQuery(e.target.value)}
          />
        </div>
        <div className="grid-2">
          {filteredSheet.map((item) => (
            <div
              key={item.cmd}
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.6rem 0.75rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  <span className="badge" style={{ marginRight: 6 }}>{item.cat}</span>
                  {item.title}
                </div>
                <code style={{ display: 'block', marginTop: 4, wordBreak: 'break-all' }}>{item.cmd}</code>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => copyText(item.cmd)}>
                {copiedCmd === item.cmd ? <Check size={13} /> : <Copy size={13} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="panel" style={{ display: 'grid', gap: '0.7rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.08rem' }}>4. Bảng tra cứu Magic Bytes chuẩn</h3>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Định dạng</th>
                <th>Chữ ký Hex (Offset 0)</th>
                <th>Ghi chú nhận diện</th>
              </tr>
            </thead>
            <tbody>
              {MAGIC_SIGNATURES.map((m) => (
                <tr key={m.name}>
                  <td><strong>{m.name}</strong></td>
                  <td className="mono">{m.hex}</td>
                  <td>{m.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
