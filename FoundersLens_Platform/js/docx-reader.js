window.FL_DOCX = (function () {
  function u16(view, off) { return view.getUint16(off, true); }
  function u32(view, off) { return view.getUint32(off, true); }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser does not support DecompressionStream. Please use Chrome, Edge, Firefox, or Safari 16.4+.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const res = new Response(ds.readable);
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  }

  async function extractEntryTextFromZip(arrayBuffer, targetFilename) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let eocd = -1;
    const minOff = Math.max(0, bytes.length - 65558);
    for (let i = bytes.length - 22; i >= minOff; i--) {
      if (u32(view, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd === -1) throw new Error('Invalid .docx archive (ZIP header not found).');

    const cdOffset = u32(view, eocd + 16);
    const cdCount = u16(view, eocd + 10);
    let pos = cdOffset;
    const decoder = new TextDecoder('utf-8');

    for (let i = 0; i < cdCount; i++) {
      if (pos + 46 > bytes.length || u32(view, pos) !== 0x02014b50) break;
      const compMethod = u16(view, pos + 10);
      const compSize = u32(view, pos + 20);
      const nameLen = u16(view, pos + 28);
      const extraLen = u16(view, pos + 30);
      const commentLen = u16(view, pos + 32);
      const localHeaderOff = u32(view, pos + 42);
      const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;

      if (name === targetFilename) {
        const lhNameLen = u16(view, localHeaderOff + 26);
        const lhExtraLen = u16(view, localHeaderOff + 28);
        const dataStart = localHeaderOff + 30 + lhNameLen + lhExtraLen;
        const compBytes = bytes.subarray(dataStart, dataStart + compSize);
        if (compMethod === 0) return decoder.decode(compBytes);
        if (compMethod === 8) {
          const raw = await inflateRaw(compBytes);
          return decoder.decode(raw);
        }
        throw new Error(`Unsupported ZIP compression method: ${compMethod}`);
      }
    }
    throw new Error(`Could not locate ${targetFilename} inside .docx file.`);
  }

  function parseDocumentXmlToText(xmlStr) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
    const paras = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
    const lines = [];
    paras.forEach(p => {
      const runs = Array.from(p.getElementsByTagNameNS('*', 't')).map(t => t.textContent || '');
      const line = runs.join('').trim();
      if (line) lines.push(line);
    });
    return lines.join('\n');
  }

  async function readTrainingFile(file) {
    const name = file && file.name ? file.name : '';
    let fullText = '';
    if (/\.docx$/i.test(name)) {
      const buf = await file.arrayBuffer();
      const xml = await extractEntryTextFromZip(buf, 'word/document.xml');
      fullText = parseDocumentXmlToText(xml);
    } else {
      fullText = await file.text();
    }

    // Auto-detect Agent Code from filename or document content
    const codeMatch = (name + '\n' + fullText).match(/\b(EVAL-(?:0[1-9]|1[0-5])|RES-(?:0[1-9]|1[0-6])|AUDIT-01)\b/i);
    const detectedCode = codeMatch ? codeMatch[1].toUpperCase() : null;

    // Extract Section 7 custom block if present; otherwise extract full actionable instructions
    const customMatch = fullText.match(/CUSTOM_INSTRUCTIONS_START([\s\S]*?)CUSTOM_INSTRUCTIONS_END/i);
    const extractedInstructions = customMatch
      ? customMatch[1].trim()
      : fullText.slice(0, 3500).trim();

    return {
      filename: name,
      detectedCode,
      customInstructions: extractedInstructions,
      fullText
    };
  }

  return { readTrainingFile };
})();
